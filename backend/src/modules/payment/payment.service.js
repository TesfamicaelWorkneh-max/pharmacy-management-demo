
import * as paymentRepository from "./payment.repository.js";
import * as checkoutService from "../checkout/checkout.service.js";

import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await paymentRepository.runTransaction(callback);
    } catch (error) {
      const isSerializationConflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.meta?.driverAdapterError?.name ===
          "TransactionWriteConflict" ||
        /could not serialize access due to concurrent update/i.test(
          error.message || ""
        );

      if (!isSerializationConflict || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// ACTOR AND ORDER VALIDATION
// --------------------------------------------------

const assertCashierActor = (actor) => {
  if (!actor?.id || !actor?.role) {
    throw new AppError(
      "Authenticated user information is required.",
      401
    );
  }

  if (actor.role !== "CASHIER") {
    throw new AppError(
      "Only cashiers can manage payments.",
      403
    );
  }
};

const assertAssignedCashier = (
  order,
  actor,
  { allowConverted = false } = {}
) => {
  const allowedStatuses = allowConverted
    ? ["IN_REVIEW", "CONVERTED_TO_SALE"]
    : ["IN_REVIEW"];

  if (
    !allowedStatuses.includes(order.status) ||
    order.cashierId !== actor.id ||
    order.cashier?.id !== actor.id ||
    order.cashier?.role !== "CASHIER" ||
    !order.cashier?.isActive
  ) {
    throw new AppError(
      "Only the active cashier assigned to this sales order can manage its payments.",
      403
    );
  }
};

const lockAndFindOrder = async (orderId, tx) => {
  const locked = await paymentRepository.lockSalesOrder(
    orderId,
    tx
  );

  if (!locked) {
    throw new AppError(
      "Sales order not found.",
      404
    );
  }

  const order =
    await paymentRepository.findSalesOrderForPayment(
      orderId,
      tx
    );

  if (!order) {
    throw new AppError(
      "Sales order not found.",
      404
    );
  }

  return order;
};

const findPaymentOrThrow = async (
  orderId,
  paymentId,
  tx
) => {
  const payment =
    await paymentRepository.findPaymentByIdForOrder(
      orderId,
      paymentId,
      tx
    );

  if (!payment) {
    throw new AppError(
      "Payment not found for this sales order.",
      404
    );
  }

  return payment;
};

// --------------------------------------------------
// EXACT MONEY HELPERS
// --------------------------------------------------

const toMoneyUnits = (
  value,
  fieldName = "amount"
) => {
  const text = String(value);

  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
    throw new AppError(
      `Invalid ${fieldName}.`,
      400
    );
  }

  const [whole, fraction = ""] = text.split(".");

  return (
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, "0"))
  );
};

const fromMoneyUnits = (value) => {
  const whole = value / 100n;
  const fraction = String(value % 100n).padStart(2, "0");

  return `${whole}.${fraction}`;
};

const validatePaymentAmount = (amount) => {
  const units = toMoneyUnits(amount);

  if (units <= 0n) {
    throw new AppError(
      "Payment amount must be greater than zero.",
      400
    );
  }

  return units;
};

// --------------------------------------------------
// PAYMENT QUOTE AND BALANCE VALIDATION
// --------------------------------------------------

const assertQuoteFingerprint = (
  submittedFingerprint,
  currentFingerprint
) => {
  if (
    typeof submittedFingerprint !== "string" ||
    submittedFingerprint !== currentFingerprint
  ) {
    throw new AppError(
      "The checkout quotation has changed. Refresh the quotation and review the updated amount before recording payment.",
      409
    );
  }
};

const calculateReservedPaymentAmount = (
  activePayments,
  currentFingerprint
) => {
  let reservedUnits = 0n;

  for (const payment of activePayments) {
    if (payment.quoteFingerprint !== currentFingerprint) {
      throw new AppError(
        "Existing payments belong to an older checkout quotation. Review the payment history and resolve the previous payments before recording another payment.",
        409
      );
    }

    reservedUnits += toMoneyUnits(
      payment.amount,
      "existing payment amount"
    );
  }

  return reservedUnits;
};

// --------------------------------------------------
// GET PAYMENT HISTORY
// --------------------------------------------------

export const getPaymentsForOrder = async (
  orderId,
  actor
) => {
  assertCashierActor(actor);

  if (!orderId) {
    throw new AppError(
      "Sales order ID is required.",
      400
    );
  }

  const order =
    await paymentRepository.findSalesOrderForPayment(
      orderId
    );

  if (!order) {
    throw new AppError(
      "Sales order not found.",
      404
    );
  }

  assertAssignedCashier(
    order,
    actor,
    { allowConverted: true }
  );

  const payments =
    await paymentRepository.findPaymentsForOrder(
      orderId
    );

  return {
    salesOrderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    payments,
  };
};

// --------------------------------------------------
// CREATE PAYMENT
// --------------------------------------------------

export const createPayment = async (
  orderId,
  paymentData,
  actor
) => {
  assertCashierActor(actor);

  if (!orderId) {
    throw new AppError(
      "Sales order ID is required.",
      400
    );
  }

  const amountUnits = validatePaymentAmount(
    paymentData.amount
  );

  if (
    typeof paymentData.quoteFingerprint !== "string" ||
    !/^[a-f0-9]{64}$/i.test(paymentData.quoteFingerprint)
  ) {
    throw new AppError(
      "A valid checkout quotation fingerprint is required.",
      400
    );
  }

  return runTransactionWithRetry(async (tx) => {
    // This builds a fresh quote inside this transaction.
    // It locks the order, products and eligible batches.
    // Do not add another transaction or lock the order first.
    const quote =
      await checkoutService.getCheckoutQuoteInTransaction(
        orderId,
        actor,
        tx
      );

    // Reject payments based on an old quotation.
    assertQuoteFingerprint(
      paymentData.quoteFingerprint,
      quote.quoteFingerprint
    );

    // Retrieve pending and confirmed payments.
    const activePayments =
      await paymentRepository.findActivePaymentsForOrder(
        orderId,
        tx
      );

    // Pending payments reserve the outstanding balance.
    // Confirmed payments also count toward the amount due.
    const reservedUnits = calculateReservedPaymentAmount(
      activePayments,
      quote.quoteFingerprint
    );

    const dueUnits = toMoneyUnits(
      quote.totalAmount,
      "checkout total"
    );

    const outstandingUnits = dueUnits - reservedUnits;

    if (outstandingUnits <= 0n) {
      throw new AppError(
        "There is no outstanding balance available for another payment.",
        409
      );
    }

    if (amountUnits > outstandingUnits) {
      throw new AppError(
        `Payment exceeds the outstanding balance of ETB ${fromMoneyUnits(outstandingUnits)}.`,
        409
      );
    }

    // Electronic payments require a reference.
    if (
      ["CBE", "TELEBIRR", "BANK_TRANSFER"].includes(
        paymentData.method
      ) &&
      !paymentData.referenceNumber
    ) {
      throw new AppError(
        "A transaction reference is required for this payment method.",
        400
      );
    }

    const payment =
      await paymentRepository.createPayment(
        {
          salesOrderId: orderId,
          method: paymentData.method,
          amount: paymentData.amount,
          quoteFingerprint: quote.quoteFingerprint,
          referenceNumber:
            paymentData.referenceNumber ?? null,
          notes: paymentData.notes ?? null,
          recordedById: actor.id,
        },
        tx
      );

    return paymentRepository.findPaymentByIdForOrder(
      orderId,
      payment.id,
      tx
    );
  });
};

// --------------------------------------------------
// CONFIRM PAYMENT
// --------------------------------------------------


export const confirmPayment = async (
  orderId,
  paymentId,
  actor
) => {
  assertCashierActor(actor);

  if (!orderId || !paymentId) {
    throw new AppError(
      "Sales order ID and payment ID are required.",
      400
    );
  }

  return runTransactionWithRetry(async (tx) => {
    // Recalculate the current quotation.
    // This also locks the order, products and eligible batches.
    const quote =
      await checkoutService.getCheckoutQuoteInTransaction(
        orderId,
        actor,
        tx
      );

    const payment = await findPaymentOrThrow(
      orderId,
      paymentId,
      tx
    );

    if (payment.status !== "PENDING") {
      throw new AppError(
        `Only pending payments can be confirmed. Current status: ${payment.status}.`,
        409
      );
    }

    // Never confirm a payment against an outdated quotation.
    if (
      payment.quoteFingerprint !== quote.quoteFingerprint
    ) {
      throw new AppError(
        "This payment belongs to an outdated checkout quotation. Refresh the quotation and resolve this payment before confirming it.",
        409
      );
    }

    await paymentRepository.updatePaymentStatus(
      payment.id,
      {
        status: "CONFIRMED",
        confirmedById: actor.id,
        confirmedAt: new Date(),
      },
      tx
    );

    return paymentRepository.findPaymentByIdForOrder(
      orderId,
      paymentId,
      tx
    );
  });
};


// --------------------------------------------------
// FAIL PAYMENT
// --------------------------------------------------

export const failPayment = async (
  orderId,
  paymentId,
  reason,
  actor
) => {
  assertCashierActor(actor);

  if (!orderId || !paymentId) {
    throw new AppError(
      "Sales order ID and payment ID are required.",
      400
    );
  }

  if (
    typeof reason !== "string" ||
    reason.trim().length < 3 ||
    reason.trim().length > 500
  ) {
    throw new AppError(
      "A payment failure reason between 3 and 500 characters is required.",
      400
    );
  }

  return runTransactionWithRetry(async (tx) => {
    const order = await lockAndFindOrder(orderId, tx);

    assertAssignedCashier(order, actor);

    const payment = await findPaymentOrThrow(
      orderId,
      paymentId,
      tx
    );

    if (payment.status !== "PENDING") {
      throw new AppError(
        `Only pending payments can be marked as failed. Current status: ${payment.status}.`,
        409
      );
    }

    await paymentRepository.updatePaymentStatus(
      payment.id,
      {
        status: "FAILED",
        failedById: actor.id,
        failedAt: new Date(),
        failedReason: reason.trim(),
      },
      tx
    );

    return paymentRepository.findPaymentByIdForOrder(
      orderId,
      paymentId,
      tx
    );
  });
};

// --------------------------------------------------
// VOID PAYMENT
// --------------------------------------------------

export const voidPayment = async (
  orderId,
  paymentId,
  reason,
  actor
) => {
  assertCashierActor(actor);

  if (!orderId || !paymentId) {
    throw new AppError(
      "Sales order ID and payment ID are required.",
      400
    );
  }

  if (
    typeof reason !== "string" ||
    reason.trim().length < 3 ||
    reason.trim().length > 500
  ) {
    throw new AppError(
      "A payment void reason between 3 and 500 characters is required.",
      400
    );
  }

  return runTransactionWithRetry(async (tx) => {
    const order = await lockAndFindOrder(orderId, tx);

    assertAssignedCashier(order, actor);

    const payment = await findPaymentOrThrow(
      orderId,
      paymentId,
      tx
    );

    if (!["PENDING", "FAILED"].includes(payment.status)) {
      throw new AppError(
        `Only pending or failed payments can be voided. Current status: ${payment.status}.`,
        409
      );
    }

    await paymentRepository.updatePaymentStatus(
      payment.id,
      {
        status: "VOIDED",
        voidedById: actor.id,
        voidedAt: new Date(),
        voidReason: reason.trim(),
      },
      tx
    );

    return paymentRepository.findPaymentByIdForOrder(
      orderId,
      paymentId,
      tx
    );
  });
};

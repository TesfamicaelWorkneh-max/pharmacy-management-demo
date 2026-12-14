
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as paymentRepository from "./payment.repository.js";

// Existing local test record.
// Do not use these fixtures against production databases.
const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const NON_EXISTENT_ID =
  "00000000-0000-4000-8000-000000000001";

const QUOTE_FINGERPRINT_A = "a".repeat(64);
const QUOTE_FINGERPRINT_B = "b".repeat(64);

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const createTestCashier = async () => {
  const suffix = randomBytes(5).toString("hex");

  return prisma.user.create({
    data: {
      username: `payment-test-cashier-${suffix}`,
      passwordHash: "payment-repository-test-hash",
      role: "CASHIER",
      isActive: true,
    },
  });
};

const createTestOrder = async (cashierId) => {
  const orderNumber =
    `PAY-TEST-${randomBytes(5).toString("hex").toUpperCase()}`;

  return prisma.salesOrder.create({
    data: {
      orderNumber,
      sellerId: MANAGER_ID,
      cashierId,
      status: "IN_REVIEW",
      claimedAt: new Date(),
      sellerNotes: "Payment repository integration test",
    },
  });
};

const createTestPayment = async ({
  orderId,
  cashierId,
  amount = "25.50",
  fingerprint = QUOTE_FINGERPRINT_A,
  method = "CASH",
}) => {
  return paymentRepository.createPayment(
    {
      salesOrderId: orderId,
      method,
      amount,
      quoteFingerprint: fingerprint,
      referenceNumber:
        method === "CASH" ? undefined : "TEST-REFERENCE-001",
      notes: "Payment repository integration test",
      recordedById: cashierId,
    },
    prisma
  );
};

const cleanupFixtures = async ({
  orderId,
  cashierId,
}) => {
  await prisma.$transaction(async (tx) => {
    if (orderId) {
      await tx.payment.deleteMany({
        where: {
          salesOrderId: orderId,
        },
      });

      await tx.salesOrderEvent.deleteMany({
        where: {
          orderId,
        },
      });

      await tx.salesOrderItem.deleteMany({
        where: {
          orderId,
        },
      });

      await tx.salesOrder.delete({
        where: {
          id: orderId,
        },
      });
    }

    if (cashierId) {
      await tx.user.delete({
        where: {
          id: cashierId,
        },
      });
    }
  });
};

const createFixtures = async () => {
  const cashier = await createTestCashier();

  try {
    const order = await createTestOrder(cashier.id);

    return {
      cashierId: cashier.id,
      orderId: order.id,
    };
  } catch (error) {
    await prisma.user.delete({
      where: {
        id: cashier.id,
      },
    });

    throw error;
  }
};

// --------------------------------------------------
// TRANSACTION AND ROW LOCKING
// --------------------------------------------------

test("locks sales orders and handles missing records", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const result = await paymentRepository.runTransaction(
      async (tx) => {
        const existingOrderLocked =
          await paymentRepository.lockSalesOrder(
            fixtures.orderId,
            tx
          );

        const missingOrderLocked =
          await paymentRepository.lockSalesOrder(
            NON_EXISTENT_ID,
            tx
          );

        return {
          existingOrderLocked,
          missingOrderLocked,
        };
      }
    );

    assert.equal(result.existingOrderLocked, true);
    assert.equal(result.missingOrderLocked, false);

    console.log("Payment sales order locking verified.");
    console.log("Missing sales order handling verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// SALES ORDER QUERY
// --------------------------------------------------

test("loads a sales order with its assigned cashier and sale details", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const order =
      await paymentRepository.findSalesOrderForPayment(
        fixtures.orderId
      );

    assert.ok(order);

    assert.equal(order.id, fixtures.orderId);
    assert.equal(order.status, "IN_REVIEW");
    assert.equal(order.cashierId, fixtures.cashierId);

    assert.ok(order.cashier);
    assert.equal(order.cashier.id, fixtures.cashierId);
    assert.equal(order.cashier.role, "CASHIER");
    assert.equal(order.cashier.isActive, true);

    // The order has not been converted into a sale.
    assert.equal(order.sale, null);

    const missingOrder =
      await paymentRepository.findSalesOrderForPayment(
        NON_EXISTENT_ID
      );

    assert.equal(missingOrder, null);

    console.log("Sales order payment query verified.");
    console.log("Assigned cashier relation verified.");
    console.log("Unconverted sale relation verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// CREATE PAYMENT
// --------------------------------------------------

test("creates a pending payment with cashier audit information", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const payment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
    });

    assert.ok(payment.id);

    assert.equal(payment.salesOrderId, fixtures.orderId);
    assert.equal(payment.saleId, null);

    assert.equal(payment.method, "CASH");
    assert.equal(payment.status, "PENDING");

    assert.equal(payment.amount.toString(), "25.5");

    assert.equal(
      payment.quoteFingerprint,
      QUOTE_FINGERPRINT_A
    );

    assert.equal(payment.recordedById, fixtures.cashierId);

    assert.equal(payment.confirmedById, null);
    assert.equal(payment.failedById, null);
    assert.equal(payment.voidedById, null);

    assert.equal(payment.confirmedAt, null);
    assert.equal(payment.failedAt, null);
    assert.equal(payment.voidedAt, null);

    assert.equal(payment.failedReason, null);
    assert.equal(payment.voidReason, null);

    console.log("Pending payment creation verified.");
    console.log("Payment quotation snapshot verified.");
    console.log("Payment cashier audit verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// PAYMENT LOOKUP
// --------------------------------------------------

test("finds a payment only when it belongs to the requested order", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const payment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
    });

    const foundPayment =
      await paymentRepository.findPaymentByIdForOrder(
        fixtures.orderId,
        payment.id
      );

    assert.ok(foundPayment);

    assert.equal(foundPayment.id, payment.id);
    assert.equal(foundPayment.salesOrderId, fixtures.orderId);

    assert.ok(foundPayment.recordedBy);
    assert.equal(
      foundPayment.recordedBy.id,
      fixtures.cashierId
    );

    assert.equal(foundPayment.confirmedBy, null);
    assert.equal(foundPayment.failedBy, null);
    assert.equal(foundPayment.voidedBy, null);

    const wrongOrderPayment =
      await paymentRepository.findPaymentByIdForOrder(
        NON_EXISTENT_ID,
        payment.id
      );

    assert.equal(wrongOrderPayment, null);

    const missingPayment =
      await paymentRepository.findPaymentByIdForOrder(
        fixtures.orderId,
        NON_EXISTENT_ID
      );

    assert.equal(missingPayment, null);

    console.log("Payment lookup verified.");
    console.log("Payment order ownership verified.");
    console.log("Payment audit relations verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// PAYMENT HISTORY
// --------------------------------------------------

test("retrieves payment history in chronological order", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const firstPayment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
      amount: "10.00",
    });

    const secondPayment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
      amount: "15.50",
      method: "CBE",
    });

    const history =
      await paymentRepository.findPaymentsForOrder(
        fixtures.orderId
      );

    assert.equal(history.length, 2);

    assert.deepEqual(
      history.map((payment) => payment.id),
      [firstPayment.id, secondPayment.id]
    );

    for (const payment of history) {
      assert.ok(payment.recordedBy);
      assert.equal(
        payment.recordedBy.id,
        fixtures.cashierId
      );
    }

    const emptyHistory =
      await paymentRepository.findPaymentsForOrder(
        NON_EXISTENT_ID
      );

    assert.deepEqual(emptyHistory, []);

    console.log("Payment history retrieval verified.");
    console.log("Chronological payment ordering verified.");
    console.log("Empty payment history verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// ACTIVE PAYMENT FILTERING
// --------------------------------------------------

test("retrieves active payments by order and quotation fingerprint", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const firstPayment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
      amount: "25.50",
      fingerprint: QUOTE_FINGERPRINT_A,
    });

    const secondPayment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
      amount: "10.00",
      fingerprint: QUOTE_FINGERPRINT_A,
    });

    const thirdPayment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
      amount: "5.00",
      fingerprint: QUOTE_FINGERPRINT_B,
    });

    // Fail the second payment.
    await paymentRepository.updatePaymentStatus(
      secondPayment.id,
      {
        status: "FAILED",
        failedById: fixtures.cashierId,
        failedAt: new Date(),
        failedReason: "Transaction was not received.",
      },
      prisma
    );

    // Void the third payment.
    await paymentRepository.updatePaymentStatus(
      thirdPayment.id,
      {
        status: "VOIDED",
        voidedById: fixtures.cashierId,
        voidedAt: new Date(),
        voidReason: "Incorrect quotation selected.",
      },
      prisma
    );

    const activePayments =
      await paymentRepository.findActivePaymentsForOrder(
        fixtures.orderId
      );

    assert.equal(activePayments.length, 1);
    assert.equal(activePayments[0].id, firstPayment.id);

    const quotePayments =
      await paymentRepository.findActivePaymentsForQuote(
        fixtures.orderId,
        QUOTE_FINGERPRINT_A
      );

    assert.equal(quotePayments.length, 1);
    assert.equal(quotePayments[0].id, firstPayment.id);

    const otherQuotePayments =
      await paymentRepository.findActivePaymentsForQuote(
        fixtures.orderId,
        QUOTE_FINGERPRINT_B
      );

    assert.deepEqual(otherQuotePayments, []);

    // Failed and voided payments must remain in history.
    const history =
      await paymentRepository.findPaymentsForOrder(
        fixtures.orderId
      );

    assert.equal(history.length, 3);

    const failedPayment = history.find(
      (payment) => payment.id === secondPayment.id
    );

    assert.equal(failedPayment.status, "FAILED");
    assert.equal(failedPayment.failedById, fixtures.cashierId);
    assert.equal(
      failedPayment.failedReason,
      "Transaction was not received."
    );

    const voidedPayment = history.find(
      (payment) => payment.id === thirdPayment.id
    );

    assert.equal(voidedPayment.status, "VOIDED");
    assert.equal(voidedPayment.voidedById, fixtures.cashierId);
    assert.equal(
      voidedPayment.voidReason,
      "Incorrect quotation selected."
    );

    console.log("Active payment filtering verified.");
    console.log("Quotation fingerprint filtering verified.");
    console.log("Failed payments excluded from active totals.");
    console.log("Voided payments excluded from active totals.");
    console.log("Failed and voided audit history preserved.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// CONFIRM PAYMENT
// --------------------------------------------------

test("confirms a pending payment with cashier audit information", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const payment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
    });

    const confirmedAt = new Date();

    const updatedPayment =
      await paymentRepository.updatePaymentStatus(
        payment.id,
        {
          status: "CONFIRMED",
          confirmedById: fixtures.cashierId,
          confirmedAt,
        },
        prisma
      );

    assert.equal(updatedPayment.status, "CONFIRMED");

    assert.equal(
      updatedPayment.confirmedById,
      fixtures.cashierId
    );

    assert.equal(
      updatedPayment.confirmedAt.getTime(),
      confirmedAt.getTime()
    );

    assert.equal(updatedPayment.failedById, null);
    assert.equal(updatedPayment.voidedById, null);

    // Financial fields must remain unchanged.
    assert.equal(updatedPayment.amount.toString(), "25.5");
    assert.equal(updatedPayment.method, "CASH");

    assert.equal(
      updatedPayment.quoteFingerprint,
      QUOTE_FINGERPRINT_A
    );

    console.log("Payment confirmation update verified.");
    console.log("Confirmation cashier audit verified.");
    console.log("Financial snapshot preservation verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// FAIL PAYMENT
// --------------------------------------------------

test("fails a pending payment with failure audit information", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const payment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
    });

    const failedAt = new Date();

    const updatedPayment =
      await paymentRepository.updatePaymentStatus(
        payment.id,
        {
          status: "FAILED",
          failedById: fixtures.cashierId,
          failedAt,
          failedReason: "Bank transaction was rejected.",
        },
        prisma
      );

    assert.equal(updatedPayment.status, "FAILED");

    assert.equal(
      updatedPayment.failedById,
      fixtures.cashierId
    );

    assert.equal(
      updatedPayment.failedAt.getTime(),
      failedAt.getTime()
    );

    assert.equal(
      updatedPayment.failedReason,
      "Bank transaction was rejected."
    );

    assert.equal(updatedPayment.confirmedById, null);
    assert.equal(updatedPayment.voidedById, null);

    console.log("Payment failure update verified.");
    console.log("Failure cashier audit verified.");
    console.log("Failure reason persistence verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});

// --------------------------------------------------
// VOID PAYMENT
// --------------------------------------------------

test("voids a payment with void audit information", async () => {
  let fixtures;

  try {
    fixtures = await createFixtures();

    const payment = await createTestPayment({
      orderId: fixtures.orderId,
      cashierId: fixtures.cashierId,
    });

    const voidedAt = new Date();

    const updatedPayment =
      await paymentRepository.updatePaymentStatus(
        payment.id,
        {
          status: "VOIDED",
          voidedById: fixtures.cashierId,
          voidedAt,
          voidReason: "Payment entered incorrectly.",
        },
        prisma
      );

    assert.equal(updatedPayment.status, "VOIDED");

    assert.equal(
      updatedPayment.voidedById,
      fixtures.cashierId
    );

    assert.equal(
      updatedPayment.voidedAt.getTime(),
      voidedAt.getTime()
    );

    assert.equal(
      updatedPayment.voidReason,
      "Payment entered incorrectly."
    );

    console.log("Payment void update verified.");
    console.log("Void cashier audit verified.");
    console.log("Void reason persistence verified.");
  } finally {
    await cleanupFixtures(fixtures ?? {});
  }
});


import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as salesOrderService from "../sales-order/sales-order.service.js";
import * as checkoutService from "../checkout/checkout.service.js";
import * as paymentService from "./payment.service.js";

// Existing local test fixtures.
// NEVER run these tests against production databases.

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const BASE_UNIT_ID =
  "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const createTestUser = async (role) => {
  const suffix = randomBytes(6).toString("hex");

  return prisma.user.create({
    data: {
      username: `payment-${role.toLowerCase()}-${suffix}`,
      passwordHash: "payment-test-only-not-a-real-password-hash",
      role,
      isActive: true,
    },
    select: {
      id: true,
      username: true,
      role: true,
    },
  });
};

const getAddisAbabaDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  const dateString =
    `${values.year}-${values.month}-${values.day}`;

  return new Date(`${dateString}T00:00:00.000Z`);
};

const createTestBatch = async ({
  quantity = "1.000",
  purchasePrice = "4.000000",
  sellingPrice = "22.00",
  includeUnitPrice = true,
} = {}) => {
  const suffix = randomBytes(5).toString("hex");

  const batch = await prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `PAYMENT-TEST-${suffix}`,
      status: "ACTIVE",
      purchasePrice,
      sellingPrice,
      quantityReceived: quantity,
      remainingQuantity: quantity,
      expiryDate: getAddisAbabaDate(),
      receivedAt: new Date("1900-01-01T00:00:00.000Z"),
    },
    select: {
      id: true,
      batchNumber: true,
    },
  });

  if (includeUnitPrice) {
    await prisma.batchUnitPrice.create({
      data: {
        productBatchId: batch.id,
        productId: PRODUCT_ID,
        productUnitId: BASE_UNIT_ID,
        sellingPrice,
      },
    });
  }

  return batch;
};

const createClaimedOrder = async ({
  seller,
  cashier,
  quantity = "1.000",
}) => {
  const sellerActor = {
    id: seller.id,
    role: seller.role,
  };

  const cashierActor = {
    id: cashier.id,
    role: cashier.role,
  };

  const order = await salesOrderService.createSalesOrder(
    {
      sellerNotes: "Payment service integration test",
      items: [
        {
          productId: PRODUCT_ID,
          productUnitId: BASE_UNIT_ID,
          quantity,
        },
      ],
    },
    sellerActor
  );

  await salesOrderService.submitSalesOrder(
    order.id,
    sellerActor
  );

  await salesOrderService.claimSalesOrder(
    order.id,
    cashierActor
  );

  return order;
};

const getInventorySnapshot = async () => {
  const batches = await prisma.productBatch.findMany({
    where: {
      productId: PRODUCT_ID,
    },
    select: {
      id: true,
      remainingQuantity: true,
    },
    orderBy: {
      id: "asc",
    },
  });

  return batches.map((batch) => ({
    id: batch.id,
    remainingQuantity: batch.remainingQuantity.toString(),
  }));
};

const createFixture = async ({
  quantity = "1.000",
  batchQuantity = "1.000",
  sellingPrice = "22.00",
} = {}) => {
  const users = [];
  const batches = [];
  const orders = [];

  try {
    const [product, unit] = await Promise.all([
      prisma.product.findUnique({
        where: { id: PRODUCT_ID },
      }),
      prisma.productUnit.findUnique({
        where: { id: BASE_UNIT_ID },
      }),
    ]);

    assert.ok(product, "Test product fixture must exist.");
    assert.ok(unit, "Test base unit fixture must exist.");

    assert.equal(product.isActive, true);
    assert.equal(unit.productId, PRODUCT_ID);
    assert.equal(unit.isActive, true);
    assert.equal(unit.isSellable, true);
    assert.equal(unit.isBaseUnit, true);

    const seller = await createTestUser("SELLER");
    users.push(seller);

    const cashier = await createTestUser("CASHIER");
    users.push(cashier);

    const anotherCashier = await createTestUser("CASHIER");
    users.push(anotherCashier);

    const batch = await createTestBatch({
      quantity: batchQuantity,
      sellingPrice,
    });
    batches.push(batch);

    const order = await createClaimedOrder({
      seller,
      cashier,
      quantity,
    });
    orders.push(order);

    return {
      seller,
      cashier,
      anotherCashier,
      batch,
      order,

      sellerActor: {
        id: seller.id,
        role: seller.role,
      },

      cashierActor: {
        id: cashier.id,
        role: cashier.role,
      },

      anotherCashierActor: {
        id: anotherCashier.id,
        role: anotherCashier.role,
      },

      cleanup: async () => {
        await cleanup({
          orderIds: orders.map((item) => item.id),
          batchIds: batches.map((item) => item.id),
          userIds: users.map((item) => item.id),
        });
      },
    };
  } catch (error) {
    await cleanup({
      orderIds: orders.map((item) => item.id),
      batchIds: batches.map((item) => item.id),
      userIds: users.map((item) => item.id),
    });

    throw error;
  }
};

const cleanup = async ({
  orderIds = [],
  batchIds = [],
  userIds = [],
}) => {
  await prisma.$transaction(async (tx) => {
    if (orderIds.length > 0) {
      // Payments reference sales orders.
      await tx.payment.deleteMany({
        where: {
          salesOrderId: {
            in: orderIds,
          },
        },
      });

      await tx.salesOrderEvent.deleteMany({
        where: {
          orderId: {
            in: orderIds,
          },
        },
      });

      await tx.salesOrderItem.deleteMany({
        where: {
          orderId: {
            in: orderIds,
          },
        },
      });

      await tx.salesOrder.deleteMany({
        where: {
          id: {
            in: orderIds,
          },
        },
      });
    }

    if (batchIds.length > 0) {
      await tx.batchUnitPrice.deleteMany({
        where: {
          productBatchId: {
            in: batchIds,
          },
        },
      });

      await tx.productBatch.deleteMany({
        where: {
          id: {
            in: batchIds,
          },
        },
      });
    }

    if (userIds.length > 0) {
      await tx.user.deleteMany({
        where: {
          id: {
            in: userIds,
          },
        },
      });
    }
  });
};

const expectError = async (operation, expectedMessage) => {
  await assert.rejects(
    operation,
    (error) => {
      assert.match(error.message, expectedMessage);
      return true;
    }
  );
};

const getQuote = async (orderId, cashierActor) => {
  return checkoutService.getCheckoutQuote(
    orderId,
    cashierActor
  );
};

const createCashPayment = async (
  orderId,
  amount,
  quoteFingerprint,
  cashierActor
) => {
  return paymentService.createPayment(
    orderId,
    {
      method: "CASH",
      amount,
      quoteFingerprint,
    },
    cashierActor
  );
};

// --------------------------------------------------
// SPLIT PAYMENTS AND BALANCE RESERVATION
// --------------------------------------------------

test(
  "records split payments and reserves pending payment amounts",
  async () => {
    const fixture = await createFixture();

    try {
      const {
        order,
        cashierActor,
      } = fixture;

      const inventoryBefore = await getInventorySnapshot();

      const quote = await getQuote(
        order.id,
        cashierActor
      );

      assert.equal(quote.totalAmount, "22.00");

      const firstPayment = await createCashPayment(
        order.id,
        "10.00",
        quote.quoteFingerprint,
        cashierActor
      );

      assert.equal(firstPayment.status, "PENDING");
      assert.equal(firstPayment.amount.toString(), "10");
      assert.equal(firstPayment.method, "CASH");
      assert.equal(
        firstPayment.recordedById,
        cashierActor.id
      );

      // The first pending payment reserves ETB 10.
      const secondPayment = await paymentService.createPayment(
        order.id,
        {
          method: "TELEBIRR",
          amount: "12.00",
          referenceNumber: "TELEBIRR-TEST-001",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      assert.equal(secondPayment.status, "PENDING");
      assert.equal(secondPayment.amount.toString(), "12");
      assert.equal(secondPayment.method, "TELEBIRR");
      assert.equal(
        secondPayment.referenceNumber,
        "TELEBIRR-TEST-001"
      );

      // Both pending payments reserve the complete ETB 22.
      await expectError(
        () =>
          createCashPayment(
            order.id,
            "0.01",
            quote.quoteFingerprint,
            cashierActor
          ),
        /no outstanding balance/i
      );

      const history =
        await paymentService.getPaymentsForOrder(
          order.id,
          cashierActor
        );

      assert.equal(history.payments.length, 2);

      assert.deepEqual(
        history.payments.map((payment) => payment.status),
        ["PENDING", "PENDING"]
      );

      // Payment recording must never deduct inventory.
      const inventoryAfter = await getInventorySnapshot();

      assert.deepEqual(inventoryAfter, inventoryBefore);

      console.log("Split payments verified.");
      console.log("Pending payment balance reservation verified.");
      console.log("Payment history verified.");
      console.log("Inventory remained unchanged.");
    } finally {
      await fixture.cleanup();
    }
  }
);

// --------------------------------------------------
// STALE QUOTATION
// --------------------------------------------------

test(
  "rejects payment creation when the checkout quotation has changed",
  async () => {
    const fixture = await createFixture();

    try {
      const {
        order,
        batch,
        cashierActor,
      } = fixture;

      const originalQuote = await getQuote(
        order.id,
        cashierActor
      );

      assert.equal(originalQuote.totalAmount, "22.00");

      // Change the batch's price after the cashier receives
      // the original quotation.
      await prisma.batchUnitPrice.updateMany({
        where: {
          productBatchId: batch.id,
          productUnitId: BASE_UNIT_ID,
        },
        data: {
          sellingPrice: "23.00",
        },
      });

      const updatedQuote = await getQuote(
        order.id,
        cashierActor
      );

      assert.equal(updatedQuote.totalAmount, "23.00");

      assert.notEqual(
        originalQuote.quoteFingerprint,
        updatedQuote.quoteFingerprint
      );

      await expectError(
        () =>
          createCashPayment(
            order.id,
            "22.00",
            originalQuote.quoteFingerprint,
            cashierActor
          ),
        /quotation has changed/i
      );

      const history =
        await paymentService.getPaymentsForOrder(
          order.id,
          cashierActor
        );

      assert.equal(history.payments.length, 0);

      console.log("Stale quotation rejection verified.");
      console.log("No payment was recorded against the old price.");
    } finally {
      await fixture.cleanup();
    }
  }
);

// --------------------------------------------------
// PAYMENT CONFIRMATION, FAILURE AND VOID
// --------------------------------------------------

test(
  "enforces payment status transitions and preserves cashier audit information",
  async () => {
    const fixture = await createFixture();

    try {
      const {
        order,
        cashierActor,
      } = fixture;

      const quote = await getQuote(
        order.id,
        cashierActor
      );

      // Create and confirm the first payment.
      const confirmedPayment = await createCashPayment(
        order.id,
        "10.00",
        quote.quoteFingerprint,
        cashierActor
      );

      const confirmed =
        await paymentService.confirmPayment(
          order.id,
          confirmedPayment.id,
          cashierActor
        );

      assert.equal(confirmed.status, "CONFIRMED");
      assert.equal(confirmed.confirmedById, cashierActor.id);
      assert.ok(confirmed.confirmedAt);

      // A confirmed payment cannot be confirmed again.
      await expectError(
        () =>
          paymentService.confirmPayment(
            order.id,
            confirmed.id,
            cashierActor
          ),
        /only pending payments can be confirmed/i
      );

      // A confirmed payment cannot be marked as failed.
      await expectError(
        () =>
          paymentService.failPayment(
            order.id,
            confirmed.id,
            "Incorrect payment",
            cashierActor
          ),
        /only pending payments can be marked as failed/i
      );

      // A confirmed payment cannot be voided.
      await expectError(
        () =>
          paymentService.voidPayment(
            order.id,
            confirmed.id,
            "Attempt to void confirmed payment",
            cashierActor
          ),
        /only pending or failed payments can be voided/i
      );

      // Create another payment and mark it as failed.
      const failedPayment = await paymentService.createPayment(
        order.id,
        {
          method: "CBE",
          amount: "12.00",
          referenceNumber: "CBE-TEST-001",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      const failed = await paymentService.failPayment(
        order.id,
        failedPayment.id,
        "Transaction could not be verified.",
        cashierActor
      );

      assert.equal(failed.status, "FAILED");
      assert.equal(failed.failedById, cashierActor.id);
      assert.equal(
        failed.failedReason,
        "Transaction could not be verified."
      );
      assert.ok(failed.failedAt);

      // A failed payment can be voided.
      const voided = await paymentService.voidPayment(
        order.id,
        failed.id,
        "Cashier cancelled the failed transaction.",
        cashierActor
      );

      assert.equal(voided.status, "VOIDED");
      assert.equal(voided.voidedById, cashierActor.id);
      assert.equal(
        voided.voidReason,
        "Cashier cancelled the failed transaction."
      );
      assert.ok(voided.voidedAt);

      // Failed and voided payments no longer reserve balance.
      // The confirmed ETB 10 still reserves ETB 10.
      const replacementPayment = await createCashPayment(
        order.id,
        "12.00",
        quote.quoteFingerprint,
        cashierActor
      );

      assert.equal(replacementPayment.status, "PENDING");
      assert.equal(
        replacementPayment.amount.toString(),
        "12"
      );

      // Confirmed payments remain immutable and reserved.
      await expectError(
        () =>
          createCashPayment(
            order.id,
            "0.01",
            quote.quoteFingerprint,
            cashierActor
          ),
        /no outstanding balance/i
      );

      console.log("Payment confirmation audit verified.");
      console.log("Payment failure audit verified.");
      console.log("Payment void audit verified.");
      console.log("Confirmed payment immutability verified.");
      console.log("Failed and voided balance release verified.");
    } finally {
      await fixture.cleanup();
    }
  }
);

// --------------------------------------------------
// CASHIER AUTHORIZATION
// --------------------------------------------------

test(
  "restricts payment access to the active cashier assigned to the order",
  async () => {
    const fixture = await createFixture();

    try {
      const {
        order,
        cashierActor,
        anotherCashierActor,
        sellerActor,
      } = fixture;

      const quote = await getQuote(
        order.id,
        cashierActor
      );

      // A seller cannot manage payments.
      await expectError(
        () =>
          createCashPayment(
            order.id,
            "10.00",
            quote.quoteFingerprint,
            sellerActor
          ),
        /only cashiers can manage payments/i
      );

      // Another cashier cannot record payments for this order.
      await expectError(
        () =>
          createCashPayment(
            order.id,
            "10.00",
            quote.quoteFingerprint,
            anotherCashierActor
          ),
        /only the active cashier assigned/i
      );

      // The assigned cashier can create a payment.
      const payment = await createCashPayment(
        order.id,
        "10.00",
        quote.quoteFingerprint,
        cashierActor
      );

      // Another cashier cannot confirm it.
      await expectError(
        () =>
          paymentService.confirmPayment(
            order.id,
            payment.id,
            anotherCashierActor
          ),
        /only the active cashier assigned/i
      );

      // Another cashier cannot access payment history.
      await expectError(
        () =>
          paymentService.getPaymentsForOrder(
            order.id,
            anotherCashierActor
          ),
        /only the active cashier assigned/i
      );

      console.log("Cashier ownership enforcement verified.");
      console.log("Seller payment access rejection verified.");
    } finally {
      await fixture.cleanup();
    }
  }
);

// --------------------------------------------------
// ELECTRONIC PAYMENT REFERENCE
// --------------------------------------------------

test(
  "requires transaction references for electronic payment methods",
  async () => {
    const fixture = await createFixture();

    try {
      const {
        order,
        cashierActor,
      } = fixture;

      const quote = await getQuote(
        order.id,
        cashierActor
      );

      await expectError(
        () =>
          paymentService.createPayment(
            order.id,
            {
              method: "CBE",
              amount: "10.00",
              quoteFingerprint: quote.quoteFingerprint,
            },
            cashierActor
          ),
        /transaction reference is required/i
      );

      await expectError(
        () =>
          paymentService.createPayment(
            order.id,
            {
              method: "TELEBIRR",
              amount: "10.00",
              quoteFingerprint: quote.quoteFingerprint,
            },
            cashierActor
          ),
        /transaction reference is required/i
      );

      await expectError(
        () =>
          paymentService.createPayment(
            order.id,
            {
              method: "BANK_TRANSFER",
              amount: "10.00",
              quoteFingerprint: quote.quoteFingerprint,
            },
            cashierActor
          ),
        /transaction reference is required/i
      );

      // Cash does not require an electronic transaction reference.
      const cashPayment = await createCashPayment(
        order.id,
        "10.00",
        quote.quoteFingerprint,
        cashierActor
      );

      assert.equal(cashPayment.status, "PENDING");
      assert.equal(cashPayment.referenceNumber, null);

      console.log("Electronic payment reference requirements verified.");
      console.log("Cash payment without reference verified.");
    } finally {
      await fixture.cleanup();
    }
  }
);

// --------------------------------------------------
// CONCURRENT PAYMENT CREATION
// --------------------------------------------------

test(
  "prevents concurrent payment requests from reserving more than the outstanding balance",
  async () => {
    const fixture = await createFixture();

    try {
      const {
        order,
        cashierActor,
      } = fixture;

      const quote = await getQuote(
        order.id,
        cashierActor
      );

      assert.equal(quote.totalAmount, "22.00");

      // Each request attempts to reserve ETB 15.
      // Only one should succeed because the total due is ETB 22.
      const results = await Promise.allSettled([
        createCashPayment(
          order.id,
          "15.00",
          quote.quoteFingerprint,
          cashierActor
        ),

        createCashPayment(
          order.id,
          "15.00",
          quote.quoteFingerprint,
          cashierActor
        ),
      ]);

      const successful = results.filter(
        (result) => result.status === "fulfilled"
      );

      const rejected = results.filter(
        (result) => result.status === "rejected"
      );

      assert.equal(
        successful.length,
        1,
        "Exactly one concurrent payment should succeed."
      );

      assert.equal(
        rejected.length,
        1,
        "The other payment should be rejected."
      );

      const history =
        await paymentService.getPaymentsForOrder(
          order.id,
          cashierActor
        );

      assert.equal(history.payments.length, 1);

      assert.equal(
        history.payments[0].amount.toString(),
        "15"
      );

      assert.equal(
        history.payments[0].status,
        "PENDING"
      );

      console.log("Concurrent payment serialization verified.");
      console.log("Outstanding balance protection verified.");
    } finally {
      await fixture.cleanup();
    }
  }
);

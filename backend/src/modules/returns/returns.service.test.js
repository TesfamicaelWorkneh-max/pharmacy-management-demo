
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as salesOrderService from "../sales-order/sales-order.service.js";
import * as checkoutService from "../checkout/checkout.service.js";
import * as paymentService from "../payment/payment.service.js";
import * as returnsService from "./returns.service.js";

// --------------------------------------------------
// EXISTING LOCAL TEST FIXTURES
// NEVER RUN THESE TESTS AGAINST A PRODUCTION DATABASE.
// --------------------------------------------------

const PRODUCT_ID = "d821c076-7aec-4ac4-a0bc-1693f31e2737";
const BASE_UNIT_ID = "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

const createTestUser = async (role) => {
  const suffix = randomBytes(6).toString("hex");

  return prisma.user.create({
    data: {
      username: `returns-${role.toLowerCase()}-${suffix}`,
      passwordHash: "returns-test-only-not-a-real-password-hash",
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

  return new Date(
    `${values.year}-${values.month}-${values.day}T00:00:00.000Z`
  );
};

const createTestBatch = async ({
  purchasePrice = "4.000000",
  sellingPrice = "10.00",
  quantity = "10.000",
  expiryDays = 30,
}) => {
  const suffix = randomBytes(5).toString("hex");
  const today = getAddisAbabaDate();

  const batch = await prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `RETURNS-TEST-${suffix}`,
      status: "ACTIVE",
      purchasePrice,
      sellingPrice,
      quantityReceived: quantity,
      remainingQuantity: quantity,
      expiryDate: new Date(
        today.getTime() + expiryDays * 24 * 60 * 60 * 1000
      ),
      receivedAt: new Date(),
    },
    select: {
      id: true,
      batchNumber: true,
    },
  });

  await prisma.batchUnitPrice.create({
    data: {
      productBatchId: batch.id,
      productId: PRODUCT_ID,
      productUnitId: BASE_UNIT_ID,
      sellingPrice,
    },
  });

  return batch;
};

const createClaimedOrder = async ({
  seller,
  cashier,
  quantity,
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
      sellerNotes: "Returns service integration test",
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

  await salesOrderService.submitSalesOrder(order.id, sellerActor);
  await salesOrderService.claimSalesOrder(order.id, cashierActor);

  return order;
};

// Creates a real completed sale through the normal checkout workflow.
const createCompletedSale = async ({
  quantity = "2.000",
  batchQuantity = "10.000",
} = {}) => {
  const fixture = {
    users: [],
    batches: [],
    orders: [],
    sale: null,
    payment: null,
  };

  try {
    fixture.seller = await createTestUser("SELLER");
    fixture.users.push(fixture.seller);

    fixture.cashier = await createTestUser("CASHIER");
    fixture.users.push(fixture.cashier);

    fixture.manager = await createTestUser("MANAGER");
    fixture.users.push(fixture.manager);

    fixture.cashierActor = {
      id: fixture.cashier.id,
      role: fixture.cashier.role,
    };

    fixture.managerActor = {
      id: fixture.manager.id,
      role: fixture.manager.role,
    };

    const batch = await createTestBatch({
      quantity: batchQuantity,
    });

    fixture.batches.push(batch);

    const order = await createClaimedOrder({
      seller: fixture.seller,
      cashier: fixture.cashier,
      quantity,
    });

    fixture.orders.push(order);

    const quote = await checkoutService.getCheckoutQuote(
      order.id,
      fixture.cashierActor
    );

    fixture.payment = await paymentService.createPayment(
      order.id,
      {
        amount: quote.totalAmount,
        method: "CASH",
        quoteFingerprint: quote.quoteFingerprint,
      },
      fixture.cashierActor
    );

    await paymentService.confirmPayment(
      order.id,
      fixture.payment.id,
      fixture.cashierActor
    );

    fixture.sale = await checkoutService.finalizeCheckout(
      order.id,
      fixture.cashierActor
    );

    fixture.batchId = batch.id;
    fixture.allocation = fixture.sale.items[0].batchAllocations[0];

    return fixture;
  } catch (error) {
    await cleanup(fixture);
    throw error;
  }
};

// --------------------------------------------------
// CLEANUP
// --------------------------------------------------

const cleanup = async (fixture) => {
  const orderIds = (fixture.orders || []).map((order) => order.id);
  const saleIds = fixture.sale?.id ? [fixture.sale.id] : [];
  const originalBatchIds = (fixture.batches || []).map(
    (batch) => batch.id
  );
  const userIds = (fixture.users || []).map((user) => user.id);

  await prisma.$transaction(async (tx) => {
    const sales = saleIds.length
      ? await tx.sale.findMany({
          where: { id: { in: saleIds } },
          select: { id: true },
        })
      : [];

    const actualSaleIds = sales.map((sale) => sale.id);

    const saleReturns = actualSaleIds.length
      ? await tx.saleReturn.findMany({
          where: { saleId: { in: actualSaleIds } },
          select: {
            id: true,
            items: {
              select: {
                id: true,
                returnBatchId: true,
              },
            },
          },
        })
      : [];

    const returnIds = saleReturns.map((record) => record.id);
    const returnItemIds = saleReturns.flatMap((record) =>
      record.items.map((item) => item.id)
    );

    const returnBatchIds = saleReturns.flatMap((record) =>
      record.items
        .map((item) => item.returnBatchId)
        .filter(Boolean)
    );

    const allBatchIds = [
      ...new Set([...originalBatchIds, ...returnBatchIds]),
    ];

    // Refund records reference their return headers.
    if (returnIds.length) {
      await tx.returnRefund.deleteMany({
        where: { returnId: { in: returnIds } },
      });
    }

    // Remove return movements before removing return items/batches.
    if (allBatchIds.length) {
      await tx.stockMovement.deleteMany({
        where: {
          productBatchId: { in: allBatchIds },
        },
      });
    }

    if (returnItemIds.length) {
      await tx.stockMovement.deleteMany({
        where: {
          referenceType: "SALE_RETURN_ITEM",
          referenceId: { in: returnItemIds },
        },
      });

      await tx.saleReturnItem.deleteMany({
        where: { id: { in: returnItemIds } },
      });
    }

    if (returnIds.length) {
      await tx.saleReturn.deleteMany({
        where: { id: { in: returnIds } },
      });
    }

    // Find allocations belonging to the completed test sale.
    const saleItems = actualSaleIds.length
      ? await tx.saleItem.findMany({
          where: { saleId: { in: actualSaleIds } },
          select: { id: true },
        })
      : [];

    const saleItemIds = saleItems.map((item) => item.id);

    const allocations = saleItemIds.length
      ? await tx.saleItemBatchAllocation.findMany({
          where: { saleItemId: { in: saleItemIds } },
          select: { id: true },
        })
      : [];

    const allocationIds = allocations.map(
      (allocation) => allocation.id
    );

    if (allocationIds.length) {
      await tx.stockMovement.deleteMany({
        where: {
          referenceType: "SALE_ITEM_BATCH_ALLOCATION",
          referenceId: { in: allocationIds },
        },
      });

      await tx.saleItemBatchAllocation.deleteMany({
        where: { id: { in: allocationIds } },
      });
    }

    if (orderIds.length) {
      await tx.payment.deleteMany({
        where: { salesOrderId: { in: orderIds } },
      });
    }

    if (actualSaleIds.length) {
      await tx.saleItem.deleteMany({
        where: { saleId: { in: actualSaleIds } },
      });

      await tx.sale.deleteMany({
        where: { id: { in: actualSaleIds } },
      });
    }

    if (orderIds.length) {
      await tx.salesOrderEvent.deleteMany({
        where: { orderId: { in: orderIds } },
      });

      await tx.salesOrderItem.deleteMany({
        where: { orderId: { in: orderIds } },
      });

      await tx.salesOrder.deleteMany({
        where: { id: { in: orderIds } },
      });
    }

    if (allBatchIds.length) {
      await tx.batchUnitPrice.deleteMany({
        where: { productBatchId: { in: allBatchIds } },
      });

      await tx.productBatch.deleteMany({
        where: { id: { in: allBatchIds } },
      });
    }

    if (userIds.length) {
      await tx.user.deleteMany({
        where: { id: { in: userIds } },
      });
    }
  });
};

const withFixture = async (callback, options) => {
  const fixture = await createCompletedSale(options);

  try {
    await callback(fixture);
  } finally {
    await cleanup(fixture);
  }
};

const getBatch = (batchId) =>
  prisma.productBatch.findUniqueOrThrow({
    where: { id: batchId },
    select: {
      id: true,
      status: true,
      remainingQuantity: true,
      batchNumber: true,
    },
  });

const createReturnRequest = async (
  fixture,
  {
    quantity = "1.000",
    itemCondition = "SEALED",
    reason = "Customer returned the item",
  } = {}
) =>
  returnsService.createSaleReturn(
    fixture.sale.id,
    {
      reason,
      notes: "Returns integration test",
      items: [
        {
          allocationId: fixture.allocation.id,
          quantity,
          itemCondition,
        },
      ],
    },
    fixture.cashierActor
  );

const approveReturn = async (
  fixture,
  saleReturn,
  {
    approvedQuantity = "1.000",
    disposition = "RESTOCK",
  } = {}
) =>
  returnsService.approveSaleReturn(
    saleReturn.id,
    {
      reviewNotes: "Inspected by test manager",
      items: saleReturn.items.map((item) => ({
        returnItemId: item.id,
        approvedQuantity,
        ...(Number(approvedQuantity) > 0 ? { disposition } : {}),
      })),
    },
    fixture.managerActor
  );

const expectError = async (operation, expectedMessage) => {
  await assert.rejects(operation, (error) => {
    assert.match(error.message, expectedMessage);
    return true;
  });
};

// --------------------------------------------------
// RESTOCK
// --------------------------------------------------

test(
  "approves a sealed partial return, restores stock and records its ledger movement",
  async () => {
    await withFixture(async (fixture) => {
      const before = await getBatch(fixture.batchId);
      assert.equal(before.remainingQuantity.toString(), "8");

      const saleReturn = await createReturnRequest(fixture, {
        quantity: "1.000",
        itemCondition: "SEALED",
      });

      assert.equal(saleReturn.status, "PENDING");
      assert.equal(saleReturn.items.length, 1);
      assert.equal(
        saleReturn.items[0].requestedBaseQuantity.toString(),
        "1"
      );

      const approved = await approveReturn(
        fixture,
        saleReturn,
        {
          approvedQuantity: "1.000",
          disposition: "RESTOCK",
        }
      );

      assert.equal(approved.status, "APPROVED");
      assert.equal(approved.refundAmount.toString(), "10");
      assert.equal(approved.refundStatus, "PENDING");

      const item = approved.items[0];

      assert.equal(item.disposition, "RESTOCK");
      assert.equal(item.approvedBaseQuantity.toString(), "1");
      assert.equal(item.refundAmount.toString(), "10");
      assert.equal(item.costAmount.toString(), "4");
      assert.equal(item.returnBatchId, null);

      const after = await getBatch(fixture.batchId);
      assert.equal(after.remainingQuantity.toString(), "9");

      const movement = await prisma.stockMovement.findFirst({
        where: {
          productBatchId: fixture.batchId,
          movementType: "SALE_RETURN",
          referenceType: "SALE_RETURN_ITEM",
          referenceId: item.id,
        },
      });

      assert.ok(movement);
      assert.equal(movement.quantityDelta.toString(), "1");
      assert.equal(movement.quantityBefore.toString(), "8");
      assert.equal(movement.quantityAfter.toString(), "9");
      assert.equal(movement.createdById, fixture.manager.id);
    });
  }
);

// --------------------------------------------------
// QUARANTINE
// --------------------------------------------------

test(
  "quarantines returned stock in a separate batch without changing the original batch",
  async () => {
    await withFixture(async (fixture) => {
      const originalBefore = await getBatch(fixture.batchId);

      const saleReturn = await createReturnRequest(fixture, {
        quantity: "1.000",
        itemCondition: "OPENED",
      });

      const approved = await approveReturn(
        fixture,
        saleReturn,
        {
          approvedQuantity: "1.000",
          disposition: "QUARANTINE",
        }
      );

      const item = approved.items[0];

      assert.equal(item.disposition, "QUARANTINE");
      assert.ok(item.returnBatchId);

      const originalAfter = await getBatch(fixture.batchId);
      assert.equal(
        originalAfter.remainingQuantity.toString(),
        originalBefore.remainingQuantity.toString()
      );

      const quarantineBatch = await getBatch(item.returnBatchId);

      assert.equal(quarantineBatch.status, "QUARANTINED");
      assert.equal(
        quarantineBatch.remainingQuantity.toString(),
        "1"
      );
      assert.match(quarantineBatch.batchNumber, /^RT-/);

      const movement = await prisma.stockMovement.findFirst({
        where: {
          productBatchId: item.returnBatchId,
          movementType: "SALE_RETURN",
          referenceType: "SALE_RETURN_ITEM",
          referenceId: item.id,
        },
      });

      assert.ok(movement);
      assert.equal(movement.quantityDelta.toString(), "1");
      assert.equal(movement.quantityBefore.toString(), "0");
      assert.equal(movement.quantityAfter.toString(), "1");
    });
  }
);

// --------------------------------------------------
// WRITE-OFF
// --------------------------------------------------

test(
  "records a write-off return without increasing sellable inventory",
  async () => {
    await withFixture(async (fixture) => {
      const before = await getBatch(fixture.batchId);

      const saleReturn = await createReturnRequest(fixture, {
        quantity: "1.000",
        itemCondition: "DAMAGED",
      });

      const approved = await approveReturn(
        fixture,
        saleReturn,
        {
          approvedQuantity: "1.000",
          disposition: "WRITE_OFF",
        }
      );

      assert.equal(approved.status, "APPROVED");
      assert.equal(approved.items[0].disposition, "WRITE_OFF");
      assert.equal(approved.items[0].refundAmount.toString(), "10");

      const after = await getBatch(fixture.batchId);

      assert.equal(
        after.remainingQuantity.toString(),
        before.remainingQuantity.toString()
      );

      const movement = await prisma.stockMovement.findFirst({
        where: {
          referenceType: "SALE_RETURN_ITEM",
          referenceId: approved.items[0].id,
        },
      });

      assert.equal(movement, null);
    });
  }
);

// --------------------------------------------------
// REJECTION
// --------------------------------------------------

test(
  "rejects a return without changing inventory or creating refund records",
  async () => {
    await withFixture(async (fixture) => {
      const before = await getBatch(fixture.batchId);

      const saleReturn = await createReturnRequest(fixture);

      const rejected = await returnsService.rejectSaleReturn(
        saleReturn.id,
        "The returned item does not meet the return policy.",
        fixture.managerActor
      );

      assert.equal(rejected.status, "REJECTED");

      const after = await getBatch(fixture.batchId);

      assert.equal(
        after.remainingQuantity.toString(),
        before.remainingQuantity.toString()
      );

      assert.equal(rejected.refunds.length, 0);
    });
  }
);

// --------------------------------------------------
// RESTOCK SAFETY
// --------------------------------------------------

test(
  "does not allow opened items to be restocked",
  async () => {
    await withFixture(async (fixture) => {
      const before = await getBatch(fixture.batchId);

      const saleReturn = await createReturnRequest(fixture, {
        itemCondition: "OPENED",
      });

      await expectError(
        () =>
          approveReturn(fixture, saleReturn, {
            approvedQuantity: "1.000",
            disposition: "RESTOCK",
          }),
        /cannot be restocked/i
      );

      const after = await getBatch(fixture.batchId);

      assert.equal(
        after.remainingQuantity.toString(),
        before.remainingQuantity.toString()
      );

      const unchanged = await returnsService.getSaleReturnById(
        saleReturn.id,
        fixture.managerActor
      );

      assert.equal(unchanged.status, "PENDING");
    });
  }
);

// --------------------------------------------------
// PENDING QUANTITY RESERVATION
// --------------------------------------------------

test(
  "reserves pending quantities and releases them after rejection",
  async () => {
    await withFixture(async (fixture) => {
      const first = await createReturnRequest(fixture, {
        quantity: "1.000",
      });

      // The sale allocated two units. One is already reserved
      // by the first pending return, so only one remains.
      await expectError(
        () =>
          createReturnRequest(fixture, {
            quantity: "2.000",
          }),
        /exceeds the remaining returnable quantity/i
      );

      const eligibleWhilePending =
        await returnsService.getEligibleSaleItems(
          fixture.sale.id,
          fixture.cashierActor
        );

      assert.equal(
        eligibleWhilePending.items[0].allocations[0]
          .returnableBaseQuantity,
        "1.000"
      );

      await returnsService.rejectSaleReturn(
        first.id,
        "Rejected for reservation test.",
        fixture.managerActor
      );

      const eligibleAfterRejection =
        await returnsService.getEligibleSaleItems(
          fixture.sale.id,
          fixture.cashierActor
        );

      assert.equal(
        eligibleAfterRejection.items[0].allocations[0]
          .returnableBaseQuantity,
        "2.000"
      );

      const second = await createReturnRequest(fixture, {
        quantity: "2.000",
      });

      assert.equal(second.status, "PENDING");
    });
  }
);

// --------------------------------------------------
// OVER-RETURN PROTECTION
// --------------------------------------------------

test(
  "prevents concurrent return requests from reserving the same sold quantity",
  async () => {
    await withFixture(async (fixture) => {
      const attempts = await Promise.allSettled([
        createReturnRequest(fixture, { quantity: "2.000" }),
        createReturnRequest(fixture, { quantity: "2.000" }),
      ]);

      const successful = attempts.filter(
        (result) => result.status === "fulfilled"
      );

      const failed = attempts.filter(
        (result) => result.status === "rejected"
      );

      assert.equal(successful.length, 1);
      assert.equal(failed.length, 1);

      assert.match(
        failed[0].reason.message,
        /exceeds the remaining returnable quantity/i
      );

      const savedReturns = await prisma.saleReturn.findMany({
        where: { saleId: fixture.sale.id },
        include: { items: true },
      });

      const totalReserved = savedReturns.reduce(
        (sum, record) =>
          sum + Number(record.items[0].requestedBaseQuantity),
        0
      );

      assert.equal(totalReserved, 2);
    });
  }
);

// --------------------------------------------------
// REFUND PAYOUT
// --------------------------------------------------

test(
  "records split refund payouts and preserves the original payment",
  async () => {
    await withFixture(async (fixture) => {
      const originalPayment = await prisma.payment.findUniqueOrThrow({
        where: { id: fixture.payment.id },
      });

      const saleReturn = await createReturnRequest(fixture, {
        quantity: "1.000",
      });

      const approved = await approveReturn(
        fixture,
        saleReturn,
        {
          approvedQuantity: "1.000",
          disposition: "RESTOCK",
        }
      );

      assert.equal(approved.refundAmount.toString(), "10");

      const firstPayout = await returnsService.recordRefundPayout(
        saleReturn.id,
        {
          method: "CASH",
          amount: "4.00",
          notes: "First partial refund",
        },
        fixture.cashierActor
      );

      assert.equal(firstPayout.refundStatus, "PENDING");
      assert.equal(firstPayout.refunds.length, 1);

      await expectError(
        () =>
          returnsService.recordRefundPayout(
            saleReturn.id,
            {
              method: "CASH",
              amount: "7.00",
            },
            fixture.cashierActor
          ),
        /exceeds the remaining approved amount/i
      );

      const secondPayout = await returnsService.recordRefundPayout(
        saleReturn.id,
        {
          method: "CASH",
          amount: "6.00",
          notes: "Second partial refund",
        },
        fixture.cashierActor
      );

      assert.equal(secondPayout.refundStatus, "PAID");
      assert.equal(secondPayout.refunds.length, 2);

      const payoutTotal = secondPayout.refunds.reduce(
        (sum, refund) => sum + Number(refund.amount),
        0
      );

      assert.equal(payoutTotal, 10);

      const unchangedPayment =
        await prisma.payment.findUniqueOrThrow({
          where: { id: fixture.payment.id },
        });

      assert.equal(unchangedPayment.id, originalPayment.id);
      assert.equal(
        unchangedPayment.amount.toString(),
        originalPayment.amount.toString()
      );
      assert.equal(unchangedPayment.status, "CONFIRMED");
      assert.equal(unchangedPayment.saleId, fixture.sale.id);
    });
  }
);

// --------------------------------------------------
// REFUND CONCURRENCY
// --------------------------------------------------

test(
  "prevents concurrent refund payouts from exceeding the approved amount",
  async () => {
    await withFixture(async (fixture) => {
      const saleReturn = await createReturnRequest(fixture, {
        quantity: "2.000",
      });

      await approveReturn(
        fixture,
        saleReturn,
        {
          approvedQuantity: "2.000",
          disposition: "RESTOCK",
        }
      );

      const attempts = await Promise.allSettled([
        returnsService.recordRefundPayout(
          saleReturn.id,
          { method: "CASH", amount: "15.00" },
          fixture.cashierActor
        ),
        returnsService.recordRefundPayout(
          saleReturn.id,
          { method: "CASH", amount: "15.00" },
          fixture.cashierActor
        ),
      ]);

      const successful = attempts.filter(
        (result) => result.status === "fulfilled"
      );

      const failed = attempts.filter(
        (result) => result.status === "rejected"
      );

      assert.equal(successful.length, 1);
      assert.equal(failed.length, 1);

      assert.match(
        failed[0].reason.message,
        /exceeds the remaining approved amount/i
      );

      const saved = await returnsService.getSaleReturnById(
        saleReturn.id,
        fixture.cashierActor
      );

      assert.equal(saved.refunds.length, 1);
      assert.equal(saved.refunds[0].amount.toString(), "15");
      assert.equal(saved.refundStatus, "PENDING");

      const finalPayout = await returnsService.recordRefundPayout(
        saleReturn.id,
        { method: "CASH", amount: "5.00" },
        fixture.cashierActor
      );

      assert.equal(finalPayout.refundStatus, "PAID");
      assert.equal(finalPayout.refunds.length, 2);
    });
  }
);

// --------------------------------------------------
// EXPIRED BATCH RESTOCK PROTECTION
// --------------------------------------------------

test(
  "does not allow an expired original batch to be restocked",
  async () => {
    await withFixture(async (fixture) => {
      const saleReturn = await createReturnRequest(fixture, {
        quantity: "1.000",
        itemCondition: "SEALED",
      });

      // The sale was completed while the batch was valid.
      // Expire it before manager approval.
      const yesterday = getAddisAbabaDate();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);

      await prisma.productBatch.update({
        where: { id: fixture.batchId },
        data: { expiryDate: yesterday },
      });

      const before = await getBatch(fixture.batchId);
      assert.equal(before.remainingQuantity.toString(), "8");

      await expectError(
        () =>
          approveReturn(fixture, saleReturn, {
            approvedQuantity: "1.000",
            disposition: "RESTOCK",
          }),
        /not eligible for restocking/i
      );

      const after = await getBatch(fixture.batchId);

      assert.equal(after.remainingQuantity.toString(), "8");

      const unchanged = await returnsService.getSaleReturnById(
        saleReturn.id,
        fixture.managerActor
      );

      assert.equal(unchanged.status, "PENDING");
      assert.equal(unchanged.items[0].approvedBaseQuantity, null);

      const movement = await prisma.stockMovement.findFirst({
        where: {
          referenceType: "SALE_RETURN_ITEM",
          referenceId: saleReturn.items[0].id,
        },
      });

      assert.equal(movement, null);
    });
  }
);

// --------------------------------------------------
// PARTIAL APPROVAL AND RESERVATION RELEASE
// --------------------------------------------------

test(
  "releases unapproved quantities after partial manager approval",
  async () => {
    await withFixture(async (fixture) => {
      const first = await createReturnRequest(fixture, {
        quantity: "2.000",
      });

      // The cashier requested two units, but the manager approves one.
      const approved = await approveReturn(
        fixture,
        first,
        {
          approvedQuantity: "1.000",
          disposition: "RESTOCK",
        }
      );

      assert.equal(approved.status, "APPROVED");
      assert.equal(
        approved.items[0].requestedBaseQuantity.toString(),
        "2"
      );
      assert.equal(
        approved.items[0].approvedBaseQuantity.toString(),
        "1"
      );

      // One unit remains returnable:
      // 2 sold - 1 approved = 1 available.
      const eligible = await returnsService.getEligibleSaleItems(
        fixture.sale.id,
        fixture.cashierActor
      );

      assert.equal(
        eligible.items[0].allocations[0].returnableBaseQuantity,
        "1.000"
      );

      // The cashier can register the unapproved remaining unit.
      const second = await createReturnRequest(fixture, {
        quantity: "1.000",
      });

      assert.equal(second.status, "PENDING");

      const eligibleAfterSecond = await returnsService.getEligibleSaleItems(
        fixture.sale.id,
        fixture.cashierActor
      );

      assert.equal(
        eligibleAfterSecond.items[0].allocations[0]
          .returnableBaseQuantity,
        "0.000"
      );

      const batch = await getBatch(fixture.batchId);
      assert.equal(batch.remainingQuantity.toString(), "9");
    });
  }
);

// --------------------------------------------------
// DUPLICATE APPROVAL PROTECTION
// --------------------------------------------------

test(
  "does not allow a manager to approve the same return twice",
  async () => {
    await withFixture(async (fixture) => {
      const saleReturn = await createReturnRequest(fixture, {
        quantity: "1.000",
      });

      const approved = await approveReturn(
        fixture,
        saleReturn,
        {
          approvedQuantity: "1.000",
          disposition: "RESTOCK",
        }
      );

      assert.equal(approved.status, "APPROVED");

      await expectError(
        () =>
          approveReturn(
            fixture,
            saleReturn,
            {
              approvedQuantity: "1.000",
              disposition: "RESTOCK",
            }
          ),
        /only pending returns can be approved/i
      );

      const batch = await getBatch(fixture.batchId);

      // Stock must only be restored once.
      assert.equal(batch.remainingQuantity.toString(), "9");

      const movements = await prisma.stockMovement.findMany({
        where: {
          referenceType: "SALE_RETURN_ITEM",
          referenceId: saleReturn.items[0].id,
          movementType: "SALE_RETURN",
        },
      });

      assert.equal(movements.length, 1);

      const saved = await returnsService.getSaleReturnById(
        saleReturn.id,
        fixture.managerActor
      );

      assert.equal(saved.status, "APPROVED");
      assert.equal(saved.refunds.length, 0);
    });
  }
);

// --------------------------------------------------
// ELECTRONIC REFUND REFERENCE
// --------------------------------------------------

test(
  "requires an electronic transaction reference before recording a refund payout",
  async () => {
    await withFixture(async (fixture) => {
      const saleReturn = await createReturnRequest(fixture, {
        quantity: "1.000",
      });

      await approveReturn(
        fixture,
        saleReturn,
        {
          approvedQuantity: "1.000",
          disposition: "RESTOCK",
        }
      );

      await expectError(
        () =>
          returnsService.recordRefundPayout(
            saleReturn.id,
            {
              method: "CBE",
              amount: "10.00",
            },
            fixture.cashierActor
          ),
        /transaction reference is required/i
      );

      // The rejected attempt must not create a payout.
      const afterRejectedAttempt =
        await returnsService.getSaleReturnById(
          saleReturn.id,
          fixture.cashierActor
        );

      assert.equal(afterRejectedAttempt.refunds.length, 0);
      assert.equal(afterRejectedAttempt.refundStatus, "PENDING");

      // A valid electronic payout with a reference should succeed.
      const paid = await returnsService.recordRefundPayout(
        saleReturn.id,
        {
          method: "CBE",
          amount: "10.00",
          referenceNumber: "CBE-RETURNS-TEST-001",
          notes: "Electronic refund test",
        },
        fixture.cashierActor
      );

      assert.equal(paid.refundStatus, "PAID");
      assert.equal(paid.refunds.length, 1);
      assert.equal(paid.refunds[0].method, "CBE");
      assert.equal(
        paid.refunds[0].referenceNumber,
        "CBE-RETURNS-TEST-001"
      );
    });
  }
);

// --------------------------------------------------
// ROLE AUTHORIZATION
// --------------------------------------------------

test(
  "enforces cashier and manager permissions across return operations",
  async () => {
    await withFixture(async (fixture) => {
      const sellerActor = {
        id: fixture.seller.id,
        role: fixture.seller.role,
      };

      const returnData = {
        reason: "Unauthorized return registration attempt",
        items: [
          {
            allocationId: fixture.allocation.id,
            quantity: "1.000",
            itemCondition: "SEALED",
          },
        ],
      };

      // Only cashiers can register returns.
      await expectError(
        () =>
          returnsService.createSaleReturn(
            fixture.sale.id,
            returnData,
            fixture.managerActor
          ),
        /only cashier users can register a sales return/i
      );

      await expectError(
        () =>
          returnsService.createSaleReturn(
            fixture.sale.id,
            returnData,
            sellerActor
          ),
        /only cashier users can register a sales return/i
      );

      // Create a legitimate return using the cashier.
      const saleReturn = await createReturnRequest(fixture);

      // Only managers can approve returns.
      await expectError(
        () =>
          returnsService.approveSaleReturn(
            saleReturn.id,
            {
              reviewNotes: "Unauthorized approval",
              items: [
                {
                  returnItemId: saleReturn.items[0].id,
                  approvedQuantity: "1.000",
                  disposition: "RESTOCK",
                },
              ],
            },
            fixture.cashierActor
          ),
        /only manager users can approve sales returns/i
      );

      // Only managers can reject returns.
      await expectError(
        () =>
          returnsService.rejectSaleReturn(
            saleReturn.id,
            "Unauthorized rejection",
            fixture.cashierActor
          ),
        /only manager users can reject sales returns/i
      );

      // Only cashiers can record refund payouts.
      await expectError(
        () =>
          returnsService.recordRefundPayout(
            saleReturn.id,
            {
              method: "CASH",
              amount: "1.00",
            },
            fixture.managerActor
          ),
        /only cashier users can record customer refund payouts/i
      );

      // Unauthorized operations must not change the return.
      const saved = await returnsService.getSaleReturnById(
        saleReturn.id,
        fixture.managerActor
      );

      assert.equal(saved.status, "PENDING");
      assert.equal(saved.refunds.length, 0);
    });
  }
);

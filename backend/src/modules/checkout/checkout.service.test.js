
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as salesOrderService from "../sales-order/sales-order.service.js";
import * as checkoutService from "./checkout.service.js";
import * as paymentService from "../payment/payment.service.js";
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
      username: `checkout-${role.toLowerCase()}-${suffix}`,
      passwordHash: "checkout-test-only-not-a-real-password-hash",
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
  purchasePrice,
  sellingPrice,
  quantity,
  receivedAt,
  expiryDate,
  includeUnitPrice = true,
}) => {
  const suffix = randomBytes(5).toString("hex");

  const batch = await prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `CHECKOUT-TEST-${suffix}`,
      status: "ACTIVE",

      purchasePrice,
      sellingPrice,

      quantityReceived: quantity,
      remainingQuantity: quantity,

      expiryDate,
      receivedAt,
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
      sellerNotes: "Checkout service integration test",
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


const cleanup = async ({
  orderIds = [],
  batchIds = [],
  userIds = [],
}) => {
  await prisma.$transaction(async (tx) => {
    // Find completed sales belonging to these test orders.
    const sales = orderIds.length
      ? await tx.sale.findMany({
          where: {
            salesOrderId: {
              in: orderIds,
            },
          },
          select: {
            id: true,
          },
        })
      : [];

    const saleIds = sales.map((sale) => sale.id);

    // Find allocations belonging to these test batches.
    const allocations = batchIds.length
      ? await tx.saleItemBatchAllocation.findMany({
          where: {
            productBatchId: {
              in: batchIds,
            },
          },
          select: {
            id: true,
          },
        })
      : [];

    const allocationIds = allocations.map(
      (allocation) => allocation.id
    );

    // Remove sale stock movements first.
    if (allocationIds.length > 0) {
      await tx.stockMovement.deleteMany({
        where: {
          referenceType: "SALE_ITEM_BATCH_ALLOCATION",
          referenceId: {
            in: allocationIds,
          },
        },
      });
    }

    // Remove allocations before sale items.
    if (allocationIds.length > 0) {
      await tx.saleItemBatchAllocation.deleteMany({
        where: {
          id: {
            in: allocationIds,
          },
        },
      });
    }

    // Remove payments before sales and orders.
    if (orderIds.length > 0) {
      await tx.payment.deleteMany({
        where: {
          salesOrderId: {
            in: orderIds,
          },
        },
      });
    }

    // Remove sale items before sales.
    if (saleIds.length > 0) {
      await tx.saleItem.deleteMany({
        where: {
          saleId: {
            in: saleIds,
          },
        },
      });

      await tx.sale.deleteMany({
        where: {
          id: {
            in: saleIds,
          },
        },
      });
    }

    // Remove sales order history and items.
    if (orderIds.length > 0) {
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

    // Remove temporary batches.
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

    // Remove temporary users last.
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

// --------------------------------------------------
// SUCCESSFUL CHECKOUT QUOTATION
// --------------------------------------------------

test(
  "creates an accurate FEFO checkout quotation without changing inventory",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      // 1. Verify fixtures.
      const [product, unit] = await Promise.all([
        prisma.product.findUnique({
          where: { id: PRODUCT_ID },
        }),

        prisma.productUnit.findUnique({
          where: { id: BASE_UNIT_ID },
        }),
      ]);

      assert.ok(product);
      assert.ok(unit);

      assert.equal(product.isActive, true);
      assert.equal(unit.productId, PRODUCT_ID);
      assert.equal(unit.isActive, true);
      assert.equal(unit.isSellable, true);
      assert.equal(unit.isBaseUnit, true);

      // 2. Create temporary users.
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const anotherCashier = await createTestUser("CASHIER");
      users.push(anotherCashier);

      const sellerActor = {
        id: seller.id,
        role: seller.role,
      };

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const anotherCashierActor = {
        id: anotherCashier.id,
        role: anotherCashier.role,
      };

      // 3. Create two batches with predictable FEFO order.
      const today = getAddisAbabaDate();

      const firstBatch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "1.000",
        expiryDate: today,
        receivedAt: new Date("1900-01-01T00:00:00.000Z"),
      });

      batches.push(firstBatch);

      const secondBatch = await createTestBatch({
        purchasePrice: "5.000000",
        sellingPrice: "12.00",
        quantity: "1.000",
        expiryDate: today,
        receivedAt: new Date("1901-01-01T00:00:00.000Z"),
      });

      batches.push(secondBatch);

      // 4. Create and claim a two-unit order.
      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      // 5. Capture inventory before quotation.
      const inventoryBefore = await getInventorySnapshot();

      // 6. Request quotation.
      const quote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      assert.equal(quote.salesOrderId, order.id);
      assert.equal(quote.orderNumber, order.orderNumber);
      assert.equal(quote.status, "IN_REVIEW");
      assert.equal(quote.currency, "ETB");

      // 7. Verify allocation order.
      assert.equal(quote.items.length, 1);

      const item = quote.items[0];

      assert.equal(item.quantity, "2.000");
      assert.equal(item.requestedBaseQuantity, "2.000");

      assert.equal(item.allocations.length, 2);

      assert.deepEqual(
        item.allocations.map(
          (allocation) => allocation.productBatchId
        ),
        [firstBatch.id, secondBatch.id]
      );

      // 8. Verify allocation quantities.
      assert.equal(
        item.allocations[0].allocatedBaseQuantity,
        "1.000"
      );

      assert.equal(
        item.allocations[1].allocatedBaseQuantity,
        "1.000"
      );

      // 9. Verify selling prices and allocation amounts.
      assert.equal(
        item.allocations[0].sellingPricePerSaleUnit,
        "10.00"
      );

      assert.equal(
        item.allocations[0].lineAmount,
        "10.00"
      );

      assert.equal(
        item.allocations[1].sellingPricePerSaleUnit,
        "12.00"
      );

      assert.equal(
        item.allocations[1].lineAmount,
        "12.00"
      );

      // 10. Verify acquisition costs.
      assert.equal(
        item.allocations[0].costAmount,
        "4.000000"
      );

      assert.equal(
        item.allocations[1].costAmount,
        "5.000000"
      );

      assert.equal(item.lineTotal, "22.00");
      assert.equal(item.costOfGoodsSold, "9.000000");

      // 11. Verify order financial totals.
      assert.equal(quote.totalAmount, "22.00");
      assert.equal(quote.totalCost, "9.000000");
      assert.equal(quote.grossProfit, "13.000000");

      // 12. Verify quotation fingerprint.
      assert.match(
        quote.quoteFingerprint,
        /^[a-f0-9]{64}$/
      );

      const repeatedQuote =
        await checkoutService.getCheckoutQuote(
          order.id,
          cashierActor
        );

      assert.equal(
        repeatedQuote.quoteFingerprint,
        quote.quoteFingerprint
      );

      assert.equal(repeatedQuote.totalAmount, "22.00");

      // 13. Wrong cashier must not access this quotation.
      await expectError(
        () =>
          checkoutService.getCheckoutQuote(
            order.id,
            anotherCashierActor
          ),
        /only the active cashier assigned/i
      );

      // 14. Change the second batch's selling price.
      await prisma.batchUnitPrice.updateMany({
        where: {
          productBatchId: secondBatch.id,
          productUnitId: BASE_UNIT_ID,
        },
        data: {
          sellingPrice: "13.00",
        },
      });

      const changedQuote =
        await checkoutService.getCheckoutQuote(
          order.id,
          cashierActor
        );

      assert.equal(changedQuote.totalAmount, "23.00");

      assert.notEqual(
        changedQuote.quoteFingerprint,
        quote.quoteFingerprint
      );

      // 15. Quotation must never deduct stock.
      const inventoryAfter = await getInventorySnapshot();

      assert.deepEqual(inventoryAfter, inventoryBefore);

      console.log("FEFO allocation verified.");
      console.log("Batch-specific selling prices verified.");
      console.log("Acquisition cost calculation verified.");
      console.log("Gross profit calculation verified.");
      console.log("Quotation fingerprint verified.");
      console.log("Cashier ownership verified.");
      console.log("Inventory remained unchanged.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);

// --------------------------------------------------
// MISSING BATCH UNIT PRICE
// --------------------------------------------------

test(
  "rejects quotation when required FEFO batch has no selling price for the requested unit",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const today = getAddisAbabaDate();

      // This batch is deliberately first in FEFO order.
      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "1.000",
        expiryDate: today,
        receivedAt: new Date("1800-01-01T00:00:00.000Z"),
        includeUnitPrice: false,
      });

      batches.push(batch);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "1.000",
      });

      orders.push(order);

      await expectError(
        () =>
          checkoutService.getCheckoutQuote(
            order.id,
            {
              id: cashier.id,
              role: cashier.role,
            }
          ),
        /has no selling price configured/i
      );

      console.log("Missing batch selling price rejection verified.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);

// --------------------------------------------------
// INSUFFICIENT STOCK
// --------------------------------------------------

test(
  "rejects quotation when eligible inventory cannot satisfy the order",
  async () => {
    const users = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "999999.000",
      });

      orders.push(order);

      await expectError(
        () =>
          checkoutService.getCheckoutQuote(
            order.id,
            {
              id: cashier.id,
              role: cashier.role,
            }
          ),
        /insufficient eligible stock/i
      );

      console.log("Insufficient stock rejection verified.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);

// --------------------------------------------------
// SUCCESSFUL CHECKOUT FINALIZATION
// --------------------------------------------------

test(
  "finalizes checkout atomically with confirmed payment, stock deduction, sale and ledger records",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      // 1. Create temporary users.
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      // 2. Create one predictable batch.
      const today = getAddisAbabaDate();

      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "5.000",
        expiryDate: new Date(
          today.getTime() + 30 * 24 * 60 * 60 * 1000
        ),
        receivedAt: new Date(),
      });

      batches.push(batch);

      // 3. Create and claim a one-unit sales order.
      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      // 4. Verify initial stock.
      const initialBatch = await prisma.productBatch.findUnique({
        where: {
          id: batch.id,
        },
        select: {
          remainingQuantity: true,
        },
      });

      assert.equal(
        initialBatch.remainingQuantity.toString(),
        "5"
      );

      // 5. Calculate the authoritative checkout quotation.
      const quote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      assert.equal(quote.totalAmount, "20.00");
      assert.equal(quote.totalCost, "8.000000");
      assert.equal(quote.grossProfit, "12.000000");

      assert.equal(
        quote.items[0].allocations.length,
        1
      );

      assert.equal(
        quote.items[0].allocations[0].productBatchId,
        batch.id
      );

      // 6. Record a cash payment against this exact quotation.
      const payment = await paymentService.createPayment(
        order.id,
        {
          amount: quote.totalAmount,
          method: "CASH",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      assert.equal(payment.status, "PENDING");

      // 7. Confirm the payment.
      const confirmedPayment =
        await paymentService.confirmPayment(
          order.id,
          payment.id,
          cashierActor
        );

      assert.equal(confirmedPayment.status, "CONFIRMED");

      // 8. Finalize checkout.
      const sale = await checkoutService.finalizeCheckout(
        order.id,
        cashierActor
      );

      assert.ok(sale);

      // 9. Verify sale information.
      assert.equal(sale.salesOrderId, order.id);
      assert.equal(sale.sellerId, seller.id);
      assert.equal(sale.cashierId, cashier.id);

      assert.equal(sale.totalAmount.toString(), "20");
      assert.equal(sale.totalCost.toString(), "8");
      assert.equal(sale.grossProfit.toString(), "12");

      assert.match(
        sale.saleNumber,
        /^SL-\d{8}-[A-F0-9]{8}$/
      );

      // 10. Verify sale item snapshots.
      assert.equal(sale.items.length, 1);

      const saleItem = sale.items[0];

      assert.equal(saleItem.productId, PRODUCT_ID);
      assert.equal(saleItem.productUnitId, BASE_UNIT_ID);

      assert.equal(saleItem.quantity.toString(), "2");

      assert.equal(saleItem.lineTotal.toString(), "20");
      assert.equal(
        saleItem.costOfGoodsSold.toString(),
        "8"
      );

      // 11. Verify batch allocation.
      assert.equal(
        saleItem.batchAllocations.length,
        1
      );

      const allocation = saleItem.batchAllocations[0];

      assert.equal(
        allocation.productBatchId,
        batch.id
      );

      assert.equal(
        allocation.allocatedBaseQuantity.toString(),
        "2"
      );

      assert.equal(
        allocation.sellingPricePerSaleUnit.toString(),
        "10"
      );

      assert.equal(
        allocation.unitCostSnapshot.toString(),
        "4"
      );

      assert.equal(
        allocation.lineAmount.toString(),
        "20"
      );

      assert.equal(
        allocation.costAmount.toString(),
        "8"
      );

      // 12. Verify inventory deduction.
      const updatedBatch =
        await prisma.productBatch.findUnique({
          where: {
            id: batch.id,
          },
          select: {
            remainingQuantity: true,
          },
        });

      assert.equal(
        updatedBatch.remainingQuantity.toString(),
        "3"
      );

      // 13. Verify immutable stock movement.
      const movements =
        await prisma.stockMovement.findMany({
          where: {
            productBatchId: batch.id,
            movementType: "SALE",
            referenceType:
              "SALE_ITEM_BATCH_ALLOCATION",
            referenceId: allocation.id,
          },
        });

      assert.equal(movements.length, 1);

      assert.equal(
        movements[0].quantityDelta.toString(),
        "-2"
      );

      assert.equal(
        movements[0].quantityBefore.toString(),
        "5"
      );

      assert.equal(
        movements[0].quantityAfter.toString(),
        "3"
      );

      assert.equal(
        movements[0].createdById,
        cashier.id
      );

      // 14. Verify payment linked to the sale.
      const savedPayment =
        await prisma.payment.findUnique({
          where: {
            id: payment.id,
          },
        });

      assert.ok(savedPayment);

      assert.equal(savedPayment.status, "CONFIRMED");
      assert.equal(savedPayment.saleId, sale.id);
      assert.equal(savedPayment.salesOrderId, order.id);

      // 15. Verify order conversion.
      const convertedOrder =
        await prisma.salesOrder.findUnique({
          where: {
            id: order.id,
          },
          include: {
            events: true,
          },
        });

      assert.equal(
        convertedOrder.status,
        "CONVERTED_TO_SALE"
      );

      assert.equal(convertedOrder.cashierId, cashier.id);
      assert.ok(convertedOrder.convertedAt);

      assert.ok(
        convertedOrder.events.some(
          (event) =>
            event.eventType === "CONVERTED_TO_SALE" &&
            event.actorId === cashier.id
        )
      );

      console.log("Sale creation verified.");
      console.log("Sale item snapshots verified.");
      console.log("FEFO batch allocation persisted.");
      console.log("Inventory deduction verified.");
      console.log("Stock movement ledger verified.");
      console.log("Confirmed payment linked to sale.");
      console.log("Sales order conversion verified.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);
test(
  "rejects checkout when confirmed payments are less than the quotation total",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "5.000",
        expiryDate: new Date(
          getAddisAbabaDate().getTime() + 30 * 24 * 60 * 60 * 1000
        ),
        receivedAt: new Date(),
      });

      batches.push(batch);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      const inventoryBefore = await getInventorySnapshot();

      const quote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      assert.equal(quote.totalAmount, "20.00");

      const payment = await paymentService.createPayment(
        order.id,
        {
          amount: "10.00",
          method: "CASH",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      await paymentService.confirmPayment(
        order.id,
        payment.id,
        cashierActor
      );

      await expectError(
        () => checkoutService.finalizeCheckout(order.id, cashierActor),
        /Insufficient confirmed payment/
      );

      const savedOrder = await prisma.salesOrder.findUnique({
        where: { id: order.id },
      });

      assert.equal(savedOrder.status, "IN_REVIEW");

      const sale = await prisma.sale.findUnique({
        where: { salesOrderId: order.id },
      });

      assert.equal(sale, null);

      const savedPayment = await prisma.payment.findUnique({
        where: { id: payment.id },
      });

      assert.equal(savedPayment.status, "CONFIRMED");
      assert.equal(savedPayment.saleId, null);

      const inventoryAfter = await getInventorySnapshot();

      assert.deepEqual(inventoryAfter, inventoryBefore);

      console.log("Insufficient confirmed payment rejected.");
      console.log("Confirmed payment preserved.");
      console.log("No sale was created.");
      console.log("Inventory remained unchanged.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);
test(
  "rejects checkout when payments are still pending",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "5.000",
        expiryDate: new Date(
          getAddisAbabaDate().getTime() + 30 * 24 * 60 * 60 * 1000
        ),
        receivedAt: new Date(),
      });

      batches.push(batch);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      const inventoryBefore = await getInventorySnapshot();

      const quote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      assert.equal(quote.totalAmount, "20.00");

      const payment = await paymentService.createPayment(
        order.id,
        {
          amount: "10.00",
          method: "CASH",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      assert.equal(payment.status, "PENDING");

      await expectError(
        () => checkoutService.finalizeCheckout(order.id, cashierActor),
        /All pending payments must be confirmed or voided/
      );

      const savedOrder = await prisma.salesOrder.findUnique({
        where: { id: order.id },
      });

      assert.equal(savedOrder.status, "IN_REVIEW");

      const sale = await prisma.sale.findUnique({
        where: { salesOrderId: order.id },
      });

      assert.equal(sale, null);

      const savedPayment = await prisma.payment.findUnique({
        where: { id: payment.id },
      });

      assert.equal(savedPayment.status, "PENDING");
      assert.equal(savedPayment.saleId, null);

      const inventoryAfter = await getInventorySnapshot();

      assert.deepEqual(inventoryAfter, inventoryBefore);

      console.log("Pending payment rejected.");
      console.log("Pending payment preserved.");
      console.log("No sale was created.");
      console.log("Inventory remained unchanged.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);

test(
  "rejects checkout when confirmed payment belongs to an outdated quotation",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "5.000",
        expiryDate: new Date(
          getAddisAbabaDate().getTime() + 30 * 24 * 60 * 60 * 1000
        ),
        receivedAt: new Date(),
      });

      batches.push(batch);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      const inventoryBefore = await getInventorySnapshot();

      // 1. Generate the original quotation.
      const originalQuote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      assert.equal(originalQuote.totalAmount, "20.00");

      // 2. Record the payment using the original quotation.
      const payment = await paymentService.createPayment(
        order.id,
        {
          amount: originalQuote.totalAmount,
          method: "CASH",
          quoteFingerprint: originalQuote.quoteFingerprint,
        },
        cashierActor
      );

      assert.equal(payment.status, "PENDING");

      // 3. Confirm the original payment.
      const confirmedPayment = await paymentService.confirmPayment(
        order.id,
        payment.id,
        cashierActor
      );

      assert.equal(confirmedPayment.status, "CONFIRMED");

      // 4. Change the batch selling price after payment confirmation.
      const priceUpdate = await prisma.batchUnitPrice.updateMany({
        where: {
          productBatchId: batch.id,
          productUnitId: BASE_UNIT_ID,
        },
        data: {
          sellingPrice: "12.00",
        },
      });

      assert.equal(priceUpdate.count, 1);

      // 5. Generate a fresh quotation.
      const updatedQuote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      assert.equal(updatedQuote.totalAmount, "24.00");

      assert.notEqual(
        updatedQuote.quoteFingerprint,
        originalQuote.quoteFingerprint
      );

      // 6. Attempt checkout using the outdated confirmed payment.
      await expectError(
        () => checkoutService.finalizeCheckout(order.id, cashierActor),
        /outdated checkout quotation/i
      );

      // 7. Verify that no sale was created.
      const sale = await prisma.sale.findUnique({
        where: {
          salesOrderId: order.id,
        },
      });

      assert.equal(sale, null);

      // 8. Verify that the original payment remains confirmed and unlinked.
      const savedPayment = await prisma.payment.findUnique({
        where: {
          id: payment.id,
        },
      });

      assert.equal(savedPayment.status, "CONFIRMED");
      assert.equal(savedPayment.saleId, null);

      // 9. Verify that the order remains in review.
      const savedOrder = await prisma.salesOrder.findUnique({
        where: {
          id: order.id,
        },
      });

      assert.equal(savedOrder.status, "IN_REVIEW");

      // 10. Verify that no inventory was deducted.
      const inventoryAfter = await getInventorySnapshot();

      assert.deepEqual(inventoryAfter, inventoryBefore);

      console.log("Original quotation verified: 20 ETB.");
      console.log("Confirmed payment preserved.");
      console.log("Batch price changed: 10 ETB -> 12 ETB.");
      console.log("Updated quotation verified: 24 ETB.");
      console.log("Outdated payment rejected during checkout.");
      console.log("No sale was created.");
      console.log("Inventory remained unchanged.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);

// --------------------------------------------------
// STOCK DEPLETION AFTER PAYMENT CONFIRMATION
// --------------------------------------------------

test(
  "rejects checkout when stock becomes insufficient after payment confirmation",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "5.000",
        expiryDate: new Date(
          getAddisAbabaDate().getTime() + 30 * 24 * 60 * 60 * 1000
        ),
        receivedAt: new Date(),
      });

      batches.push(batch);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      // 1. Generate the original quotation.
      const quote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      assert.equal(quote.totalAmount, "20.00");

      // 2. Record payment against the quotation.
      const payment = await paymentService.createPayment(
        order.id,
        {
          amount: quote.totalAmount,
          method: "CASH",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      // 3. Confirm payment.
      await paymentService.confirmPayment(
        order.id,
        payment.id,
        cashierActor
      );

      // 4. Simulate another legitimate stock operation.
      // Only one unit remains, but this order needs two.
      const stockUpdate = await prisma.productBatch.updateMany({
        where: {
          id: batch.id,
          productId: PRODUCT_ID,
        },
        data: {
          remainingQuantity: "1.000",
        },
      });

      assert.equal(stockUpdate.count, 1);

      // --------------------------------------------------
      // DIAGNOSTIC: INSPECT ALL ELIGIBLE BATCHES
      // --------------------------------------------------

      const eligibleBatches = await prisma.productBatch.findMany({
        where: {
          productId: PRODUCT_ID,
          status: "ACTIVE",
          remainingQuantity: {
            gt: 0,
          },
          OR: [
            {
              expiryDate: null,
            },
            {
              expiryDate: {
                gte: getAddisAbabaDate(),
              },
            },
          ],
        },
        select: {
          id: true,
          batchNumber: true,
          remainingQuantity: true,
          expiryDate: true,
          receivedAt: true,
          unitPrices: {
            where: {
              productUnitId: BASE_UNIT_ID,
            },
            select: {
              sellingPrice: true,
            },
          },
        },
        orderBy: [
          {
            expiryDate: {
              sort: "asc",
              nulls: "last",
            },
          },
          {
            receivedAt: "asc",
          },
          {
            id: "asc",
          },
        ],
      });

      console.log(
        "\n========== ELIGIBLE BATCHES AFTER STOCK CHANGE =========="
      );

      console.log(
        JSON.stringify(
          eligibleBatches.map((eligibleBatch) => ({
            id: eligibleBatch.id,
            batchNumber: eligibleBatch.batchNumber,
            remainingQuantity:
              eligibleBatch.remainingQuantity.toString(),
            expiryDate: eligibleBatch.expiryDate,
            receivedAt: eligibleBatch.receivedAt,
            sellingPrice:
              eligibleBatch.unitPrices[0]?.sellingPrice.toString() ??
              null,
          })),
          null,
          2
        )
      );

      console.log(
        "=========================================================\n"
      );

      // --------------------------------------------------
      // ATTEMPT CHECKOUT
      // --------------------------------------------------

      await expectError(
        () =>
          checkoutService.finalizeCheckout(
            order.id,
            cashierActor
          ),
        /insufficient eligible stock/i
      );

      // 5. Verify the order was not converted.
      const savedOrder = await prisma.salesOrder.findUnique({
        where: {
          id: order.id,
        },
      });

      assert.equal(savedOrder.status, "IN_REVIEW");

      // 6. No sale should have been created.
      const sale = await prisma.sale.findUnique({
        where: {
          salesOrderId: order.id,
        },
      });

      assert.equal(sale, null);

      // 7. Confirmed payment must remain unchanged.
      const savedPayment = await prisma.payment.findUnique({
        where: {
          id: payment.id,
        },
      });

      assert.equal(savedPayment.status, "CONFIRMED");
      assert.equal(savedPayment.saleId, null);

      // 8. The modified batch must still have one unit.
      const updatedBatch = await prisma.productBatch.findUnique({
        where: {
          id: batch.id,
        },
        select: {
          remainingQuantity: true,
        },
      });

      assert.equal(
        updatedBatch.remainingQuantity.toString(),
        "1"
      );

      // 9. No sale stock movement should exist for this batch.
      const movements = await prisma.stockMovement.findMany({
        where: {
          productBatchId: batch.id,
          movementType: "SALE",
        },
      });

      assert.equal(movements.length, 0);

      console.log("Stock depletion after payment simulated.");
      console.log("Checkout rejected for insufficient stock.");
      console.log("Confirmed payment preserved.");
      console.log("No sale or sale movement created.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);
// --------------------------------------------------
// DUPLICATE CHECKOUT PREVENTION
// --------------------------------------------------

test(
  "prevents the same sales order from being checked out twice",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "5.000",
        expiryDate: new Date(
          getAddisAbabaDate().getTime() + 30 * 24 * 60 * 60 * 1000
        ),
        receivedAt: new Date(),
      });

      batches.push(batch);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      const quote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      const payment = await paymentService.createPayment(
        order.id,
        {
          amount: quote.totalAmount,
          method: "CASH",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      await paymentService.confirmPayment(
        order.id,
        payment.id,
        cashierActor
      );

      // First checkout must succeed.
      const firstSale = await checkoutService.finalizeCheckout(
        order.id,
        cashierActor
      );

      assert.ok(firstSale);

      // Second checkout must fail because the order is already converted.
      await assert.rejects(
        () => checkoutService.finalizeCheckout(order.id, cashierActor)
      );

      const sales = await prisma.sale.findMany({
        where: {
          salesOrderId: order.id,
        },
      });

      assert.equal(sales.length, 1);
      assert.equal(sales[0].id, firstSale.id);

      const updatedBatch = await prisma.productBatch.findUnique({
        where: { id: batch.id },
        select: { remainingQuantity: true },
      });

      assert.equal(updatedBatch.remainingQuantity.toString(), "3");

      const savedPayment = await prisma.payment.findUnique({
        where: { id: payment.id },
      });

      assert.equal(savedPayment.status, "CONFIRMED");
      assert.equal(savedPayment.saleId, firstSale.id);

      const movements = await prisma.stockMovement.findMany({
        where: {
          productBatchId: batch.id,
          movementType: "SALE",
        },
      });

      assert.equal(movements.length, 1);
      assert.equal(movements[0].quantityDelta.toString(), "-2");

      console.log("First checkout succeeded.");
      console.log("Duplicate checkout rejected.");
      console.log("Exactly one sale exists.");
      console.log("Inventory was deducted only once.");
      console.log("Exactly one sale movement exists.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);

// --------------------------------------------------
// CONCURRENT CHECKOUT PROTECTION
// --------------------------------------------------

test(
  "allows only one successful checkout when two requests run concurrently",
  async () => {
    const users = [];
    const batches = [];
    const orders = [];

    try {
      const seller = await createTestUser("SELLER");
      users.push(seller);

      const cashier = await createTestUser("CASHIER");
      users.push(cashier);

      const cashierActor = {
        id: cashier.id,
        role: cashier.role,
      };

      const batch = await createTestBatch({
        purchasePrice: "4.000000",
        sellingPrice: "10.00",
        quantity: "5.000",
        expiryDate: new Date(
          getAddisAbabaDate().getTime() + 30 * 24 * 60 * 60 * 1000
        ),
        receivedAt: new Date(),
      });

      batches.push(batch);

      const order = await createClaimedOrder({
        seller,
        cashier,
        quantity: "2.000",
      });

      orders.push(order);

      const quote = await checkoutService.getCheckoutQuote(
        order.id,
        cashierActor
      );

      const payment = await paymentService.createPayment(
        order.id,
        {
          amount: quote.totalAmount,
          method: "CASH",
          quoteFingerprint: quote.quoteFingerprint,
        },
        cashierActor
      );

      await paymentService.confirmPayment(
        order.id,
        payment.id,
        cashierActor
      );

      // Submit both requests without waiting for either to finish.
      const results = await Promise.allSettled([
        checkoutService.finalizeCheckout(order.id, cashierActor),
        checkoutService.finalizeCheckout(order.id, cashierActor),
      ]);

      const successful = results.filter(
        (result) => result.status === "fulfilled"
      );

      const rejected = results.filter(
        (result) => result.status === "rejected"
      );

      assert.equal(successful.length, 1);
      assert.equal(rejected.length, 1);

      const sale = await prisma.sale.findUnique({
        where: {
          salesOrderId: order.id,
        },
      });

      assert.ok(sale);

      const updatedBatch = await prisma.productBatch.findUnique({
        where: { id: batch.id },
        select: { remainingQuantity: true },
      });

      assert.equal(updatedBatch.remainingQuantity.toString(), "3");

      const savedPayment = await prisma.payment.findUnique({
        where: { id: payment.id },
      });

      assert.equal(savedPayment.status, "CONFIRMED");
      assert.equal(savedPayment.saleId, sale.id);

      const movements = await prisma.stockMovement.findMany({
        where: {
          productBatchId: batch.id,
          movementType: "SALE",
        },
      });

      assert.equal(movements.length, 1);
      assert.equal(movements[0].quantityDelta.toString(), "-2");

      console.log("Two concurrent checkout requests submitted.");
      console.log("Exactly one checkout succeeded.");
      console.log("The competing checkout was rejected.");
      console.log("Only one sale and stock movement persisted.");
    } finally {
      await cleanup({
        orderIds: orders.map((order) => order.id),
        batchIds: batches.map((batch) => batch.id),
        userIds: users.map((user) => user.id),
      });
    }
  }
);


import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as checkoutRepository from "./checkout.repository.js";
import * as stockReceiptService from "../stock/stock-receipt.service.js";

// Existing local test records.
// Do not use these fixtures against production databases.
const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const BASE_UNIT_ID =
  "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

const NON_EXISTENT_ID =
  "00000000-0000-4000-8000-000000000001";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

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

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const generateTestToken = () =>
  randomBytes(5).toString("hex").toUpperCase();

const createTestSupplier = async () => {
  return prisma.supplier.create({
    data: {
      name: `Checkout Repository Test Supplier ${generateTestToken()}`,
      isActive: true,
    },
  });
};

const createTestOrder = async () => {
  const orderNumber =
    `CO-TEST-${generateTestToken()}`;

  return prisma.salesOrder.create({
    data: {
      orderNumber,
      sellerId: MANAGER_ID,
      sellerNotes: "Checkout repository integration test",
    },
  });
};

const cleanupOrder = async (orderId) => {
  if (!orderId) return;

  await prisma.$transaction(async (tx) => {
    await tx.salesOrderEvent.deleteMany({
      where: { orderId },
    });

    await tx.salesOrderItem.deleteMany({
      where: { orderId },
    });

    await tx.salesOrder.delete({
      where: { id: orderId },
    });
  });
};

// --------------------------------------------------
// STOCK RECEIPT TEST FIXTURES
// --------------------------------------------------

const getReceiptFixtureUnits = async () => {
  const units = await prisma.productUnit.findMany({
    where: {
      productId: PRODUCT_ID,
      isActive: true,
    },
  });

  const baseUnit = units.find(
    (unit) =>
      unit.id === BASE_UNIT_ID &&
      unit.isBaseUnit &&
      unit.isSellable
  );

  assert.ok(
    baseUnit,
    "The checkout test product must have the expected active, sellable base unit."
  );

  const purchaseUnit = units.find(
    (unit) => unit.isPurchasable
  );

  assert.ok(
    purchaseUnit,
    "The checkout test product must have an active purchasable unit."
  );

  return {
    baseUnit,
    purchaseUnit,
  };
};

// Deletes only records belonging to the supplied test receipts.
const cleanupTestReceipts = async (receiptIds) => {
  if (!receiptIds?.length) return;

  await prisma.$transaction(async (tx) => {
    // Capture supplier IDs before deleting receipts.
    const receipts = await tx.stockReceipt.findMany({
      where: {
        id: {
          in: receiptIds,
        },
      },
      select: {
        supplierId: true,
      },
    });

    const supplierIds = [
      ...new Set(
        receipts
          .map((receipt) => receipt.supplierId)
          .filter(Boolean)
      ),
    ];

    const items = await tx.stockReceiptItem.findMany({
      where: {
        receiptId: {
          in: receiptIds,
        },
      },
      select: {
        id: true,
      },
    });

    const itemIds = items.map((item) => item.id);

    const batches = await tx.productBatch.findMany({
      where: {
        stockReceiptItemId: {
          in: itemIds,
        },
      },
      select: {
        id: true,
      },
    });

    const batchIds = batches.map((batch) => batch.id);

    if (batchIds.length || itemIds.length) {
      const movementConditions = [];

      if (batchIds.length) {
        movementConditions.push({
          productBatchId: {
            in: batchIds,
          },
        });
      }

      if (itemIds.length) {
        movementConditions.push({
          referenceId: {
            in: itemIds,
          },
        });
      }

      await tx.stockMovement.deleteMany({
        where: {
          OR: movementConditions,
        },
      });
    }

    if (batchIds.length) {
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

    if (itemIds.length) {
      await tx.stockReceiptItemUnitPrice.deleteMany({
        where: {
          receiptItemId: {
            in: itemIds,
          },
        },
      });

      await tx.stockReceiptItem.deleteMany({
        where: {
          id: {
            in: itemIds,
          },
        },
      });
    }

    await tx.stockReceipt.deleteMany({
      where: {
        id: {
          in: receiptIds,
        },
      },
    });

    // Only remove suppliers that no longer have receipts.
    if (supplierIds.length) {
      await tx.supplier.deleteMany({
        where: {
          id: {
            in: supplierIds,
          },
          stockReceipts: {
            none: {},
          },
        },
      });
    }
  });
};

// Creates real inventory using the two-stage stock receipt workflow.
const createTestInventory = async ({
  expiryDays = [30],
} = {}) => {
  const { baseUnit, purchaseUnit } =
    await getReceiptFixtureUnits();

  const supplier = await createTestSupplier();

  const receiptIds = [];

  try {
    const receivedAt = getAddisAbabaDate();

    for (const days of expiryDays) {
      const token = generateTestToken();
      const batchNumber = `CHECKOUT-REPOSITORY-${token}`;

      // --------------------------------------------------
      // STAGE 1: CREATE PURCHASE REQUEST
      // --------------------------------------------------

      const receipt = await stockReceiptService.createStockReceipt(
        {
          supplierId: supplier.id,
          receivedAt,

          items: [
            {
              productId: PRODUCT_ID,
              purchaseUnitId: purchaseUnit.id,
              requestedQuantity: "10.000",
              notes: "Temporary checkout repository test fixture",
            },
          ],
        },
        MANAGER_ID
      );

      receiptIds.push(receipt.id);

      // --------------------------------------------------
      // STAGE 2: RECORD ACTUAL DELIVERY
      // --------------------------------------------------

      await stockReceiptService.updateStockReceipt(receipt.id, {
        supplierInvoiceNumber: `CHECKOUT-INV-${token}`,
        receivedAt,

        items: [
          {
            productId: PRODUCT_ID,
            purchaseUnitId: purchaseUnit.id,

            requestedQuantity: "10.000",
            receivedQuantity: "10.000",

            batchNumber,
            purchasePricePerPurchaseUnit: "100.00",

            expiryDate: addDays(receivedAt, days),

            notes: "Temporary checkout repository test fixture",

            unitPrices: [
              {
                productUnitId: baseUnit.id,
                sellingPrice: "15.00",
              },
            ],
          },
        ],
      });

      // Refetch the complete receipt after updating,
      // matching the frontend's query-refetch behavior.
      const updatedReceipt =
        await stockReceiptService.getStockReceiptById(
          receipt.id
        );

      assert.equal(updatedReceipt.status, "DRAFT");
      assert.equal(updatedReceipt.items.length, 1);

      // --------------------------------------------------
      // STAGE 3: POST COMPLETED DELIVERY
      // --------------------------------------------------

      await stockReceiptService.postStockReceipt(
        receipt.id,
        MANAGER_ID
      );
    }

    const receiptItems = await prisma.stockReceiptItem.findMany({
      where: {
        receiptId: {
          in: receiptIds,
        },
      },
      select: {
        id: true,
      },
    });

    const itemIds = receiptItems.map((item) => item.id);

    const batches = await prisma.productBatch.findMany({
      where: {
        stockReceiptItemId: {
          in: itemIds,
        },
      },
      select: {
        id: true,
        batchNumber: true,
        productId: true,
        remainingQuantity: true,
        expiryDate: true,
        receivedAt: true,
      },
    });

    assert.equal(
      batches.length,
      expiryDays.length,
      "Every test receipt should create exactly one inventory batch."
    );

    return {
      receiptIds,
      batchIds: batches.map((batch) => batch.id),
      batches,
      baseUnit,
      purchaseUnit,
    };
  } catch (error) {
    await cleanupTestReceipts(receiptIds);

    // If no receipt was created, the supplier still needs cleanup.
    await prisma.supplier.deleteMany({
      where: {
        id: supplier.id,
        stockReceipts: {
          none: {},
        },
      },
    });

    throw error;
  }
};

// --------------------------------------------------
// TRANSACTION AND ROW LOCKING
// --------------------------------------------------

test("locks sales orders and products inside a transaction", async () => {
  let orderId;

  try {
    const order = await createTestOrder();
    orderId = order.id;

    const result = await checkoutRepository.runTransaction(
      async (tx) => {
        const orderLocked =
          await checkoutRepository.lockSalesOrder(orderId, tx);

        const productLocked =
          await checkoutRepository.lockProduct(PRODUCT_ID, tx);

        const missingOrderLocked =
          await checkoutRepository.lockSalesOrder(
            NON_EXISTENT_ID,
            tx
          );

        const missingProductLocked =
          await checkoutRepository.lockProduct(
            NON_EXISTENT_ID,
            tx
          );

        const productsLocked =
          await checkoutRepository.lockProducts(
            [PRODUCT_ID, PRODUCT_ID],
            tx
          );

        const missingProductsLocked =
          await checkoutRepository.lockProducts(
            [PRODUCT_ID, NON_EXISTENT_ID],
            tx
          );

        return {
          orderLocked,
          productLocked,
          missingOrderLocked,
          missingProductLocked,
          productsLocked,
          missingProductsLocked,
        };
      }
    );

    assert.equal(result.orderLocked, true);
    assert.equal(result.productLocked, true);

    assert.equal(result.missingOrderLocked, false);
    assert.equal(result.missingProductLocked, false);

    assert.equal(result.productsLocked, true);
    assert.equal(result.missingProductsLocked, false);

    console.log("Sales order row locking verified.");
    console.log("Product row locking verified.");
    console.log("Missing record handling verified.");
    console.log("Duplicate product IDs handled correctly.");
  } finally {
    await cleanupOrder(orderId);
  }
});

// --------------------------------------------------
// ELIGIBLE BATCH LOCKING
// --------------------------------------------------

test("locks eligible product batches without changing inventory", async () => {
  let fixture;

  try {
    fixture = await createTestInventory({
      expiryDays: [30],
    });

    const asOfDate = getAddisAbabaDate();

    const eligibleBatches =
      await checkoutRepository.findCheckoutBatchesForProduct(
        PRODUCT_ID,
        BASE_UNIT_ID,
        asOfDate
      );

    const beforeQuantities = new Map(
      eligibleBatches.map((batch) => [
        batch.id,
        batch.remainingQuantity.toString(),
      ])
    );

    const lockedBatchIds =
      await checkoutRepository.runTransaction(async (tx) => {
        const productLocked =
          await checkoutRepository.lockProduct(PRODUCT_ID, tx);

        assert.equal(productLocked, true);

        return checkoutRepository.lockProductBatches(
          PRODUCT_ID,
          asOfDate,
          tx
        );
      });

    assert.ok(Array.isArray(lockedBatchIds));
    assert.ok(lockedBatchIds.length > 0);

    // The fixture batch must be among the locked batches.
    for (const batchId of fixture.batchIds) {
      assert.ok(
        lockedBatchIds.includes(batchId),
        `Expected fixture batch to be locked: ${batchId}`
      );
    }

    // Lock query returns batch IDs in deterministic ID order.
    const sortedIds = [...lockedBatchIds].sort();

    assert.deepEqual(lockedBatchIds, sortedIds);

    // Every locked batch must have been eligible before locking.
    const eligibleIds = new Set(
      eligibleBatches.map((batch) => batch.id)
    );

    for (const batchId of lockedBatchIds) {
      assert.ok(
        eligibleIds.has(batchId),
        `Unexpected batch locked: ${batchId}`
      );
    }

    // Locking must not deduct stock.
    const afterBatches = await prisma.productBatch.findMany({
      where: {
        id: {
          in: lockedBatchIds,
        },
      },
      select: {
        id: true,
        remainingQuantity: true,
      },
    });

    assert.equal(afterBatches.length, lockedBatchIds.length);

    for (const batch of afterBatches) {
      assert.equal(
        batch.remainingQuantity.toString(),
        beforeQuantities.get(batch.id)
      );
    }

    console.log("Eligible batch locking verified.");
    console.log("Test fixture batch was successfully locked.");
    console.log("Deterministic batch lock ordering verified.");
    console.log("Batch quantities remained unchanged.");
  } finally {
    await cleanupTestReceipts(fixture?.receiptIds);
  }
});

// --------------------------------------------------
// SALES ORDER CHECKOUT QUERY
// --------------------------------------------------

test("loads a sales order with seller, cashier, product and unit details", async () => {
  let orderId;

  try {
    const [manager, product, productUnit] = await Promise.all([
      prisma.user.findUnique({
        where: {
          id: MANAGER_ID,
        },
        select: {
          id: true,
          isActive: true,
        },
      }),

      prisma.product.findUnique({
        where: {
          id: PRODUCT_ID,
        },
      }),

      prisma.productUnit.findUnique({
        where: {
          id: BASE_UNIT_ID,
        },
      }),
    ]);

    assert.ok(manager, "Manager fixture must exist.");
    assert.ok(product, "Product fixture must exist.");
    assert.ok(productUnit, "Product unit fixture must exist.");

    assert.equal(productUnit.productId, PRODUCT_ID);

    const order = await createTestOrder();
    orderId = order.id;

    await prisma.salesOrderItem.create({
      data: {
        orderId,

        productId: PRODUCT_ID,
        productUnitId: BASE_UNIT_ID,

        quantity: "2.000",

        productNameSnapshot: product.name,
        skuSnapshot: product.sku,
        unitNameSnapshot: productUnit.name,
        unitAbbreviationSnapshot: productUnit.abbreviation,
        unitConversionSnapshot:
          productUnit.conversionToBaseUnit.toString(),
      },
    });

    const checkoutOrder =
      await checkoutRepository.findSalesOrderForCheckout(
        orderId
      );

    assert.ok(checkoutOrder);

    assert.equal(checkoutOrder.id, orderId);
    assert.equal(checkoutOrder.status, "DRAFT");

    assert.equal(checkoutOrder.seller.id, MANAGER_ID);
    assert.equal(checkoutOrder.seller.isActive, manager.isActive);

    assert.equal(checkoutOrder.cashier, null);

    assert.equal(checkoutOrder.items.length, 1);

    const item = checkoutOrder.items[0];

    assert.equal(item.productId, PRODUCT_ID);
    assert.equal(item.productUnitId, BASE_UNIT_ID);
    assert.equal(Number(item.quantity), 2);

    assert.equal(item.product.id, PRODUCT_ID);
    assert.equal(item.product.isActive, product.isActive);

    assert.equal(item.productUnit.id, BASE_UNIT_ID);
    assert.equal(item.productUnit.productId, PRODUCT_ID);
    assert.equal(item.productUnit.isActive, productUnit.isActive);
    assert.equal(item.productUnit.isSellable, productUnit.isSellable);

    assert.equal(
      Number(item.productUnit.conversionToBaseUnit),
      Number(productUnit.conversionToBaseUnit)
    );

    console.log("Checkout sales order query verified.");
    console.log("Seller and cashier relations verified.");
    console.log("Product and unit relations verified.");
  } finally {
    await cleanupOrder(orderId);
  }
});

// --------------------------------------------------
// FEFO BATCH RETRIEVAL
// --------------------------------------------------

test("retrieves eligible batches in FEFO order with only the requested unit prices", async () => {
  let fixture;

  try {
    // Two independently posted receipts create two batches
    // with deliberately different expiry dates.
    fixture = await createTestInventory({
      expiryDays: [30, 60],
    });

    const asOfDate = getAddisAbabaDate();

    const batches =
      await checkoutRepository.findCheckoutBatchesForProduct(
        PRODUCT_ID,
        BASE_UNIT_ID,
        asOfDate
      );

    assert.ok(batches.length >= fixture.batchIds.length);

    // Every fixture batch must be returned.
    for (const batchId of fixture.batchIds) {
      assert.ok(
        batches.some((batch) => batch.id === batchId),
        `Expected fixture batch in result: ${batchId}`
      );
    }

    // Verify every returned batch is eligible.
    for (const batch of batches) {
      assert.equal(batch.productId, PRODUCT_ID);
      assert.equal(batch.status, "ACTIVE");

      assert.ok(Number(batch.remainingQuantity) > 0);

      if (batch.expiryDate) {
        assert.ok(
          batch.expiryDate.getTime() >= asOfDate.getTime(),
          `Expired batch was returned: ${batch.batchNumber}`
        );
      }

      // The repository must return only the requested unit price.
      assert.ok(Array.isArray(batch.unitPrices));

      for (const unitPrice of batch.unitPrices) {
        assert.equal(unitPrice.productUnitId, BASE_UNIT_ID);
        assert.ok(Number(unitPrice.sellingPrice) >= 0);
      }
    }

    // Verify FEFO order:
    // 1. Earliest expiry first.
    // 2. No expiry after dated batches.
    // 3. Earlier receivedAt first.
    // 4. ID ascending as final tie-breaker.
    const compareBatches = (a, b) => {
      if (a.expiryDate === null && b.expiryDate !== null) {
        return 1;
      }

      if (a.expiryDate !== null && b.expiryDate === null) {
        return -1;
      }

      if (a.expiryDate && b.expiryDate) {
        const expiryDifference =
          a.expiryDate.getTime() - b.expiryDate.getTime();

        if (expiryDifference !== 0) {
          return expiryDifference;
        }
      }

      const receivedDifference =
        a.receivedAt.getTime() - b.receivedAt.getTime();

      if (receivedDifference !== 0) {
        return receivedDifference;
      }

      return a.id.localeCompare(b.id);
    };

    const expectedOrder = [...batches].sort(compareBatches);

    assert.deepEqual(
      batches.map((batch) => batch.id),
      expectedOrder.map((batch) => batch.id)
    );

    // Specifically verify that our earlier-expiring fixture
    // is ordered before our later-expiring fixture.
    const fixtureBatchesInResult = batches.filter(
      (batch) => fixture.batchIds.includes(batch.id)
    );

    assert.equal(fixtureBatchesInResult.length, 2);

    assert.ok(
      fixtureBatchesInResult[0].expiryDate <=
        fixtureBatchesInResult[1].expiryDate,
      "The earlier-expiring fixture batch must come first."
    );

    console.log("Eligible batch filtering verified.");
    console.log("Requested unit-price filtering verified.");
    console.log("FEFO ordering verified.");
    console.log(
      "Test batches retrieved:",
      fixtureBatchesInResult.length
    );
    console.log(
      "Total eligible batches retrieved:",
      batches.length
    );
  } finally {
    await cleanupTestReceipts(fixture?.receiptIds);
  }
});

// --------------------------------------------------
// EMPTY RESULT HANDLING
// --------------------------------------------------

test("returns an empty array when a product has no eligible batches", async () => {
  const batches =
    await checkoutRepository.findCheckoutBatchesForProduct(
      NON_EXISTENT_ID,
      BASE_UNIT_ID,
      getAddisAbabaDate()
    );

  assert.ok(Array.isArray(batches));
  assert.equal(batches.length, 0);

  console.log("Empty eligible-batch result verified.");
});

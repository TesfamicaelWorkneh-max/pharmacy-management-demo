
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockReceiptService from "./stock-receipt.service.js";
import * as batchPriceService from "./batch-price.service.js";

// Existing local test records.
// NEVER run these tests against a production database.

const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const BASE_UNIT_ID =
  "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

const PURCHASE_UNIT_ID =
  "c69673cb-c389-41b2-802c-c5736f9c3e5b";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const generateReference = (prefix) => {
  return `${prefix}-${randomBytes(5)
    .toString("hex")
    .toUpperCase()}`;
};

const createTestSupplier = async () => {
  return prisma.supplier.create({
    data: {
      name: generateReference("BATCH-PRICE-TEST-SUPPLIER"),
      isActive: true,
    },
  });
};

// Get all active, sellable units for the test product.
const getSellableUnits = async () => {
  const units = await prisma.productUnit.findMany({
    where: {
      productId: PRODUCT_ID,
      isActive: true,
      isSellable: true,
    },
    select: {
      id: true,
      name: true,
      abbreviation: true,
      isBaseUnit: true,
    },
  });

  units.sort(
    (a, b) => Number(b.isBaseUnit) - Number(a.isBaseUnit)
  );

  return units;
};

// Remove all records created by a test receipt.
const cleanupReceipt = async (receiptId) => {
  if (!receiptId) return;

  const receipt = await prisma.stockReceipt.findUnique({
    where: {
      id: receiptId,
    },
    select: {
      supplierId: true,
    },
  });

  const receiptItems = await prisma.stockReceiptItem.findMany({
    where: {
      receiptId,
    },
    select: {
      id: true,
    },
  });

  const receiptItemIds = receiptItems.map((item) => item.id);

  if (receiptItemIds.length > 0) {
    const batches = await prisma.productBatch.findMany({
      where: {
        stockReceiptItemId: {
          in: receiptItemIds,
        },
      },
      select: {
        id: true,
      },
    });

    const batchIds = batches.map((batch) => batch.id);

    if (batchIds.length > 0) {
      // Audit records must be removed before their referenced batches.
      await prisma.batchUnitPriceChange.deleteMany({
        where: {
          productBatchId: {
            in: batchIds,
          },
        },
      });

      await prisma.stockMovement.deleteMany({
        where: {
          productBatchId: {
            in: batchIds,
          },
        },
      });

      await prisma.batchUnitPrice.deleteMany({
        where: {
          productBatchId: {
            in: batchIds,
          },
        },
      });

      await prisma.productBatch.deleteMany({
        where: {
          id: {
            in: batchIds,
          },
        },
      });
    }

    await prisma.stockReceiptItemUnitPrice.deleteMany({
      where: {
        receiptItemId: {
          in: receiptItemIds,
        },
      },
    });

    await prisma.stockReceiptItem.deleteMany({
      where: {
        id: {
          in: receiptItemIds,
        },
      },
    });
  }

  await prisma.stockReceipt.deleteMany({
    where: {
      id: receiptId,
    },
  });

  if (receipt?.supplierId) {
    await prisma.supplier.deleteMany({
      where: {
        id: receipt.supplierId,
        stockReceipts: {
          none: {},
        },
      },
    });
  }
};

// --------------------------------------------------
// CREATE TEST BATCH
// --------------------------------------------------

const createTestBatch = async ({ unitPrices } = {}) => {
  const supplier = await createTestSupplier();

  let receiptId;

  try {
    const sellableUnits = await getSellableUnits();

    if (!sellableUnits.some((unit) => unit.id === BASE_UNIT_ID)) {
      throw new Error(
        "The configured base unit is not active and sellable."
      );
    }

    const prices =
      unitPrices ??
      [
        {
          productUnitId: BASE_UNIT_ID,
          sellingPrice: "2.50",
        },
      ];

    // Step 1: Create a draft purchase request.
    const receipt = await stockReceiptService.createStockReceipt(
      {
        supplierId: supplier.id,
        items: [
          {
            productId: PRODUCT_ID,
            purchaseUnitId: PURCHASE_UNIT_ID,
            requestedQuantity: "2.000",
            notes: "Batch price service integration test",
          },
        ],
      },
      MANAGER_ID
    );

    receiptId = receipt.id;

    // Step 2: Record the actual delivery.
    await stockReceiptService.updateStockReceipt(receiptId, {
      supplierInvoiceNumber: generateReference("INV"),
      receivedAt: new Date(),
      items: [
  {
    productId: PRODUCT_ID,
    purchaseUnitId: PURCHASE_UNIT_ID,
    requestedQuantity: "2.000", // This was missing
    receivedQuantity: "2.000",
    batchNumber: generateReference("PRICE-TEST-BATCH"),
    purchasePricePerPurchaseUnit: "100.00",
   expiryDate: new Date("2028-12-31T00:00:00.000Z"),
    notes: "Batch price service integration test",
    unitPrices: prices,
  },
],
    });

    // Step 3: Fetch the updated receipt before posting.
    const updatedReceipt =
      await stockReceiptService.getStockReceiptById(receiptId);

    if (!updatedReceipt) {
      throw new Error("Updated test receipt could not be retrieved.");
    }

    // Step 4: Post the completed delivery.
    const postedReceipt =
      await stockReceiptService.postStockReceipt(
        receiptId,
        MANAGER_ID
      );

    const receiptItem = postedReceipt.items[0];

    const batch = await prisma.productBatch.findUnique({
      where: {
        stockReceiptItemId: receiptItem.id,
      },
    });

    if (!batch) {
      throw new Error("Test batch was not created.");
    }

    return {
      receiptId,
      batchId: batch.id,
      supplierId: supplier.id,
    };
  } catch (error) {
    if (receiptId) {
      await cleanupReceipt(receiptId);
    } else {
      await prisma.supplier.deleteMany({
        where: {
          id: supplier.id,
          stockReceipts: {
            none: {},
          },
        },
      });
    }

    throw error;
  }
};

// --------------------------------------------------
// READ CURRENT BATCH PRICE
// --------------------------------------------------

const getBatchUnitPrice = async (batchId, productUnitId) => {
  return prisma.batchUnitPrice.findUnique({
    where: {
      productBatchId_productUnitId: {
        productBatchId: batchId,
        productUnitId,
      },
    },
  });
};

// --------------------------------------------------
// UPDATE REQUEST HELPER
// --------------------------------------------------

const updatePrices = (batchId, unitPrices, managerId = MANAGER_ID) => {
  return batchPriceService.updateBatchPrices(
    batchId,
    {
      unitPrices,
    },
    {
      id: managerId,
      role: "MANAGER",
    }
  );
};

// --------------------------------------------------
// SINGLE PRICE UPDATE
// --------------------------------------------------

test(
  "updates one batch selling price and creates an audit record",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      const result = await updatePrices(created.batchId, [
        {
          productUnitId: BASE_UNIT_ID,
          sellingPrice: "3.50",
        },
      ]);

      assert.equal(result.updatedCount, 1);
      assert.equal(result.prices.length, 1);

      assert.equal(
        Number(result.prices[0].oldSellingPrice),
        2.5
      );

      assert.equal(
        Number(result.prices[0].newSellingPrice),
        3.5
      );

      const savedPrice = await getBatchUnitPrice(
        created.batchId,
        BASE_UNIT_ID
      );

      assert.equal(Number(savedPrice.sellingPrice), 3.5);

      const audit = await prisma.batchUnitPriceChange.findMany({
        where: {
          productBatchId: created.batchId,
        },
      });

      assert.equal(audit.length, 1);
      assert.equal(Number(audit[0].oldSellingPrice), 2.5);
      assert.equal(Number(audit[0].newSellingPrice), 3.5);
      assert.equal(audit[0].changedById, MANAGER_ID);
      assert.equal(audit[0].reason, null);

      const batch = await prisma.productBatch.findUnique({
        where: {
          id: created.batchId,
        },
      });

      assert.equal(Number(batch.sellingPrice), 3.5);

      console.log("Single batch price update successful.");
      console.log("Audit record created successfully.");
      console.log("Base-unit price synchronized.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// MULTIPLE PRICE UPDATE
// --------------------------------------------------

test(
  "updates multiple selling-unit prices in one transaction",
  async (t) => {
    let receiptId;

    try {
      const units = await getSellableUnits();

      if (units.length < 2) {
        t.skip("At least two active sellable units are required.");
        return;
      }

      const initialPrices = units.slice(0, 2).map(
        (unit, index) => ({
          productUnitId: unit.id,
          sellingPrice: index === 0 ? "2.50" : "25.00",
        })
      );

      const created = await createTestBatch({
        unitPrices: initialPrices,
      });

      receiptId = created.receiptId;

      const requestedPrices = units.slice(0, 2).map(
        (unit, index) => ({
          productUnitId: unit.id,
          sellingPrice: index === 0 ? "3.50" : "35.00",
        })
      );

      const result = await updatePrices(
        created.batchId,
        requestedPrices
      );

      assert.equal(result.updatedCount, 2);
      assert.equal(result.prices.length, 2);

      for (const requested of requestedPrices) {
        const savedPrice = await getBatchUnitPrice(
          created.batchId,
          requested.productUnitId
        );

        assert.equal(
          Number(savedPrice.sellingPrice),
          Number(requested.sellingPrice)
        );
      }

      const history = await prisma.batchUnitPriceChange.findMany({
        where: {
          productBatchId: created.batchId,
        },
      });

      assert.equal(history.length, 2);

      console.log("Multiple batch prices updated successfully.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// BASE UNIT PRICE SYNCHRONIZATION
// --------------------------------------------------

test(
  "synchronizes ProductBatch sellingPrice when the base-unit price changes",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      await updatePrices(created.batchId, [
        {
          productUnitId: BASE_UNIT_ID,
          sellingPrice: "4.75",
        },
      ]);

      const batch = await prisma.productBatch.findUnique({
        where: {
          id: created.batchId,
        },
      });

      const baseUnitPrice = await getBatchUnitPrice(
        created.batchId,
        BASE_UNIT_ID
      );

      assert.equal(Number(batch.sellingPrice), 4.75);
      assert.equal(Number(baseUnitPrice.sellingPrice), 4.75);

      console.log("Base-unit price synchronization verified.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// NON-ACTIVE BATCH
// --------------------------------------------------

test(
  "rejects selling-price updates for a non-active batch",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      await prisma.productBatch.update({
        where: {
          id: created.batchId,
        },
        data: {
          status: "QUARANTINED",
        },
      });

      await assert.rejects(
        updatePrices(created.batchId, [
          {
            productUnitId: BASE_UNIT_ID,
            sellingPrice: "3.50",
          },
        ]),
        /Only active batches/i
      );

      const savedPrice = await getBatchUnitPrice(
        created.batchId,
        BASE_UNIT_ID
      );

      assert.equal(Number(savedPrice.sellingPrice), 2.5);

      const historyCount =
        await prisma.batchUnitPriceChange.count({
          where: {
            productBatchId: created.batchId,
          },
        });

      assert.equal(historyCount, 0);

      console.log("Non-active batch update correctly rejected.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// INVALID PRODUCT UNIT
// --------------------------------------------------

test(
  "rejects a product unit that does not belong to the batch product",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      await assert.rejects(
        updatePrices(created.batchId, [
          {
            productUnitId: randomUUID(),
            sellingPrice: "3.50",
          },
        ]),
        /units do not belong to this product/i
      );

      const savedPrice = await getBatchUnitPrice(
        created.batchId,
        BASE_UNIT_ID
      );

      assert.equal(Number(savedPrice.sellingPrice), 2.5);

      console.log("Invalid product unit correctly rejected.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// MISSING EXISTING BATCH PRICE
// --------------------------------------------------

test(
  "rejects an update when the existing batch unit price is missing",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      await prisma.batchUnitPrice.delete({
        where: {
          productBatchId_productUnitId: {
            productBatchId: created.batchId,
            productUnitId: BASE_UNIT_ID,
          },
        },
      });

      await assert.rejects(
        updatePrices(created.batchId, [
          {
            productUnitId: BASE_UNIT_ID,
            sellingPrice: "3.50",
          },
        ]),
        /selling prices do not exist/i
      );

      const historyCount =
        await prisma.batchUnitPriceChange.count({
          where: {
            productBatchId: created.batchId,
          },
        });

      assert.equal(historyCount, 0);

      console.log("Missing existing batch price correctly rejected.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// UNCHANGED PRICE
// --------------------------------------------------

test(
  "does not create audit history when the requested price is unchanged",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      const result = await updatePrices(created.batchId, [
        {
          productUnitId: BASE_UNIT_ID,
          sellingPrice: "2.50",
        },
      ]);

      assert.equal(result.updatedCount, 0);
      assert.equal(result.prices.length, 0);

      const historyCount =
        await prisma.batchUnitPriceChange.count({
          where: {
            productBatchId: created.batchId,
          },
        });

      assert.equal(historyCount, 0);

      console.log("Unchanged price correctly skipped.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// AUDIT MANAGER AND REASON
// --------------------------------------------------

test(
  "records the correct manager and optional reason",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      const result = await batchPriceService.updateBatchPrices(
        created.batchId,
        {
          reason: "Supplier cost increased.",
          unitPrices: [
            {
              productUnitId: BASE_UNIT_ID,
              sellingPrice: "3.75",
            },
          ],
        },
        {
          id: MANAGER_ID,
          role: "MANAGER",
        }
      );

      assert.equal(result.updatedCount, 1);

      const audit = await prisma.batchUnitPriceChange.findFirst({
        where: {
          productBatchId: created.batchId,
        },
        include: {
          changedBy: true,
          productUnit: true,
        },
      });

      assert.ok(audit);
      assert.equal(audit.changedById, MANAGER_ID);

      const manager = await prisma.user.findUnique({
        where: {
          id: MANAGER_ID,
        },
        select: {
          username: true,
        },
      });

      assert.equal(audit.changedBy.username, manager.username);
      assert.equal(audit.reason, "Supplier cost increased.");
      assert.equal(audit.productUnitId, BASE_UNIT_ID);

      assert.ok(audit.createdAt instanceof Date);

      console.log("Manager and reason audit verified.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// TRANSACTION ROLLBACK
// --------------------------------------------------

test(
  "rolls back the price update when audit creation fails",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      // Valid UUID, but deliberately no corresponding User record.
      const nonexistentManagerId = randomUUID();

      await assert.rejects(
        updatePrices(
          created.batchId,
          [
            {
              productUnitId: BASE_UNIT_ID,
              sellingPrice: "9.99",
            },
          ],
          nonexistentManagerId
        )
      );

      const savedPrice = await getBatchUnitPrice(
        created.batchId,
        BASE_UNIT_ID
      );

      assert.equal(Number(savedPrice.sellingPrice), 2.5);

      const batch = await prisma.productBatch.findUnique({
        where: {
          id: created.batchId,
        },
      });

      assert.equal(Number(batch.sellingPrice), 2.5);

      const historyCount =
        await prisma.batchUnitPriceChange.count({
          where: {
            productBatchId: created.batchId,
          },
        });

      assert.equal(historyCount, 0);

      console.log("Audit failure correctly rolled back price update.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// HISTORY RETRIEVAL
// --------------------------------------------------

test(
  "returns batch price history with manager and unit information",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      await updatePrices(created.batchId, [
        {
          productUnitId: BASE_UNIT_ID,
          sellingPrice: "3.00",
        },
      ]);

      await updatePrices(created.batchId, [
        {
          productUnitId: BASE_UNIT_ID,
          sellingPrice: "3.50",
        },
      ]);

      const result =
        await batchPriceService.getBatchPriceHistory(
          created.batchId,
          {
            page: 1,
            limit: 20,
          }
        );

      assert.equal(result.history.length, 2);
      assert.equal(result.pagination.total, 2);
      assert.equal(result.pagination.page, 1);

      assert.equal(
        Number(result.history[0].newSellingPrice),
        3.5
      );

      assert.equal(
        Number(result.history[1].newSellingPrice),
        3
      );

      assert.equal(
        result.history[0].changedBy.id,
        MANAGER_ID
      );

      assert.equal(
        result.history[0].productUnitId,
        BASE_UNIT_ID
      );

      console.log("Batch price history retrieval verified.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// MANAGER AUTHORIZATION
// --------------------------------------------------

test(
  "rejects price updates from non-manager users",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      await assert.rejects(
        batchPriceService.updateBatchPrices(
          created.batchId,
          {
            unitPrices: [
              {
                productUnitId: BASE_UNIT_ID,
                sellingPrice: "3.50",
              },
            ],
          },
          {
            id: MANAGER_ID,
            role: "SELLER",
          }
        ),
        /Only an authenticated manager/i
      );

      const savedPrice = await getBatchUnitPrice(
        created.batchId,
        BASE_UNIT_ID
      );

      assert.equal(Number(savedPrice.sellingPrice), 2.5);

      console.log("Non-manager price update correctly rejected.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// CONCURRENT PRICE UPDATES
// --------------------------------------------------

test(
  "handles concurrent updates to the same batch without losing audit history",
  async () => {
    let receiptId;

    try {
      const created = await createTestBatch();

      receiptId = created.receiptId;

      const results = await Promise.allSettled([
        updatePrices(created.batchId, [
          {
            productUnitId: BASE_UNIT_ID,
            sellingPrice: "3.50",
          },
        ]),

        updatePrices(created.batchId, [
          {
            productUnitId: BASE_UNIT_ID,
            sellingPrice: "4.50",
          },
        ]),
      ]);

      console.log(
        "Concurrent results:",
        results.map((result) => {
          if (result.status === "rejected") {
            return {
              status: result.status,
              error: result.reason?.message,
              code: result.reason?.code,
            };
          }

          return {
            status: result.status,
            updatedCount: result.value.updatedCount,
            prices: result.value.prices.map((price) => ({
              oldPrice: price.oldSellingPrice,
              newPrice: price.newSellingPrice,
            })),
          };
        })
      );

      const successful = results.filter(
        (result) => result.status === "fulfilled"
      );

      const failed = results.filter(
        (result) => result.status === "rejected"
      );

      assert.equal(
        successful.length,
        2,
        `Expected both updates to succeed. Failed: ${failed
          .map((item) => item.reason?.message)
          .join("; ")}`
      );

      assert.equal(failed.length, 0);

      const finalPrice = await getBatchUnitPrice(
        created.batchId,
        BASE_UNIT_ID
      );

      const finalPriceNumber = Number(finalPrice.sellingPrice);

      assert.ok(
        [3.5, 4.5].includes(finalPriceNumber),
        `Unexpected final price: ${finalPriceNumber}`
      );

      const history = await prisma.batchUnitPriceChange.findMany({
        where: {
          productBatchId: created.batchId,
        },
        orderBy: [
          {
            createdAt: "asc",
          },
          {
            id: "asc",
          },
        ],
      });

      console.log(
        "Concurrent audit history:",
        history.map((item) => ({
          oldPrice: item.oldSellingPrice.toString(),
          newPrice: item.newSellingPrice.toString(),
          createdAt: item.createdAt,
        }))
      );

      assert.equal(
        history.length,
        2,
        `Expected two audit records, received ${history.length}.`
      );

      assert.equal(
        Number(history[1].oldSellingPrice),
        Number(history[0].newSellingPrice),
        "The audit price chain is inconsistent."
      );

      assert.equal(
        Number(history[1].newSellingPrice),
        finalPriceNumber,
        "The latest audit price does not match the final batch price."
      );

      console.log("Concurrent batch price updates verified.");
      console.log("Both updates completed without lost history.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

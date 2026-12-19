
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockReceiptService from "./stock-receipt.service.js";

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

const generateBatchNumber = () => {
  return `SERVICE-TEST-BATCH-${randomBytes(5)
    .toString("hex")
    .toUpperCase()}`;
};

const generateInvoiceNumber = () => {
  return `INV-${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
};

const createTestSupplier = async () => {
  return prisma.supplier.create({
    data: {
      name: `Service Integration Test Supplier ${randomBytes(5)
        .toString("hex")
        .toUpperCase()}`,
      isActive: true,
    },
  });
};

// Remove all records created by a test receipt.
// Child records must be deleted before their parents.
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

  // Test suppliers are unique to their receipt.
  // Never delete a supplier that still has receipts.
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
// CREATE PURCHASE REQUEST
// --------------------------------------------------

const createTestPurchaseRequest = async ({
  requestedQuantity = "2.000",
  items,
} = {}) => {
  const supplier = await createTestSupplier();

  const requestItems = items ?? [
    {
      productId: PRODUCT_ID,
      requestedQuantity,
      purchaseUnitId: PURCHASE_UNIT_ID,
      notes: "Stock receipt service integration test",
    },
  ];

  try {
    const receipt =
      await stockReceiptService.createStockReceipt(
        {
          supplierId: supplier.id,
          items: requestItems,
        },
        MANAGER_ID
      );

    return {
      receipt,
      supplier,
    };
  } catch (error) {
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
// RECORD ACTUAL DELIVERY
// --------------------------------------------------

const recordTestDelivery = async (
  receiptId,
  {
    receivedAt = new Date(),
    expiryDate = new Date("2028-12-31T00:00:00.000Z"),
    items,
    supplierInvoiceNumber = generateInvoiceNumber(),
  } = {}
) => {
  const receivingItems = items ?? [
    {
      productId: PRODUCT_ID,
      requestedQuantity: "2.000",
      purchaseUnitId: PURCHASE_UNIT_ID,
      receivedQuantity: "2.000",
      batchNumber: generateBatchNumber(),
      purchasePricePerPurchaseUnit: "100.00",
      expiryDate,
      notes: "Stock receipt service integration test",
      unitPrices: [
        {
          productUnitId: BASE_UNIT_ID,
          sellingPrice: "2.50",
        },
      ],
    },
  ];

  await stockReceiptService.updateStockReceipt(receiptId, {
    supplierInvoiceNumber,
    receivedAt,
    items: receivingItems,
  });

  // Fetch the complete receipt after updating,
  // matching the frontend's query-refetch behavior.
  return stockReceiptService.getStockReceiptById(receiptId);
};

// Create a standard fully received receipt.
// This helper always follows the new two-stage workflow.
const createTestReceipt = async ({
  receivedAt = new Date(),
  expiryDate = new Date("2028-12-31T00:00:00.000Z"),
  requestedQuantity = "2.000",
  receivedQuantity = "2.000",
} = {}) => {
  const { receipt, supplier } =
    await createTestPurchaseRequest({
      requestedQuantity,
    });

  try {
    const updatedReceipt = await recordTestDelivery(
      receipt.id,
      {
        receivedAt,
        expiryDate,
        items: [
          {
            productId: PRODUCT_ID,
            requestedQuantity,
            purchaseUnitId: PURCHASE_UNIT_ID,
            receivedQuantity,
            batchNumber: generateBatchNumber(),
            purchasePricePerPurchaseUnit: "100.00",
            expiryDate,
            notes: "Stock receipt service integration test",

            unitPrices: [
              {
                productUnitId: BASE_UNIT_ID,
                sellingPrice: "2.50",
              },
            ],
          },
        ],
      }
    );

    return updatedReceipt;
  } catch (error) {
    await cleanupReceipt(receipt.id);
    throw error;
  }
};

// --------------------------------------------------
// PURCHASE REQUEST CREATION
// --------------------------------------------------

test(
  "creates a purchase request without recording delivery or creating inventory",
  async () => {
    let receiptId;

    const initialBatchCount = await prisma.productBatch.count({
      where: {
        productId: PRODUCT_ID,
      },
    });

    try {
      const { receipt } = await createTestPurchaseRequest({
        requestedQuantity: "5.000",
      });

      receiptId = receipt.id;

      assert.ok(receiptId);
      assert.equal(receipt.status, "DRAFT");
      assert.equal(receipt.items.length, 1);

      const item = receipt.items[0];

      assert.equal(Number(item.requestedQuantity), 5);
      assert.equal(item.receivedQuantity, null);
      assert.equal(item.batchNumber, null);
      assert.equal(item.purchasePricePerPurchaseUnit, null);
      assert.equal(item.expiryDate, null);
      assert.equal(item.purchaseUnitId, PURCHASE_UNIT_ID);

      assert.equal(receipt.supplierInvoiceNumber, null);

      const batchCount = await prisma.productBatch.count({
        where: {
          productId: PRODUCT_ID,
        },
      });

      assert.equal(batchCount, initialBatchCount);

      console.log(
        "Purchase request created without actual delivery information."
      );

      console.log(
        "No inventory batches were created."
      );
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// SUCCESSFUL STOCK RECEIPT POSTING
// --------------------------------------------------

test(
  "records actual delivery and posts the correct inventory batch",
  async () => {
    let receiptId;

    const initialBatchCount = await prisma.productBatch.count({
      where: {
        productId: PRODUCT_ID,
      },
    });

    try {
      const { receipt } = await createTestPurchaseRequest();

      receiptId = receipt.id;

      assert.equal(receipt.status, "DRAFT");
      assert.equal(receipt.items.length, 1);

      const requestedItem = receipt.items[0];

      assert.equal(Number(requestedItem.requestedQuantity), 2);
      assert.equal(requestedItem.receivedQuantity, null);

      // A purchase request must not create inventory.
      const batchCountAfterRequest =
        await prisma.productBatch.count({
          where: {
            productId: PRODUCT_ID,
          },
        });

      assert.equal(
        batchCountAfterRequest,
        initialBatchCount
      );

      // Record actual delivery and supplier invoice details.
      const updatedReceipt = await recordTestDelivery(
        receiptId
      );

      assert.equal(updatedReceipt.status, "DRAFT");
      assert.equal(updatedReceipt.items.length, 1);

      const receivingItem = updatedReceipt.items[0];

      assert.equal(Number(receivingItem.requestedQuantity), 2);
      assert.equal(Number(receivingItem.receivedQuantity), 2);

      assert.ok(receivingItem.batchNumber);

      assert.equal(
        Number(receivingItem.purchasePricePerPurchaseUnit),
        100
      );

      assert.equal(
        updatedReceipt.supplierInvoiceNumber !== null,
        true
      );

      // Inventory is still unchanged before posting.
      const batchCountBeforePosting =
        await prisma.productBatch.count({
          where: {
            productId: PRODUCT_ID,
          },
        });

      assert.equal(
        batchCountBeforePosting,
        initialBatchCount
      );

      const postedReceipt =
        await stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        );

      assert.equal(postedReceipt.status, "POSTED");
      assert.equal(postedReceipt.postedById, MANAGER_ID);
      assert.ok(postedReceipt.postedAt instanceof Date);

      assert.equal(postedReceipt.items.length, 1);

      const postedItem = postedReceipt.items[0];

      assert.ok(postedItem.productBatch);

      const batch = await prisma.productBatch.findUnique({
        where: {
          stockReceiptItemId: postedItem.id,
        },
        include: {
          unitPrices: true,
        },
      });

      assert.ok(batch);

      // 2 purchase units × 10 base units = 20 base units.
      assert.equal(Number(batch.quantityReceived), 20);
      assert.equal(Number(batch.remainingQuantity), 20);

      // 100 ETB per purchase unit ÷ 10 = 10 ETB per base unit.
      assert.equal(Number(batch.purchasePrice), 10);
      assert.equal(Number(batch.sellingPrice), 2.5);

      assert.equal(batch.productId, PRODUCT_ID);

      assert.equal(
        batch.stockReceiptItemId,
        postedItem.id
      );

      assert.match(
        batch.batchNumber,
        /^SERVICE-TEST-BATCH-[A-F0-9]{10}$/
      );

      assert.equal(batch.status, "ACTIVE");

      assert.equal(batch.unitPrices.length, 1);

      assert.equal(
        batch.unitPrices[0].productUnitId,
        BASE_UNIT_ID
      );

      assert.equal(
        Number(batch.unitPrices[0].sellingPrice),
        2.5
      );

      // Verify the stock movement was created.
      const movements = await prisma.stockMovement.findMany({
        where: {
          productBatchId: batch.id,
        },
      });

      assert.equal(movements.length, 1);

      const movement = movements[0];

      assert.equal(movement.productId, PRODUCT_ID);
      assert.equal(movement.productBatchId, batch.id);
      assert.equal(movement.movementType, "STOCK_RECEIVED");

      assert.equal(Number(movement.quantityDelta), 20);
      assert.equal(Number(movement.quantityBefore), 0);
      assert.equal(Number(movement.quantityAfter), 20);

      assert.equal(Number(movement.unitCostSnapshot), 10);

      assert.equal(
        movement.referenceType,
        "STOCK_RECEIPT_ITEM"
      );

      assert.equal(
        movement.referenceId,
        postedItem.id
      );

      assert.equal(movement.createdById, MANAGER_ID);

      const finalBatchCount = await prisma.productBatch.count({
        where: {
          productId: PRODUCT_ID,
        },
      });

      assert.equal(
        finalBatchCount,
        initialBatchCount + 1
      );

      // Duplicate posting must be rejected.
      await assert.rejects(
        stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        ),
        /already been posted/i
      );

      const batchCountAfterDuplicate =
        await prisma.productBatch.count({
          where: {
            productId: PRODUCT_ID,
          },
        });

      assert.equal(
        batchCountAfterDuplicate,
        initialBatchCount + 1
      );

      const movementCountAfterDuplicate =
        await prisma.stockMovement.count({
          where: {
            productBatchId: batch.id,
          },
        });

      assert.equal(movementCountAfterDuplicate, 1);

      console.log(
        "Stock receipt successfully posted:",
        postedReceipt.receiptNumber
      );

      console.log("Expected base quantity: 20 units.");
      console.log("Expected purchase price: 10.00 ETB/base unit.");
      console.log("Expected selling price: 2.50 ETB/base unit.");
      console.log("Stock movement successfully created.");
      console.log("Duplicate posting correctly rejected.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// REQUESTED QUANTITY VS ACTUAL RECEIVED QUANTITY
// --------------------------------------------------

test(
  "preserves requested quantity and records supplier delivery shortage",
  async () => {
    let receiptId;

    try {
      const { receipt } = await createTestPurchaseRequest({
        requestedQuantity: "100.000",
      });

      receiptId = receipt.id;

      assert.equal(
        Number(receipt.items[0].requestedQuantity),
        100
      );

      assert.equal(
        receipt.items[0].receivedQuantity,
        null
      );

      const updatedReceipt = await recordTestDelivery(
        receiptId,
        {
          items: [
            {
              productId: PRODUCT_ID,
              requestedQuantity: "100.000",
              purchaseUnitId: PURCHASE_UNIT_ID,
              receivedQuantity: "95.000",
              batchNumber: generateBatchNumber(),
              purchasePricePerPurchaseUnit: "100.00",
              expiryDate: new Date("2028-12-31T00:00:00.000Z"),
              notes: "Supplier delivered fewer units than requested.",

              unitPrices: [
                {
                  productUnitId: BASE_UNIT_ID,
                  sellingPrice: "2.50",
                },
              ],
            },
          ],
        }
      );

      assert.equal(updatedReceipt.items.length, 1);

      const item = updatedReceipt.items[0];

      assert.equal(Number(item.requestedQuantity), 100);
      assert.equal(Number(item.receivedQuantity), 95);

      const shortage =
        Number(item.requestedQuantity) -
        Number(item.receivedQuantity);

      assert.equal(shortage, 5);

      // Purchase total uses actual quantity:
      // 95 × 100 ETB = 9,500 ETB.
      assert.equal(
        Number(updatedReceipt.productPurchaseTotal),
        9500
      );

      console.log("Requested quantity: 100.");
      console.log("Actual received quantity: 95.");
      console.log("Supplier shortage: 5.");
      console.log("Product purchase total: 9,500 ETB.");
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// TRANSACTION ROLLBACK
// --------------------------------------------------

test(
  "does not create inventory when posting fails because a batch is expired",
  async () => {
    let receiptId;

    const receivedAt = new Date(
      "2025-01-01T00:00:00.000Z"
    );

    const expiryDate = new Date(
      "2025-12-31T00:00:00.000Z"
    );

    const initialBatchCount = await prisma.productBatch.count({
      where: {
        productId: PRODUCT_ID,
      },
    });

    try {
      const { receipt } = await createTestPurchaseRequest();

      receiptId = receipt.id;

      // The expiry date is after the historical receiving date,
      // so recording the delivery should succeed.
      await recordTestDelivery(receiptId, {
        receivedAt,
        expiryDate,
      });

      await assert.rejects(
        stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        ),
        /expired/i
      );

      const unchangedReceipt =
        await stockReceiptService.getStockReceiptById(
          receiptId
        );

      assert.equal(unchangedReceipt.status, "DRAFT");
      assert.equal(unchangedReceipt.postedAt, null);
      assert.equal(unchangedReceipt.postedById, null);

      assert.equal(
        unchangedReceipt.items[0].productBatch,
        null
      );

      const finalBatchCount = await prisma.productBatch.count({
        where: {
          productId: PRODUCT_ID,
        },
      });

      assert.equal(
        finalBatchCount,
        initialBatchCount
      );

      // A failed posting must not leave ledger entries.
      const movementCount = await prisma.stockMovement.count({
        where: {
          referenceType: "STOCK_RECEIPT_ITEM",
          referenceId: {
            in: unchangedReceipt.items.map((item) => item.id),
          },
        },
      });

      assert.equal(movementCount, 0);

      console.log(
        "Expired batch posting correctly rejected."
      );

      console.log(
        "Receipt remained DRAFT and inventory was unchanged."
      );
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

// --------------------------------------------------
// POSTED RECEIPT IMMUTABILITY
// --------------------------------------------------

test("prevents modification of a posted stock receipt", async () => {
  const receipt = await createTestReceipt();

  try {
    const postedReceipt =
      await stockReceiptService.postStockReceipt(
        receipt.id,
        MANAGER_ID
      );

    assert.equal(postedReceipt.status, "POSTED");

    await assert.rejects(
      stockReceiptService.updateStockReceipt(
        receipt.id,
        {
          supplierName: "Modified Supplier",
        }
      ),
      /Posted stock receipts cannot be modified/i
    );

    const savedReceipt = await prisma.stockReceipt.findUnique({
      where: {
        id: receipt.id,
      },
    });

    assert.equal(savedReceipt.status, "POSTED");

    assert.equal(
      savedReceipt.supplierName,
      receipt.supplierName
    );

    console.log(
      "Posted receipt modification correctly rejected."
    );

    console.log(
      "Original supplier information remains unchanged."
    );
  } finally {
    await cleanupReceipt(receipt.id);
  }
});

// --------------------------------------------------
// CONCURRENT POSTING
// --------------------------------------------------

test(
  "prevents duplicate inventory when the same receipt is posted concurrently",
  async () => {
    const receipt = await createTestReceipt();

    try {
      const receiptItems = await prisma.stockReceiptItem.findMany({
        where: {
          receiptId: receipt.id,
        },
        select: {
          id: true,
        },
      });

      assert.ok(receiptItems.length > 0);

      const results = await Promise.allSettled([
        stockReceiptService.postStockReceipt(
          receipt.id,
          MANAGER_ID
        ),
        stockReceiptService.postStockReceipt(
          receipt.id,
          MANAGER_ID
        ),
      ]);

      const successfulRequests = results.filter(
        (result) => result.status === "fulfilled"
      );

      const failedRequests = results.filter(
        (result) => result.status === "rejected"
      );

      assert.equal(successfulRequests.length, 1);
      assert.equal(failedRequests.length, 1);

      assert.match(
        failedRequests[0].reason.message,
        /already been posted/i
      );

      const batches = await prisma.productBatch.findMany({
        where: {
          stockReceiptItemId: {
            in: receiptItems.map((item) => item.id),
          },
        },
      });

      assert.equal(batches.length, 1);

      const savedReceipt = await prisma.stockReceipt.findUnique({
        where: {
          id: receipt.id,
        },
      });

      assert.equal(savedReceipt.status, "POSTED");

      const movements = await prisma.stockMovement.findMany({
        where: {
          productBatchId: batches[0].id,
        },
      });

      assert.equal(movements.length, 1);

      assert.equal(
        movements[0].movementType,
        "STOCK_RECEIVED"
      );

      console.log(
        "Concurrent posting correctly allowed only one request."
      );

      console.log(
        "Exactly one inventory batch was created."
      );

      console.log(
        "Exactly one stock movement was created."
      );
    } finally {
      await cleanupReceipt(receipt.id);
    }
  }
);

// --------------------------------------------------
// MULTI-ITEM TRANSACTION ROLLBACK
// --------------------------------------------------

test(
  "rolls back all inventory batches when one item in a multi-item receipt fails",
  async () => {
    let receiptId;

    const receivedAt = new Date(
      "2025-01-01T00:00:00.000Z"
    );

    const validExpiryDate = new Date(
      "2028-12-31T00:00:00.000Z"
    );

    const expiredExpiryDate = new Date(
      "2025-12-31T00:00:00.000Z"
    );

    try {
      const { receipt } = await createTestPurchaseRequest({
        items: [
          {
            productId: PRODUCT_ID,
            requestedQuantity: "2.000",
            purchaseUnitId: PURCHASE_UNIT_ID,
            notes: "First item should be rolled back",
          },
          {
            productId: PRODUCT_ID,
            requestedQuantity: "3.000",
            purchaseUnitId: PURCHASE_UNIT_ID,
            notes: "Second item should cause posting failure",
          },
        ],
      });

      receiptId = receipt.id;

      assert.equal(receipt.status, "DRAFT");
      assert.equal(receipt.items.length, 2);

      // Record both deliveries.
      const updatedReceipt = await recordTestDelivery(
        receiptId,
        {
          receivedAt,
          items: [
            {
              productId: PRODUCT_ID,
              requestedQuantity: "2.000",
              purchaseUnitId: PURCHASE_UNIT_ID,
              receivedQuantity: "2.000",
              batchNumber: `ROLLBACK-VALID-${randomBytes(4)
                .toString("hex")
                .toUpperCase()}`,
              purchasePricePerPurchaseUnit: "100.00",
              expiryDate: validExpiryDate,
              notes: "First item should be rolled back",

              unitPrices: [
                {
                  productUnitId: BASE_UNIT_ID,
                  sellingPrice: "2.50",
                },
              ],
            },
            {
              productId: PRODUCT_ID,
              requestedQuantity: "3.000",
              purchaseUnitId: PURCHASE_UNIT_ID,
              receivedQuantity: "3.000",
              batchNumber: `ROLLBACK-EXPIRED-${randomBytes(4)
                .toString("hex")
                .toUpperCase()}`,
              purchasePricePerPurchaseUnit: "150.00",
              expiryDate: expiredExpiryDate,
              notes: "Second item should cause posting failure",

              unitPrices: [
                {
                  productUnitId: BASE_UNIT_ID,
                  sellingPrice: "3.00",
                },
              ],
            },
          ],
        }
      );

      assert.equal(updatedReceipt.items.length, 2);

      const receiptItemIds = updatedReceipt.items.map(
        (item) => item.id
      );

      // Verify the updated item IDs are used for posting checks.
      assert.equal(receiptItemIds.length, 2);

      const batchesBeforePosting =
        await prisma.productBatch.findMany({
          where: {
            stockReceiptItemId: {
              in: receiptItemIds,
            },
          },
        });

      assert.equal(batchesBeforePosting.length, 0);

      await assert.rejects(
        stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        ),
        /expired/i
      );

      const savedReceipt =
        await stockReceiptService.getStockReceiptById(
          receiptId
        );

      assert.equal(savedReceipt.status, "DRAFT");
      assert.equal(savedReceipt.postedAt, null);
      assert.equal(savedReceipt.postedById, null);

      const batchesAfterPosting =
        await prisma.productBatch.findMany({
          where: {
            stockReceiptItemId: {
              in: receiptItemIds,
            },
          },
        });

      assert.equal(batchesAfterPosting.length, 0);

      // No movement from the rolled-back transaction may survive.
      const movementsAfterPosting =
        await prisma.stockMovement.findMany({
          where: {
            referenceType: "STOCK_RECEIPT_ITEM",
            referenceId: {
              in: receiptItemIds,
            },
          },
        });

      assert.equal(movementsAfterPosting.length, 0);

      assert.equal(savedReceipt.items.length, 2);

      assert.equal(
        savedReceipt.items[0].batchNumber,
        updatedReceipt.items[0].batchNumber
      );

      assert.equal(
        savedReceipt.items[1].batchNumber,
        updatedReceipt.items[1].batchNumber
      );

      console.log(
        "Second item correctly caused posting failure."
      );

      console.log(
        "First item's inventory batch was rolled back."
      );

      console.log(
        "No inventory batches survived the failed transaction."
      );

      console.log(
        "No stock movements survived the failed transaction."
      );

      console.log(
        "Receipt remained DRAFT with both receiving records intact."
      );
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);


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

const generateReceiptNumber = () => {
  return `SR-SERVICE-TEST-${randomBytes(5)
    .toString("hex")
    .toUpperCase()}`;
};

// Remove all records created by a test receipt.
// Child records must be deleted before their parents
// because the database uses onDelete: Restrict.
const cleanupReceipt = async (receiptId) => {
  if (!receiptId) return;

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
};

// Create a standard receipt using the actual service.
// This exercises product/unit validation and conversion snapshots.
const createTestReceipt = async ({
  receiptNumber = generateReceiptNumber(),
  receivedAt = new Date(),
  expiryDate = null,
} = {}) => {
  return stockReceiptService.createStockReceipt(
    {
      supplierName: "Service Integration Test Supplier",
      supplierInvoiceNumber: `INV-${randomBytes(4)
        .toString("hex")
        .toUpperCase()}`,
      receivedAt,

      items: [
        {
          productId: PRODUCT_ID,
          batchNumber: "SERVICE-TEST-BATCH",
          purchaseUnitId: PURCHASE_UNIT_ID,
          receivedQuantity: "2.000",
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
    },
    MANAGER_ID
  );
};

// --------------------------------------------------
// SUCCESSFUL STOCK RECEIPT POSTING
// --------------------------------------------------

test(
  "posts a draft receipt and creates the correct inventory batch",
  async () => {
    let receiptId;

    const initialBatchCount = await prisma.productBatch.count({
      where: {
        productId: PRODUCT_ID,
      },
    });

    try {
      // 1. Create a draft through the service.
      const createdReceipt = await createTestReceipt();

      receiptId = createdReceipt.id;

      assert.ok(receiptId);
      assert.equal(createdReceipt.status, "DRAFT");
      assert.equal(createdReceipt.items.length, 1);

      const receiptItem = createdReceipt.items[0];

      // Verify the conversion snapshot.
      assert.equal(
        Number(receiptItem.purchaseUnitConversion),
        100
      );

      // 2. Confirm draft creation did not increase inventory.
      const batchCountAfterDraft =
        await prisma.productBatch.count({
          where: {
            productId: PRODUCT_ID,
          },
        });

      assert.equal(
        batchCountAfterDraft,
        initialBatchCount
      );

      // 3. Post the receipt through the actual service.
      const postedReceipt =
        await stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        );

      // 4. Verify receipt status and posting information.
      assert.equal(postedReceipt.status, "POSTED");
      assert.equal(postedReceipt.postedById, MANAGER_ID);
      assert.ok(postedReceipt.postedAt instanceof Date);

      assert.equal(postedReceipt.items.length, 1);

      const postedItem = postedReceipt.items[0];

      assert.ok(postedItem.productBatch);

      // 5. Find the actual inventory batch.
      const batch = await prisma.productBatch.findUnique({
        where: {
          stockReceiptItemId: postedItem.id,
        },
        include: {
          unitPrices: true,
        },
      });

      assert.ok(batch);

      // 2 boxes × 100 tablets = 200 tablets.
      assert.equal(Number(batch.quantityReceived), 200);
      assert.equal(Number(batch.remainingQuantity), 200);

      // 100 ETB per box ÷ 100 tablets = 1 ETB per tablet.
      assert.equal(Number(batch.purchasePrice), 1);

      // Base-unit selling price.
      assert.equal(Number(batch.sellingPrice), 2.5);

      // Other batch information.
      assert.equal(batch.productId, PRODUCT_ID);
      assert.equal(
        batch.stockReceiptItemId,
        postedItem.id
      );
      assert.equal(batch.batchNumber, "SERVICE-TEST-BATCH");
      assert.equal(batch.status, "ACTIVE");

      // 6. Verify the batch selling-price relationship.
      assert.equal(batch.unitPrices.length, 1);

      assert.equal(
        batch.unitPrices[0].productUnitId,
        BASE_UNIT_ID
      );

      assert.equal(
        Number(batch.unitPrices[0].sellingPrice),
        2.5
      );

      // 7. Confirm inventory now contains one additional batch.
      const finalBatchCount = await prisma.productBatch.count({
        where: {
          productId: PRODUCT_ID,
        },
      });

      assert.equal(
        finalBatchCount,
        initialBatchCount + 1
      );

      // 8. Attempt to post the same receipt again.
      // The service must reject duplicate posting.
      await assert.rejects(
        stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        ),
        /already been posted/i
      );

      // Verify duplicate posting did not create another batch.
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

      console.log(
        "Stock receipt successfully posted:",
        postedReceipt.receiptNumber
      );

      console.log("Expected base quantity: 200 tablets.");
      console.log("Expected purchase price: 1.000000 ETB/tablet.");
      console.log("Expected selling price: 2.50 ETB/tablet.");
      console.log("Duplicate posting correctly rejected.");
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

    // This receipt was received in 2025.
    // Its batch expired in 2025, but the receipt itself
    // is being posted in 2026.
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
      // 1. Create a draft that was valid on its receiving date.
      const createdReceipt = await createTestReceipt({
        receivedAt,
        expiryDate,
      });

      receiptId = createdReceipt.id;

      assert.equal(createdReceipt.status, "DRAFT");
      assert.equal(createdReceipt.items.length, 1);

      // 2. Attempt posting.
      // Posting must fail because the expiry date is now past.
      await assert.rejects(
        stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        ),
        /expired/i
      );

      // 3. Verify the transaction rolled back.
      const unchangedReceipt =
        await stockReceiptService.getStockReceiptById(
          receiptId
        );

      assert.equal(unchangedReceipt.status, "DRAFT");
      assert.equal(unchangedReceipt.postedAt, null);
      assert.equal(unchangedReceipt.postedById, null);

      // No ProductBatch should have been created.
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
test("prevents modification of a posted stock receipt", async () => {
  const receipt = await createTestReceipt();

  try {
    // First, post the receipt successfully.
    const postedReceipt =
      await stockReceiptService.postStockReceipt(
        receipt.id,
        MANAGER_ID
      );

    assert.equal(postedReceipt.status, "POSTED");

    // Attempt to modify the posted receipt.
    await assert.rejects(
      stockReceiptService.updateStockReceipt(
        receipt.id,
        {
          supplierName: "Modified Supplier",
        }
      ),
      /Posted stock receipts cannot be modified/i
    );

    // Confirm the original database record was not changed.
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


test("prevents duplicate inventory when the same receipt is posted concurrently", async () => {
  const receipt = await createTestReceipt();

  try {
    // Get the receipt items so we can verify the exact inventory batches.
    const receiptItems = await prisma.stockReceiptItem.findMany({
      where: {
        receiptId: receipt.id,
      },
      select: {
        id: true,
      },
    });

    assert.ok(receiptItems.length > 0);

    // Simulate two requests arriving at almost the same time.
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

    // Exactly one request must succeed.
    assert.equal(successfulRequests.length, 1);
    assert.equal(failedRequests.length, 1);

    // The failed request must be rejected because the receipt
    // has already been posted.
    assert.match(
      failedRequests[0].reason.message,
      /already been posted/i
    );

    // Check the actual inventory records.
    const batches = await prisma.productBatch.findMany({
      where: {
        stockReceiptItemId: {
          in: receiptItems.map((item) => item.id),
        },
      },
    });

    // Exactly one batch must exist for this receipt item.
    assert.equal(batches.length, 1);

    // Confirm the receipt was posted.
    const savedReceipt = await prisma.stockReceipt.findUnique({
      where: {
        id: receipt.id,
      },
    });

    assert.equal(savedReceipt.status, "POSTED");

    console.log(
      "Concurrent posting correctly allowed only one request."
    );
    console.log(
      "Exactly one inventory batch was created."
    );
  } finally {
    await cleanupReceipt(receipt.id);
  }
});

test(
  "rolls back all inventory batches when one item in a multi-item receipt fails",
  async () => {
    let receiptId;

    const receivedAt = new Date("2025-01-01T00:00:00.000Z");

    // Item 1 is still valid today.
    const validExpiryDate = new Date(
      "2027-12-31T00:00:00.000Z"
    );

    // Item 2 was valid when received but is expired today.
    const expiredExpiryDate = new Date(
      "2025-12-31T00:00:00.000Z"
    );

    try {
      // Create one receipt containing two separate inventory lots.
      const createdReceipt =
        await stockReceiptService.createStockReceipt(
          {
            supplierName: "Multi-item Rollback Test Supplier",
            supplierInvoiceNumber: `INV-${randomBytes(4)
              .toString("hex")
              .toUpperCase()}`,
            receivedAt,

            items: [
              {
                productId: PRODUCT_ID,
                batchNumber: "ROLLBACK-VALID-BATCH",
                purchaseUnitId: PURCHASE_UNIT_ID,
                receivedQuantity: "2.000",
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
                batchNumber: "ROLLBACK-EXPIRED-BATCH",
                purchaseUnitId: PURCHASE_UNIT_ID,
                receivedQuantity: "3.000",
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
          },
          MANAGER_ID
        );

      receiptId = createdReceipt.id;

      assert.equal(createdReceipt.status, "DRAFT");
      assert.equal(createdReceipt.items.length, 2);

      const receiptItemIds = createdReceipt.items.map(
        (item) => item.id
      );

      // Confirm neither item has created inventory yet.
      const batchesBeforePosting =
        await prisma.productBatch.findMany({
          where: {
            stockReceiptItemId: {
              in: receiptItemIds,
            },
          },
        });

      assert.equal(batchesBeforePosting.length, 0);

      // Attempt posting. The first batch can be created inside
      // the transaction, but the second item must cause failure.
      await assert.rejects(
        stockReceiptService.postStockReceipt(
          receiptId,
          MANAGER_ID
        ),
        /expired/i
      );

      // Read the receipt again from the database.
      const savedReceipt =
        await stockReceiptService.getStockReceiptById(
          receiptId
        );

      // The complete receipt must remain unposted.
      assert.equal(savedReceipt.status, "DRAFT");
      assert.equal(savedReceipt.postedAt, null);
      assert.equal(savedReceipt.postedById, null);

      // Neither inventory batch may survive the rollback.
      const batchesAfterPosting =
        await prisma.productBatch.findMany({
          where: {
            stockReceiptItemId: {
              in: receiptItemIds,
            },
          },
        });

      assert.equal(batchesAfterPosting.length, 0);

      // Verify both original receipt items remain intact.
      assert.equal(savedReceipt.items.length, 2);

      assert.equal(
        savedReceipt.items[0].batchNumber,
        "ROLLBACK-VALID-BATCH"
      );

      assert.equal(
        savedReceipt.items[1].batchNumber,
        "ROLLBACK-EXPIRED-BATCH"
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
        "Receipt remained DRAFT with both original items intact."
      );
    } finally {
      await cleanupReceipt(receiptId);
    }
  }
);

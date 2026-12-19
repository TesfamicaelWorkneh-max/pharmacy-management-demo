
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockReceiptRepository from "./stock-receipt.repository.js";

// Existing local test records.
// Do not use these fixtures against production databases.
const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const BASE_UNIT_ID =
  "6bf5326f-dd60-423b-97f5-9acd8962d9d2";

const PURCHASE_UNIT_ID =
  "c69673cb-c389-41b2-802c-c5736f9c3e5b";

const EXPIRY_DATE = new Date("2028-12-31T00:00:00.000Z");

// --------------------------------------------------
// TEST TRANSACTION RETRY
// --------------------------------------------------

const isSerializationConflict = (error) => {
  return (
    error.code === "P2034" ||
    error.code === "40001" ||
    error.meta?.code === "40001" ||
    error.meta?.driverAdapterError?.name ===
      "TransactionWriteConflict" ||
    /could not serialize access due to concurrent update/i.test(
      error.message || ""
    )
  );
};

const runTestTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await stockReceiptRepository.runTransaction(callback);
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === maxAttempts) {
        throw error;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, 50 * attempt)
      );
    }
  }
};

// --------------------------------------------------
// CREATE DRAFT RECEIPT
// --------------------------------------------------

test("creates a draft receipt without creating inventory batches", async () => {
  let receiptId;

  const receiptNumber =
    `SR-TEST-${randomBytes(5).toString("hex").toUpperCase()}`;

  const initialBatchCount = await prisma.productBatch.count({
    where: {
      productId: PRODUCT_ID,
    },
  });

  try {
    const createdReceipt =
      await stockReceiptRepository.runTransaction(async (tx) => {
        return stockReceiptRepository.createStockReceipt(
          {
            receiptNumber,
            supplierName: "Integration Test Supplier",
            supplierInvoiceNumber: null,
            receivedAt: new Date(),
            createdById: MANAGER_ID,

            items: [
              {
                productId: PRODUCT_ID,
                requestedQuantity: "2.000",
                batchNumber: "INTEGRATION-TEST-BATCH",
                purchaseUnitId: PURCHASE_UNIT_ID,
                receivedQuantity: "2.000",
                purchaseUnitConversion: "100.000000",
                purchasePricePerPurchaseUnit: "100.00",
                expiryDate: EXPIRY_DATE,
                notes: "Repository integration test",

                unitPrices: [
                  {
                    productUnitId: BASE_UNIT_ID,
                    sellingPrice: "2.50",
                  },
                ],
              },
            ],
          },
          tx
        );
      });

    receiptId = createdReceipt.id;

    assert.ok(receiptId);
    assert.equal(createdReceipt.receiptNumber, receiptNumber);
    assert.equal(createdReceipt.status, "DRAFT");

    const fullReceipt =
      await stockReceiptRepository.findStockReceiptById(receiptId);

    assert.ok(fullReceipt);
    assert.equal(fullReceipt.items.length, 1);

    const item = fullReceipt.items[0];

    assert.equal(item.productId, PRODUCT_ID);
    assert.equal(item.purchaseUnitId, PURCHASE_UNIT_ID);
    assert.equal(Number(item.requestedQuantity), 2);
    assert.equal(Number(item.receivedQuantity), 2);
    assert.equal(Number(item.purchaseUnitConversion), 100);

    assert.equal(item.unitPrices.length, 1);
    assert.equal(item.unitPrices[0].productUnitId, BASE_UNIT_ID);
    assert.equal(Number(item.unitPrices[0].sellingPrice), 2.5);

    assert.equal(item.productBatch, null);

    const finalBatchCount = await prisma.productBatch.count({
      where: {
        productId: PRODUCT_ID,
      },
    });

    assert.equal(finalBatchCount, initialBatchCount);

    console.log("Draft receipt created and verified:", receiptNumber);
    console.log("Expected inventory quantity remains unchanged.");
  } finally {
    if (receiptId) {
      await prisma.stockReceiptItemUnitPrice.deleteMany({
        where: {
          receiptItem: {
            is: {
              receiptId,
            },
          },
        },
      });

      await prisma.stockReceiptItem.deleteMany({
        where: {
          receiptId,
        },
      });

      await prisma.stockReceipt.delete({
        where: {
          id: receiptId,
        },
      });
    }
  }
});

// --------------------------------------------------
// UPDATE DRAFT RECEIPT
// --------------------------------------------------

test("updates a draft receipt and replaces its items without changing inventory", async () => {
  let receiptId;

  const receiptNumber =
    `SR-UPDATE-TEST-${randomBytes(5).toString("hex").toUpperCase()}`;

  const initialBatchCount = await prisma.productBatch.count({
    where: {
      productId: PRODUCT_ID,
    },
  });

  try {
    const createdReceipt =
      await stockReceiptRepository.runTransaction(async (tx) => {
        return stockReceiptRepository.createStockReceipt(
          {
            receiptNumber,
            supplierName: "Original Supplier",
            supplierInvoiceNumber: "INV-OLD-001",
            receivedAt: new Date(),
            createdById: MANAGER_ID,

            items: [
              {
                productId: PRODUCT_ID,
                requestedQuantity: "2.000",
                batchNumber: "ORIGINAL-TEST-BATCH",
                purchaseUnitId: PURCHASE_UNIT_ID,
                receivedQuantity: "2.000",
                purchaseUnitConversion: "100.000000",
                purchasePricePerPurchaseUnit: "100.00",
                expiryDate: EXPIRY_DATE,
                notes: "Original test item",

                unitPrices: [
                  {
                    productUnitId: BASE_UNIT_ID,
                    sellingPrice: "2.50",
                  },
                ],
              },
            ],
          },
          tx
        );
      });

    receiptId = createdReceipt.id;

    const originalReceipt =
      await stockReceiptRepository.findStockReceiptById(receiptId);

    assert.ok(originalReceipt);
    assert.equal(originalReceipt.items.length, 1);

    const originalItemId = originalReceipt.items[0].id;

    await runTestTransactionWithRetry(async (tx) => {
      await stockReceiptRepository.lockStockReceipt(receiptId, tx);

      return stockReceiptRepository.updateDraftStockReceipt(
        receiptId,
        {
          supplierName: "Updated Supplier",
          supplierInvoiceNumber: "INV-NEW-002",

          items: [
            {
              productId: PRODUCT_ID,
              requestedQuantity: "3.000",
              batchNumber: "UPDATED-TEST-BATCH",
              purchaseUnitId: PURCHASE_UNIT_ID,
              receivedQuantity: "3.000",
              purchaseUnitConversion: "100.000000",
              purchasePricePerPurchaseUnit: "150.00",
              expiryDate: EXPIRY_DATE,
              notes: "Updated test item",

              unitPrices: [
                {
                  productUnitId: BASE_UNIT_ID,
                  sellingPrice: "3.25",
                },
              ],
            },
          ],
        },
        tx
      );
    });

    const updatedReceipt =
      await stockReceiptRepository.findStockReceiptById(receiptId);

    assert.ok(updatedReceipt);

    assert.equal(updatedReceipt.supplierName, "Updated Supplier");
    assert.equal(
      updatedReceipt.supplierInvoiceNumber,
      "INV-NEW-002"
    );
    assert.equal(updatedReceipt.status, "DRAFT");

    assert.equal(updatedReceipt.items.length, 1);

    const updatedItem = updatedReceipt.items[0];

    assert.notEqual(updatedItem.id, originalItemId);
    assert.equal(updatedItem.productId, PRODUCT_ID);
    assert.equal(updatedItem.requestedQuantity.toString(), "3");
    assert.equal(updatedItem.batchNumber, "UPDATED-TEST-BATCH");
    assert.equal(updatedItem.purchaseUnitId, PURCHASE_UNIT_ID);
    assert.equal(Number(updatedItem.receivedQuantity), 3);
    assert.equal(Number(updatedItem.purchaseUnitConversion), 100);

    assert.equal(
      Number(updatedItem.purchasePricePerPurchaseUnit),
      150
    );

    assert.equal(updatedItem.notes, "Updated test item");

    assert.equal(updatedItem.unitPrices.length, 1);
    assert.equal(
      updatedItem.unitPrices[0].productUnitId,
      BASE_UNIT_ID
    );

    assert.equal(
      Number(updatedItem.unitPrices[0].sellingPrice),
      3.25
    );

    assert.equal(updatedItem.productBatch, null);

    const finalBatchCount = await prisma.productBatch.count({
      where: {
        productId: PRODUCT_ID,
      },
    });

    assert.equal(finalBatchCount, initialBatchCount);

    console.log("Draft receipt updated and verified:", receiptNumber);
    console.log("Old receipt item successfully replaced.");
    console.log("Inventory quantity remains unchanged.");
  } finally {
    if (receiptId) {
      await prisma.stockReceiptItemUnitPrice.deleteMany({
        where: {
          receiptItem: {
            is: {
              receiptId,
            },
          },
        },
      });

      await prisma.stockReceiptItem.deleteMany({
        where: {
          receiptId,
        },
      });

      await prisma.stockReceipt.delete({
        where: {
          id: receiptId,
        },
      });
    }
  }
});

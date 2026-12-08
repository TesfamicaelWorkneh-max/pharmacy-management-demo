
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockAdjustmentRepository from "./stock-adjustment.repository.js";

// Existing local test records.
// Do not use these fixtures against production databases.
const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const createTestBatch = async (label) => {
  const suffix = randomBytes(5).toString("hex").toUpperCase();

  return prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `ADJUSTMENT-TEST-${label}-${suffix}`,
      purchasePrice: "5.400000",
      sellingPrice: "8.00",
      quantityReceived: "20.000",
      remainingQuantity: "20.000",
    },
  });
};

const createTestAdjustmentNumber = (label) => {
  const suffix = randomBytes(5).toString("hex").toUpperCase();

  return `SA-TEST-${label}-${suffix}`;
};

const cleanupTestRecords = async (adjustmentId, batchIds) => {
  if (adjustmentId) {
    await prisma.stockAdjustmentItem.deleteMany({
      where: {
        adjustmentId,
      },
    });

    await prisma.stockAdjustment.delete({
      where: {
        id: adjustmentId,
      },
    });
  }

  if (batchIds.length > 0) {
    await prisma.productBatch.deleteMany({
      where: {
        id: {
          in: batchIds,
        },
      },
    });
  }
};

// --------------------------------------------------
// CREATE DRAFT ADJUSTMENT
// --------------------------------------------------

test("creates a draft adjustment without changing inventory or creating movements", async () => {
  let adjustmentId;
  const batchIds = [];

  try {
    const batch = await createTestBatch("CREATE");
    batchIds.push(batch.id);

    const initialQuantity = Number(batch.remainingQuantity);

    const initialMovementCount = await prisma.stockMovement.count({
      where: {
        productBatchId: batch.id,
      },
    });

    const adjustmentNumber =
      createTestAdjustmentNumber("CREATE");

    const createdAdjustment =
      await stockAdjustmentRepository.runTransaction(async (tx) => {
        return stockAdjustmentRepository.createStockAdjustment(
          {
            adjustmentNumber,
            reason: "Physical stock count correction",
            notes: "Repository integration test",
            createdById: MANAGER_ID,

            items: [
              {
                productId: PRODUCT_ID,
                productBatchId: batch.id,
                countedQuantity: "15.000",
                notes: "Five units discrepancy",
              },
            ],
          },
          tx
        );
      });

    adjustmentId = createdAdjustment.id;

    assert.ok(adjustmentId);
    assert.equal(createdAdjustment.adjustmentNumber, adjustmentNumber);
    assert.equal(createdAdjustment.status, "DRAFT");
    assert.equal(createdAdjustment.reason, "Physical stock count correction");
    assert.equal(createdAdjustment.items.length, 1);

    const createdItem = createdAdjustment.items[0];

    assert.equal(createdItem.productId, PRODUCT_ID);
    assert.equal(createdItem.productBatchId, batch.id);
    assert.equal(Number(createdItem.countedQuantity), 15);
    assert.equal(createdItem.notes, "Five units discrepancy");

    const fullAdjustment =
      await stockAdjustmentRepository.findStockAdjustmentById(
        adjustmentId
      );

    assert.ok(fullAdjustment);
    assert.equal(fullAdjustment.items.length, 1);
    assert.equal(fullAdjustment.createdBy.id, MANAGER_ID);

    const fullItem = fullAdjustment.items[0];

    assert.equal(fullItem.product.name !== undefined, true);
    assert.equal(fullItem.productBatch.id, batch.id);
    assert.equal(fullItem.productBatch.batchNumber, batch.batchNumber);
    assert.equal(Number(fullItem.productBatch.remainingQuantity), 20);

    const finalBatch = await prisma.productBatch.findUniqueOrThrow({
      where: {
        id: batch.id,
      },
    });

    const finalMovementCount = await prisma.stockMovement.count({
      where: {
        productBatchId: batch.id,
      },
    });

    assert.equal(Number(finalBatch.remainingQuantity), initialQuantity);
    assert.equal(finalMovementCount, initialMovementCount);

    console.log("Draft adjustment created and verified:", adjustmentNumber);
    console.log("Inventory quantity remains unchanged.");
    console.log("No stock movement was created.");
  } finally {
    await cleanupTestRecords(adjustmentId, batchIds);
  }
});

// --------------------------------------------------
// UPDATE DRAFT ADJUSTMENT
// --------------------------------------------------

test("updates a draft adjustment and replaces its items without changing inventory", async () => {
  let adjustmentId;
  const batchIds = [];

  try {
    const originalBatch = await createTestBatch("UPDATE-OLD");
    const replacementBatch = await createTestBatch("UPDATE-NEW");

    batchIds.push(originalBatch.id, replacementBatch.id);

    const originalQuantity = Number(originalBatch.remainingQuantity);
    const replacementQuantity = Number(replacementBatch.remainingQuantity);

    const initialMovementCount = await prisma.stockMovement.count({
      where: {
        productBatchId: {
          in: batchIds,
        },
      },
    });

    const adjustmentNumber =
      createTestAdjustmentNumber("UPDATE");

    const createdAdjustment =
      await stockAdjustmentRepository.runTransaction(async (tx) => {
        return stockAdjustmentRepository.createStockAdjustment(
          {
            adjustmentNumber,
            reason: "Original physical count",
            notes: "Original adjustment notes",
            createdById: MANAGER_ID,

            items: [
              {
                productId: PRODUCT_ID,
                productBatchId: originalBatch.id,
                countedQuantity: "18.000",
                notes: "Original item",
              },
            ],
          },
          tx
        );
      });

    adjustmentId = createdAdjustment.id;

    const originalItemId = createdAdjustment.items[0].id;

    await stockAdjustmentRepository.runTransaction(async (tx) => {
      await stockAdjustmentRepository.lockStockAdjustment(
        adjustmentId,
        tx
      );

      return stockAdjustmentRepository.updateStockAdjustment(
        adjustmentId,
        {
          reason: "Updated physical count",
          notes: "Updated adjustment notes",

          items: [
            {
              productId: PRODUCT_ID,
              productBatchId: replacementBatch.id,
              countedQuantity: "12.500",
              notes: "Replacement item",
            },
          ],
        },
        tx
      );
    });

    const updatedAdjustment =
      await stockAdjustmentRepository.findStockAdjustmentById(
        adjustmentId
      );

    assert.ok(updatedAdjustment);

    assert.equal(updatedAdjustment.adjustmentNumber, adjustmentNumber);
    assert.equal(updatedAdjustment.status, "DRAFT");
    assert.equal(updatedAdjustment.reason, "Updated physical count");
    assert.equal(updatedAdjustment.notes, "Updated adjustment notes");

    assert.equal(updatedAdjustment.items.length, 1);

    const updatedItem = updatedAdjustment.items[0];

    assert.notEqual(updatedItem.id, originalItemId);
    assert.equal(updatedItem.productId, PRODUCT_ID);
    assert.equal(updatedItem.productBatchId, replacementBatch.id);
    assert.equal(Number(updatedItem.countedQuantity), 12.5);
    assert.equal(updatedItem.notes, "Replacement item");

    const originalItemCount =
      await prisma.stockAdjustmentItem.count({
        where: {
          adjustmentId,
          productBatchId: originalBatch.id,
        },
      });

    const replacementItemCount =
      await prisma.stockAdjustmentItem.count({
        where: {
          adjustmentId,
          productBatchId: replacementBatch.id,
        },
      });

    assert.equal(originalItemCount, 0);
    assert.equal(replacementItemCount, 1);

    const finalBatches = await prisma.productBatch.findMany({
      where: {
        id: {
          in: batchIds,
        },
      },
    });

    const finalOriginalBatch = finalBatches.find(
      (item) => item.id === originalBatch.id
    );

    const finalReplacementBatch = finalBatches.find(
      (item) => item.id === replacementBatch.id
    );

    assert.equal(
      Number(finalOriginalBatch.remainingQuantity),
      originalQuantity
    );

    assert.equal(
      Number(finalReplacementBatch.remainingQuantity),
      replacementQuantity
    );

    const finalMovementCount = await prisma.stockMovement.count({
      where: {
        productBatchId: {
          in: batchIds,
        },
      },
    });

    assert.equal(finalMovementCount, initialMovementCount);

    console.log("Draft adjustment updated and verified:", adjustmentNumber);
    console.log("Original item successfully replaced.");
    console.log("Both inventory quantities remain unchanged.");
    console.log("No stock movements were created.");
  } finally {
    await cleanupTestRecords(adjustmentId, batchIds);
  }
});

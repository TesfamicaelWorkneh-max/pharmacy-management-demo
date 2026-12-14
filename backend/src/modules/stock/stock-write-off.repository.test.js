
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockWriteOffRepository from "./stock-write-off.repository.js";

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
      batchNumber: `WRITE-OFF-TEST-${label}-${suffix}`,
      purchasePrice: "5.400000",
      sellingPrice: "8.00",
      quantityReceived: "20.000",
      remainingQuantity: "20.000",
    },
  });
};

const createTestWriteOffNumber = (label) => {
  const suffix = randomBytes(5).toString("hex").toUpperCase();

  return `SWO-TEST-${label}-${suffix}`;
};

const cleanupTestRecords = async (writeOffId, batchIds) => {
  if (writeOffId) {
    await prisma.stockWriteOffItem.deleteMany({
      where: {
        writeOffId,
      },
    });

    await prisma.stockWriteOff.delete({
      where: {
        id: writeOffId,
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
// CREATE DRAFT WRITE-OFF
// --------------------------------------------------

test("creates a draft write-off without changing inventory or creating movements", async () => {
  let writeOffId;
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

    const writeOffNumber =
      createTestWriteOffNumber("CREATE");

    const createdWriteOff =
      await stockWriteOffRepository.runTransaction(async (tx) => {
        return stockWriteOffRepository.createStockWriteOff(
          {
            writeOffNumber,
            reason: "Expired medicine removal",
            notes: "Repository integration test",
            createdById: MANAGER_ID,

            items: [
              {
                productId: PRODUCT_ID,
                productBatchId: batch.id,
                writeOffQuantity: "5.000",
                notes: "Expired stock",
              },
            ],
          },
          tx
        );
      });

    writeOffId = createdWriteOff.id;

    assert.ok(writeOffId);
    assert.equal(createdWriteOff.writeOffNumber, writeOffNumber);
    assert.equal(createdWriteOff.status, "DRAFT");
    assert.equal(createdWriteOff.reason, "Expired medicine removal");
    assert.equal(createdWriteOff.items.length, 1);

    const createdItem = createdWriteOff.items[0];

    assert.equal(createdItem.productId, PRODUCT_ID);
    assert.equal(createdItem.productBatchId, batch.id);
    assert.equal(Number(createdItem.writeOffQuantity), 5);
    assert.equal(createdItem.notes, "Expired stock");

    const fullWriteOff =
      await stockWriteOffRepository.findStockWriteOffById(
        writeOffId
      );

    assert.ok(fullWriteOff);
    assert.equal(fullWriteOff.items.length, 1);
    assert.equal(fullWriteOff.createdBy.id, MANAGER_ID);

    const fullItem = fullWriteOff.items[0];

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

    console.log("Draft write-off created and verified:", writeOffNumber);
    console.log("Inventory quantity remains unchanged.");
    console.log("No stock movement was created.");
  } finally {
    await cleanupTestRecords(writeOffId, batchIds);
  }
});

// --------------------------------------------------
// UPDATE DRAFT WRITE-OFF
// --------------------------------------------------

test("updates a draft write-off and replaces its items without changing inventory", async () => {
  let writeOffId;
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

    const writeOffNumber =
      createTestWriteOffNumber("UPDATE");

    const createdWriteOff =
      await stockWriteOffRepository.runTransaction(async (tx) => {
        return stockWriteOffRepository.createStockWriteOff(
          {
            writeOffNumber,
            reason: "Original expired stock removal",
            notes: "Original write-off notes",
            createdById: MANAGER_ID,

            items: [
              {
                productId: PRODUCT_ID,
                productBatchId: originalBatch.id,
                writeOffQuantity: "3.000",
                notes: "Original item",
              },
            ],
          },
          tx
        );
      });

    writeOffId = createdWriteOff.id;

    const originalItemId = createdWriteOff.items[0].id;

    await stockWriteOffRepository.runTransaction(async (tx) => {
      await stockWriteOffRepository.lockStockWriteOff(
        writeOffId,
        tx
      );

      return stockWriteOffRepository.updateStockWriteOff(
        writeOffId,
        {
          reason: "Updated expired stock removal",
          notes: "Updated write-off notes",

          items: [
            {
              productId: PRODUCT_ID,
              productBatchId: replacementBatch.id,
              writeOffQuantity: "2.500",
              notes: "Replacement item",
            },
          ],
        },
        tx
      );
    });

    const updatedWriteOff =
      await stockWriteOffRepository.findStockWriteOffById(
        writeOffId
      );

    assert.ok(updatedWriteOff);

    assert.equal(updatedWriteOff.writeOffNumber, writeOffNumber);
    assert.equal(updatedWriteOff.status, "DRAFT");
    assert.equal(updatedWriteOff.reason, "Updated expired stock removal");
    assert.equal(updatedWriteOff.notes, "Updated write-off notes");

    assert.equal(updatedWriteOff.items.length, 1);

    const updatedItem = updatedWriteOff.items[0];

    assert.notEqual(updatedItem.id, originalItemId);
    assert.equal(updatedItem.productId, PRODUCT_ID);
    assert.equal(updatedItem.productBatchId, replacementBatch.id);
    assert.equal(Number(updatedItem.writeOffQuantity), 2.5);
    assert.equal(updatedItem.notes, "Replacement item");

    const originalItemCount =
      await prisma.stockWriteOffItem.count({
        where: {
          writeOffId,
          productBatchId: originalBatch.id,
        },
      });

    const replacementItemCount =
      await prisma.stockWriteOffItem.count({
        where: {
          writeOffId,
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

    console.log("Draft write-off updated and verified:", writeOffNumber);
    console.log("Original item successfully replaced.");
    console.log("Both inventory quantities remain unchanged.");
    console.log("No stock movements were created.");
  } finally {
    await cleanupTestRecords(writeOffId, batchIds);
  }
});

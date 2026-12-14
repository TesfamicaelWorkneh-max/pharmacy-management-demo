
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockWriteOffService from "./stock-write-off.service.js";

// --------------------------------------------------
// TEST FIXTURES
// --------------------------------------------------

const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

const INVALID_USER_ID =
  "00000000-0000-4000-8000-000000000000";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const uniqueSuffix = () => {
  return randomBytes(5).toString("hex").toUpperCase();
};

const createTestBatch = async (label, options = {}) => {
  const suffix = uniqueSuffix();

  return prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `WRITE-OFF-SERVICE-${label}-${suffix}`,
      status: options.status ?? "ACTIVE",
      purchasePrice: "5.400000",
      sellingPrice: "8.00",
      quantityReceived: options.quantity ?? "20.000",
      remainingQuantity: options.quantity ?? "20.000",
    },
  });
};

const createTestWriteOff = async (items, options = {}) => {
  return stockWriteOffService.createStockWriteOff(
    {
      reason: options.reason ?? "Expired medicine removal",
      notes: options.notes ?? "Service integration test",
      items,
    },
    options.createdById ?? MANAGER_ID
  );
};

const findWriteOffMovement = async (itemId) => {
  return prisma.stockMovement.findFirst({
    where: {
      movementType: "WRITE_OFF",
      referenceType: "STOCK_WRITE_OFF",
      referenceId: itemId,
    },
  });
};

const cleanupWriteOff = async (writeOffId, batchIds) => {
  if (batchIds.length > 0) {
    // Remove movements first because they reference the batches.
    await prisma.stockMovement.deleteMany({
      where: {
        productBatchId: {
          in: batchIds,
        },
      },
    });
  }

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
// SUCCESSFUL POSTING
// --------------------------------------------------

test("posts a write-off, deducts stock, creates the correct movement, and preserves batch status", async () => {
  let writeOffId;
  const batchIds = [];

  try {
    const batch = await createTestBatch("SUCCESS", {
      status: "EXPIRED",
      quantity: "20.000",
    });

    batchIds.push(batch.id);

    const writeOff = await createTestWriteOff([
      {
        productId: PRODUCT_ID,
        productBatchId: batch.id,
        writeOffQuantity: "5.000",
        notes: "Expired tablets",
      },
    ]);

    writeOffId = writeOff.id;

    // Draft creation must not change inventory.
    const beforePosting = await prisma.productBatch.findUniqueOrThrow({
      where: {
        id: batch.id,
      },
    });

    assert.equal(Number(beforePosting.remainingQuantity), 20);

    assert.equal(writeOff.status, "DRAFT");
    assert.equal(writeOff.items.length, 1);

    const item = writeOff.items[0];

    assert.equal(item.quantityBefore, null);
    assert.equal(item.quantityAfter, null);

    // Post the write-off.
    const postedWriteOff =
      await stockWriteOffService.postStockWriteOff(
        writeOffId,
        MANAGER_ID
      );

    assert.equal(postedWriteOff.status, "POSTED");
    assert.equal(postedWriteOff.postedBy.id, MANAGER_ID);
    assert.ok(postedWriteOff.postedAt);

    const postedItem = postedWriteOff.items[0];

    assert.equal(Number(postedItem.writeOffQuantity), 5);
    assert.equal(Number(postedItem.quantityBefore), 20);
    assert.equal(Number(postedItem.quantityAfter), 15);

    // Verify actual batch quantity.
    const updatedBatch = await prisma.productBatch.findUniqueOrThrow({
      where: {
        id: batch.id,
      },
    });

    assert.equal(Number(updatedBatch.remainingQuantity), 15);

    // Write-off must preserve the existing batch status.
    assert.equal(updatedBatch.status, "EXPIRED");

    // Verify the immutable stock movement.
    const movement = await findWriteOffMovement(postedItem.id);

    assert.ok(movement);

    assert.equal(movement.productId, PRODUCT_ID);
    assert.equal(movement.productBatchId, batch.id);
    assert.equal(movement.movementType, "WRITE_OFF");
    assert.equal(movement.referenceType, "STOCK_WRITE_OFF");
    assert.equal(movement.referenceId, postedItem.id);

    assert.equal(Number(movement.quantityDelta), -5);
    assert.equal(Number(movement.quantityBefore), 20);
    assert.equal(Number(movement.quantityAfter), 15);
    assert.equal(Number(movement.unitCostSnapshot), 5.4);

    assert.equal(movement.reason, "Expired medicine removal");
    assert.equal(movement.notes, "Expired tablets");
    assert.equal(movement.createdById, MANAGER_ID);

    assert.equal(
      movement.occurredAt.getTime(),
      postedWriteOff.postedAt.getTime()
    );

    console.log("Write-off posted successfully.");
    console.log("Inventory: 20.000 -> 15.000");
    console.log("Correct WRITE_OFF movement created.");
    console.log("EXPIRED batch status preserved.");
  } finally {
    await cleanupWriteOff(writeOffId, batchIds);
  }
});

// --------------------------------------------------
// INSUFFICIENT STOCK AND TRANSACTION ROLLBACK
// --------------------------------------------------

test("rejects insufficient stock and rolls back earlier item deductions", async () => {
  let writeOffId;
  const batchIds = [];

  try {
    const firstBatch = await createTestBatch("ROLLBACK-FIRST");
    const secondBatch = await createTestBatch("ROLLBACK-SECOND");

    batchIds.push(firstBatch.id, secondBatch.id);

    // The service processes batches in ascending ID order.
    // Assign the valid deduction to the first batch and the
    // excessive deduction to the second batch.
    const orderedBatches = [...batchIds].sort();

    const validBatchId = orderedBatches[0];
    const insufficientBatchId = orderedBatches[1];

    const writeOff = await createTestWriteOff([
      {
        productId: PRODUCT_ID,
        productBatchId: validBatchId,
        writeOffQuantity: "5.000",
        notes: "Valid first deduction",
      },
      {
        productId: PRODUCT_ID,
        productBatchId: insufficientBatchId,
        writeOffQuantity: "25.000",
        notes: "Exceeds available stock",
      },
    ]);

    writeOffId = writeOff.id;

    await assert.rejects(
      () =>
        stockWriteOffService.postStockWriteOff(
          writeOffId,
          MANAGER_ID
        ),
      (error) => {
        assert.equal(error.statusCode, 409);
        assert.match(error.message, /Insufficient stock/i);

        return true;
      }
    );

    // The document must remain a draft.
    const unchangedWriteOff =
      await stockWriteOffService.getStockWriteOffById(
        writeOffId
      );

    assert.equal(unchangedWriteOff.status, "DRAFT");
    assert.equal(unchangedWriteOff.postedAt, null);
    assert.equal(unchangedWriteOff.postedById, null);

    // Both batches must retain their original quantities.
    const unchangedBatches = await prisma.productBatch.findMany({
      where: {
        id: {
          in: batchIds,
        },
      },
    });

    for (const batch of unchangedBatches) {
      assert.equal(Number(batch.remainingQuantity), 20);
    }

    // No ledger movements should survive the rollback.
    const movementCount = await prisma.stockMovement.count({
      where: {
        productBatchId: {
          in: batchIds,
        },
        referenceType: "STOCK_WRITE_OFF",
      },
    });

    assert.equal(movementCount, 0);

    // Posting snapshots must also remain untouched.
    for (const item of unchangedWriteOff.items) {
      assert.equal(item.quantityBefore, null);
      assert.equal(item.quantityAfter, null);
    }

    console.log("Insufficient stock correctly rejected.");
    console.log("Earlier batch deduction rolled back.");
    console.log("No write-off movements were created.");
  } finally {
    await cleanupWriteOff(writeOffId, batchIds);
  }
});

// --------------------------------------------------
// POSTED DOCUMENT IMMUTABILITY
// --------------------------------------------------

test("prevents modifying or posting an already posted write-off", async () => {
  let writeOffId;
  const batchIds = [];

  try {
    const batch = await createTestBatch("IMMUTABLE");
    batchIds.push(batch.id);

    const writeOff = await createTestWriteOff([
      {
        productId: PRODUCT_ID,
        productBatchId: batch.id,
        writeOffQuantity: "3.000",
      },
    ]);

    writeOffId = writeOff.id;

    const postedWriteOff =
      await stockWriteOffService.postStockWriteOff(
        writeOffId,
        MANAGER_ID
      );

    assert.equal(postedWriteOff.status, "POSTED");

    // Updating a posted write-off must fail.
    await assert.rejects(
      () =>
        stockWriteOffService.updateStockWriteOff(
          writeOffId,
          {
            reason: "Attempted modification",
            notes: "Should not be saved",
            items: [
              {
                productId: PRODUCT_ID,
                productBatchId: batch.id,
                writeOffQuantity: "2.000",
              },
            ],
          }
        ),
      (error) => {
        assert.equal(error.statusCode, 409);
        assert.match(error.message, /cannot be modified/i);

        return true;
      }
    );

    // Posting it a second time must fail.
    await assert.rejects(
      () =>
        stockWriteOffService.postStockWriteOff(
          writeOffId,
          MANAGER_ID
        ),
      (error) => {
        assert.equal(error.statusCode, 409);
        assert.match(error.message, /already been posted/i);

        return true;
      }
    );

    const finalBatch = await prisma.productBatch.findUniqueOrThrow({
      where: {
        id: batch.id,
      },
    });

    assert.equal(Number(finalBatch.remainingQuantity), 17);

    const movementCount = await prisma.stockMovement.count({
      where: {
        productBatchId: batch.id,
        referenceType: "STOCK_WRITE_OFF",
      },
    });

    assert.equal(movementCount, 1);

    console.log("Posted write-off is immutable.");
    console.log("Duplicate posting correctly rejected.");
    console.log("No duplicate inventory deduction occurred.");
  } finally {
    await cleanupWriteOff(writeOffId, batchIds);
  }
});

// --------------------------------------------------
// CONCURRENT POSTING
// --------------------------------------------------

test("allows only one successful posting when two requests post the same write-off concurrently", async () => {
  let writeOffId;
  const batchIds = [];

  try {
    const batch = await createTestBatch("CONCURRENT");
    batchIds.push(batch.id);

    const writeOff = await createTestWriteOff([
      {
        productId: PRODUCT_ID,
        productBatchId: batch.id,
        writeOffQuantity: "4.000",
      },
    ]);

    writeOffId = writeOff.id;

    const results = await Promise.allSettled([
      stockWriteOffService.postStockWriteOff(
        writeOffId,
        MANAGER_ID
      ),
      stockWriteOffService.postStockWriteOff(
        writeOffId,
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

    assert.equal(
      failedRequests[0].reason.statusCode,
      409
    );

    const finalWriteOff =
      await stockWriteOffService.getStockWriteOffById(
        writeOffId
      );

    assert.equal(finalWriteOff.status, "POSTED");

    const finalBatch = await prisma.productBatch.findUniqueOrThrow({
      where: {
        id: batch.id,
      },
    });

    assert.equal(Number(finalBatch.remainingQuantity), 16);

    const movementCount = await prisma.stockMovement.count({
      where: {
        productBatchId: batch.id,
        movementType: "WRITE_OFF",
        referenceType: "STOCK_WRITE_OFF",
      },
    });

    assert.equal(movementCount, 1);

    console.log("Concurrent posting verified.");
    console.log("Exactly one request succeeded.");
    console.log("Exactly one stock deduction and movement created.");
  } finally {
    await cleanupWriteOff(writeOffId, batchIds);
  }
});


import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as stockAdjustmentService from "./stock-adjustment.service.js";

// Existing local test records.
// NEVER run these tests against a production database.
const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

// Valid UUID format, but deliberately not an existing user.
const NON_EXISTENT_USER_ID =
  "00000000-0000-4000-8000-000000000000";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const uniqueSuffix = () =>
  randomBytes(5).toString("hex").toUpperCase();

const createTestBatch = async ({
  label = "GENERAL",
  quantity = "20.000",
  status = "ACTIVE",
} = {}) => {
  return prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `ADJUSTMENT-SERVICE-${label}-${uniqueSuffix()}`,
      status,
      purchasePrice: "5.400000",
      sellingPrice: "8.00",
      quantityReceived: quantity,
      remainingQuantity: quantity,
    },
  });
};

const createTestAdjustment = async ({
  batches,
  reason = "Service integration physical count",
  notes = "Service integration test",
} = {}) => {
  return stockAdjustmentService.createStockAdjustment(
    {
      reason,
      notes,
      items: batches.map((batch) => ({
        productId: PRODUCT_ID,
        productBatchId: batch.id,
        countedQuantity: batch.countedQuantity,
        notes: batch.itemNotes ?? null,
      })),
    },
    MANAGER_ID
  );
};

const cleanupAdjustment = async (adjustmentId, batchIds) => {
  if (adjustmentId) {
    const items = await prisma.stockAdjustmentItem.findMany({
      where: {
        adjustmentId,
      },
      select: {
        id: true,
      },
    });

    const itemIds = items.map((item) => item.id);

    // Movements must be deleted before their referenced batches.
    if (batchIds.length > 0) {
      await prisma.stockMovement.deleteMany({
        where: {
          productBatchId: {
            in: batchIds,
          },
        },
      });
    }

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
  } else if (batchIds.length > 0) {
    await prisma.stockMovement.deleteMany({
      where: {
        productBatchId: {
          in: batchIds,
        },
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

const findAdjustmentMovement = async (itemId) => {
  return prisma.stockMovement.findFirst({
    where: {
      referenceType: "STOCK_ADJUSTMENT",
      referenceId: itemId,
    },
  });
};

// --------------------------------------------------
// STOCK INCREASE
// --------------------------------------------------

test(
  "posts a physical count increase and creates ADJUSTMENT_IN movement",
  async () => {
    let adjustmentId;
    const batchIds = [];

    try {
      const batch = await createTestBatch({
        label: "INCREASE",
        quantity: "20.000",
      });

      batchIds.push(batch.id);

      const adjustment = await createTestAdjustment({
        batches: [
          {
            ...batch,
            countedQuantity: "25.000",
            itemNotes: "Five additional units found",
          },
        ],
      });

      adjustmentId = adjustment.id;

      assert.equal(adjustment.status, "DRAFT");
      assert.equal(adjustment.items.length, 1);

      // Draft creation must not change inventory.
      const batchBeforePosting =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(
        Number(batchBeforePosting.remainingQuantity),
        20
      );

      const postedAdjustment =
        await stockAdjustmentService.postStockAdjustment(
          adjustmentId,
          MANAGER_ID
        );

      assert.equal(postedAdjustment.status, "POSTED");
      assert.equal(postedAdjustment.postedById, MANAGER_ID);
      assert.ok(postedAdjustment.postedAt instanceof Date);

      const postedItem = postedAdjustment.items[0];

      assert.equal(Number(postedItem.countedQuantity), 25);
      assert.equal(Number(postedItem.quantityBefore), 20);
      assert.equal(Number(postedItem.quantityDelta), 5);

      const updatedBatch =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(Number(updatedBatch.remainingQuantity), 25);
      assert.equal(updatedBatch.status, "ACTIVE");

      const movement = await findAdjustmentMovement(postedItem.id);

      assert.ok(movement);
      assert.equal(movement.productId, PRODUCT_ID);
      assert.equal(movement.productBatchId, batch.id);
      assert.equal(movement.movementType, "ADJUSTMENT_IN");

      assert.equal(Number(movement.quantityDelta), 5);
      assert.equal(Number(movement.quantityBefore), 20);
      assert.equal(Number(movement.quantityAfter), 25);
      assert.equal(Number(movement.unitCostSnapshot), 5.4);

      assert.equal(
        movement.referenceType,
        "STOCK_ADJUSTMENT"
      );

      assert.equal(movement.referenceId, postedItem.id);
      assert.equal(movement.reason, adjustment.reason);
      assert.equal(
        movement.notes,
        "Five additional units found"
      );
      assert.equal(movement.createdById, MANAGER_ID);

      console.log("Stock increase successfully posted.");
      console.log("Expected quantity: 20 → 25.");
      console.log("Expected movement: ADJUSTMENT_IN +5.");
    } finally {
      await cleanupAdjustment(adjustmentId, batchIds);
    }
  }
);

// --------------------------------------------------
// STOCK DECREASE
// --------------------------------------------------

test(
  "posts a physical count decrease and creates ADJUSTMENT_OUT movement",
  async () => {
    let adjustmentId;
    const batchIds = [];

    try {
      const batch = await createTestBatch({
        label: "DECREASE",
        quantity: "20.000",
      });

      batchIds.push(batch.id);

      const adjustment = await createTestAdjustment({
        batches: [
          {
            ...batch,
            countedQuantity: "12.000",
            itemNotes: "Eight units missing",
          },
        ],
      });

      adjustmentId = adjustment.id;

      const postedAdjustment =
        await stockAdjustmentService.postStockAdjustment(
          adjustmentId,
          MANAGER_ID
        );

      assert.equal(postedAdjustment.status, "POSTED");

      const postedItem = postedAdjustment.items[0];

      assert.equal(Number(postedItem.quantityBefore), 20);
      assert.equal(Number(postedItem.quantityDelta), -8);

      const updatedBatch =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(Number(updatedBatch.remainingQuantity), 12);

      const movement = await findAdjustmentMovement(postedItem.id);

      assert.ok(movement);
      assert.equal(movement.movementType, "ADJUSTMENT_OUT");

      assert.equal(Number(movement.quantityDelta), -8);
      assert.equal(Number(movement.quantityBefore), 20);
      assert.equal(Number(movement.quantityAfter), 12);
      assert.equal(Number(movement.unitCostSnapshot), 5.4);

      assert.equal(movement.referenceId, postedItem.id);
      assert.equal(movement.createdById, MANAGER_ID);

      console.log("Stock decrease successfully posted.");
      console.log("Expected quantity: 20 → 12.");
      console.log("Expected movement: ADJUSTMENT_OUT -8.");
    } finally {
      await cleanupAdjustment(adjustmentId, batchIds);
    }
  }
);

// --------------------------------------------------
// ZERO DIFFERENCE
// --------------------------------------------------

test(
  "posts an unchanged physical count without creating a zero-value movement",
  async () => {
    let adjustmentId;
    const batchIds = [];

    try {
      const batch = await createTestBatch({
        label: "ZERO",
        quantity: "20.000",
      });

      batchIds.push(batch.id);

      const adjustment = await createTestAdjustment({
        batches: [
          {
            ...batch,
            countedQuantity: "20.000",
          },
        ],
      });

      adjustmentId = adjustment.id;

      const postedAdjustment =
        await stockAdjustmentService.postStockAdjustment(
          adjustmentId,
          MANAGER_ID
        );

      assert.equal(postedAdjustment.status, "POSTED");

      const postedItem = postedAdjustment.items[0];

      assert.equal(Number(postedItem.quantityBefore), 20);
      assert.equal(Number(postedItem.quantityDelta), 0);

      const updatedBatch =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(Number(updatedBatch.remainingQuantity), 20);

      const movement = await findAdjustmentMovement(postedItem.id);

      assert.equal(movement, null);

      console.log("Zero-difference adjustment successfully posted.");
      console.log("Quantity remains 20.");
      console.log("No zero-value ledger movement was created.");
    } finally {
      await cleanupAdjustment(adjustmentId, batchIds);
    }
  }
);

// --------------------------------------------------
// BATCH STATUS PRESERVATION
// --------------------------------------------------

test(
  "adjusts an expired batch without changing its status",
  async () => {
    let adjustmentId;
    const batchIds = [];

    try {
      const batch = await createTestBatch({
        label: "EXPIRED",
        quantity: "20.000",
        status: "EXPIRED",
      });

      batchIds.push(batch.id);

      const adjustment = await createTestAdjustment({
        batches: [
          {
            ...batch,
            countedQuantity: "18.000",
          },
        ],
      });

      adjustmentId = adjustment.id;

      await stockAdjustmentService.postStockAdjustment(
        adjustmentId,
        MANAGER_ID
      );

      const updatedBatch =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(Number(updatedBatch.remainingQuantity), 18);
      assert.equal(updatedBatch.status, "EXPIRED");

      console.log("Expired batch quantity adjusted.");
      console.log("Batch status correctly remains EXPIRED.");
    } finally {
      await cleanupAdjustment(adjustmentId, batchIds);
    }
  }
);

// --------------------------------------------------
// TRANSACTION ROLLBACK
// --------------------------------------------------

test(
  "rolls back inventory and posting snapshots when stock movement creation fails",
  async () => {
    let adjustmentId;
    const batchIds = [];

    try {
      const batch = await createTestBatch({
        label: "ROLLBACK",
        quantity: "20.000",
      });

      batchIds.push(batch.id);

      const adjustment = await createTestAdjustment({
        batches: [
          {
            ...batch,
            countedQuantity: "25.000",
          },
        ],
      });

      adjustmentId = adjustment.id;

      // The batch update happens before movement creation.
      // This invalid user ID causes the movement's user FK to fail.
      await assert.rejects(
        stockAdjustmentService.postStockAdjustment(
          adjustmentId,
          NON_EXISTENT_USER_ID
        )
      );

      const savedAdjustment =
        await stockAdjustmentService.getStockAdjustmentById(
          adjustmentId
        );

      assert.equal(savedAdjustment.status, "DRAFT");
      assert.equal(savedAdjustment.postedById, null);
      assert.equal(savedAdjustment.postedAt, null);

      const savedItem = savedAdjustment.items[0];

      // These snapshots must also be rolled back.
      assert.equal(savedItem.quantityBefore, null);
      assert.equal(savedItem.quantityDelta, null);

      const unchangedBatch =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(Number(unchangedBatch.remainingQuantity), 20);

      const movementCount = await prisma.stockMovement.count({
        where: {
          productBatchId: batch.id,
          referenceType: "STOCK_ADJUSTMENT",
        },
      });

      assert.equal(movementCount, 0);

      console.log("Stock movement creation correctly failed.");
      console.log("Batch quantity rolled back to 20.");
      console.log("Posting snapshots rolled back.");
      console.log("Adjustment remained DRAFT.");
      console.log("No ledger movement survived.");
    } finally {
      await cleanupAdjustment(adjustmentId, batchIds);
    }
  }
);

// --------------------------------------------------
// POSTED ADJUSTMENT IMMUTABILITY
// --------------------------------------------------

test(
  "prevents modification and duplicate posting of a posted adjustment",
  async () => {
    let adjustmentId;
    const batchIds = [];

    try {
      const batch = await createTestBatch({
        label: "IMMUTABLE",
        quantity: "20.000",
      });

      batchIds.push(batch.id);

      const adjustment = await createTestAdjustment({
        batches: [
          {
            ...batch,
            countedQuantity: "22.000",
          },
        ],
      });

      adjustmentId = adjustment.id;

      const postedAdjustment =
        await stockAdjustmentService.postStockAdjustment(
          adjustmentId,
          MANAGER_ID
        );

      assert.equal(postedAdjustment.status, "POSTED");

      await assert.rejects(
        stockAdjustmentService.updateStockAdjustment(
          adjustmentId,
          {
            reason: "Attempted modification",
            items: [
              {
                productId: PRODUCT_ID,
                productBatchId: batch.id,
                countedQuantity: "30.000",
              },
            ],
          }
        ),
        /cannot be modified/i
      );

      await assert.rejects(
        stockAdjustmentService.postStockAdjustment(
          adjustmentId,
          MANAGER_ID
        ),
        /already been posted/i
      );

      const savedAdjustment =
        await stockAdjustmentService.getStockAdjustmentById(
          adjustmentId
        );

      assert.equal(savedAdjustment.status, "POSTED");
      assert.equal(savedAdjustment.reason, adjustment.reason);
      assert.equal(
        Number(savedAdjustment.items[0].countedQuantity),
        22
      );

      const savedBatch =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(Number(savedBatch.remainingQuantity), 22);

      const movementCount = await prisma.stockMovement.count({
        where: {
          productBatchId: batch.id,
          referenceType: "STOCK_ADJUSTMENT",
        },
      });

      assert.equal(movementCount, 1);

      console.log("Posted adjustment is immutable.");
      console.log("Modification and duplicate posting rejected.");
      console.log("Exactly one movement exists.");
    } finally {
      await cleanupAdjustment(adjustmentId, batchIds);
    }
  }
);

// --------------------------------------------------
// CONCURRENT POSTING
// --------------------------------------------------

test(
  "prevents duplicate inventory changes when the same adjustment is posted concurrently",
  async () => {
    let adjustmentId;
    const batchIds = [];

    try {
      const batch = await createTestBatch({
        label: "CONCURRENT",
        quantity: "20.000",
      });

      batchIds.push(batch.id);

      const adjustment = await createTestAdjustment({
        batches: [
          {
            ...batch,
            countedQuantity: "24.000",
          },
        ],
      });

      adjustmentId = adjustment.id;

      const results = await Promise.allSettled([
        stockAdjustmentService.postStockAdjustment(
          adjustmentId,
          MANAGER_ID
        ),
        stockAdjustmentService.postStockAdjustment(
          adjustmentId,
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

      const savedAdjustment =
        await stockAdjustmentService.getStockAdjustmentById(
          adjustmentId
        );

      assert.equal(savedAdjustment.status, "POSTED");

      const savedBatch =
        await prisma.productBatch.findUniqueOrThrow({
          where: {
            id: batch.id,
          },
        });

      assert.equal(Number(savedBatch.remainingQuantity), 24);

      const movementCount = await prisma.stockMovement.count({
        where: {
          productBatchId: batch.id,
          referenceType: "STOCK_ADJUSTMENT",
        },
      });

      assert.equal(movementCount, 1);

      console.log("Concurrent posting correctly serialized.");
      console.log("Only one request succeeded.");
      console.log("Exactly one inventory change was applied.");
      console.log("Exactly one stock movement was created.");
    } finally {
      await cleanupAdjustment(adjustmentId, batchIds);
    }
  }
);

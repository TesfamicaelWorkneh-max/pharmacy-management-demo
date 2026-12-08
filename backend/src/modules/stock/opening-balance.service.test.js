
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as openingBalanceService from "./opening-balance.service.js";

// Existing local test records.
// NEVER run these tests against a production database.
const MANAGER_ID =
  "93a54d36-24dc-426f-8580-bc9c2b1bf1b6";

const PRODUCT_ID =
  "d821c076-7aec-4ac4-a0bc-1693f31e2737";

// --------------------------------------------------
// TEST FIXTURE
// --------------------------------------------------

async function createTestBatch({ label, quantity }) {
  const suffix = randomBytes(5).toString("hex").toUpperCase();

  return prisma.productBatch.create({
    data: {
      productId: PRODUCT_ID,
      batchNumber: `OPENING-${label}-${suffix}`,
      status: "ACTIVE",
      purchasePrice: "5.400000",
      sellingPrice: "8.00",
      quantityReceived: quantity,
      remainingQuantity: quantity,
      expiryDate: new Date("2028-12-31T00:00:00.000Z"),
    },
  });
}

// --------------------------------------------------
// OPENING BALANCE INITIALIZATION
// --------------------------------------------------

test(
  "initializes legacy batches once without changing inventory quantities",
  async () => {
    const positiveBatch = await createTestBatch({
      label: "POSITIVE",
      quantity: "20.000",
    });

    const zeroBatch = await createTestBatch({
      label: "ZERO",
      quantity: "0.000",
    });

    const testBatchIds = [
      positiveBatch.id,
      zeroBatch.id,
    ];

    let eligibleBatchIds = [];

    try {
      // Capture all batches without movement history.
      // The initializer processes every eligible batch.
      const batchesWithoutMovements =
        await prisma.productBatch.findMany({
          where: {
            stockMovements: {
              none: {},
            },
          },
          orderBy: {
            id: "asc",
          },
          select: {
            id: true,
            productId: true,
            remainingQuantity: true,
            purchasePrice: true,
          },
        });

      const eligibleBatches = batchesWithoutMovements.filter(
        (batch) => Number(batch.remainingQuantity) > 0
      );

      eligibleBatchIds = eligibleBatches.map(
        (batch) => batch.id
      );

      const zeroQuantityBatches = batchesWithoutMovements.filter(
        (batch) => Number(batch.remainingQuantity) === 0
      );

      assert.ok(
        eligibleBatches.some(
          (batch) => batch.id === positiveBatch.id
        ),
        "The temporary positive-quantity batch must be eligible."
      );

      assert.ok(
        zeroQuantityBatches.some(
          (batch) => batch.id === zeroBatch.id
        ),
        "The temporary zero-quantity batch must be eligible for skipping."
      );

      // Count opening balances that already exist before this test.
      const existingOpeningBalanceCount =
        await prisma.stockMovement.count({
          where: {
            movementType: "OPENING_BALANCE",
          },
        });

      // --------------------------------------------------
      // FIRST INITIALIZATION
      // --------------------------------------------------

      const result =
        await openingBalanceService.initializeOpeningBalances(
          MANAGER_ID
        );

      assert.equal(
        result.initializedCount,
        eligibleBatches.length
      );

      assert.equal(
        result.skippedZeroQuantityCount,
        zeroQuantityBatches.length
      );

      // Existing opening balances from earlier initialization
      // are counted by the service.
      assert.equal(
        result.alreadyInitializedCount,
        existingOpeningBalanceCount
      );

      assert.equal(
        result.initializedAt instanceof Date,
        true
      );

      // --------------------------------------------------
      // VERIFY OPENING BALANCE MOVEMENTS
      // --------------------------------------------------

      for (const batch of eligibleBatches) {
        const movement =
          await prisma.stockMovement.findFirst({
            where: {
              productBatchId: batch.id,
              movementType: "OPENING_BALANCE",
            },
          });

        assert.ok(
          movement,
          `Opening balance missing for batch ${batch.id}`
        );

        assert.equal(movement.productId, batch.productId);
        assert.equal(movement.productBatchId, batch.id);

        assert.equal(
          Number(movement.quantityBefore),
          0
        );

        assert.equal(
          Number(movement.quantityDelta),
          Number(batch.remainingQuantity)
        );

        assert.equal(
          Number(movement.quantityAfter),
          Number(batch.remainingQuantity)
        );

        assert.equal(
          Number(movement.unitCostSnapshot),
          Number(batch.purchasePrice)
        );

        assert.equal(
          movement.referenceType,
          "OPENING_BALANCE"
        );

        assert.equal(
          movement.referenceId,
          batch.id
        );

        assert.equal(
          movement.createdById,
          MANAGER_ID
        );

        assert.equal(
          movement.reason,
          "Opening stock balance recorded during stock movement ledger initialization."
        );

        assert.equal(
          movement.occurredAt.getTime(),
          result.initializedAt.getTime()
        );

        // Opening balance must never modify actual inventory.
        const savedBatch =
          await prisma.productBatch.findUnique({
            where: {
              id: batch.id,
            },
            select: {
              remainingQuantity: true,
            },
          });

        assert.equal(
          Number(savedBatch.remainingQuantity),
          Number(batch.remainingQuantity)
        );
      }

      // --------------------------------------------------
      // VERIFY ZERO-QUANTITY BATCH
      // --------------------------------------------------

      const zeroBatchMovement =
        await prisma.stockMovement.findFirst({
          where: {
            productBatchId: zeroBatch.id,
            movementType: "OPENING_BALANCE",
          },
        });

      assert.equal(zeroBatchMovement, null);

      // --------------------------------------------------
      // SECOND INITIALIZATION — IDEMPOTENCY
      // --------------------------------------------------

      const secondResult =
        await openingBalanceService.initializeOpeningBalances(
          MANAGER_ID
        );

      assert.equal(secondResult.initializedCount, 0);

      assert.equal(
        secondResult.alreadyInitializedCount,
        existingOpeningBalanceCount + eligibleBatches.length
      );

      const finalOpeningBalanceCount =
        await prisma.stockMovement.count({
          where: {
            movementType: "OPENING_BALANCE",
          },
        });

      assert.equal(
        finalOpeningBalanceCount,
        existingOpeningBalanceCount + eligibleBatches.length
      );

      console.log(
        `Opening balances initialized: ${result.initializedCount}`
      );

      console.log(
        `Zero-quantity batches skipped: ${result.skippedZeroQuantityCount}`
      );

      console.log(
        "Inventory quantities remained unchanged."
      );

      console.log(
        "Repeated initialization correctly created no duplicates."
      );
    } finally {
      // --------------------------------------------------
      // CLEANUP
      // --------------------------------------------------

      // Remove only opening movements created during this test
      // for batches that were eligible before initialization.
      await prisma.stockMovement.deleteMany({
        where: {
          productBatchId: {
            in: eligibleBatchIds,
          },
          movementType: "OPENING_BALANCE",
        },
      });

      // Remove temporary batches after their movements.
      await prisma.productBatch.deleteMany({
        where: {
          id: {
            in: testBatchIds,
          },
        },
      });
    }
  }
);


import * as stockReceiptRepository from "./stock-receipt.repository.js";

// --------------------------------------------------
// LOCK ALL EXISTING BATCHES
// --------------------------------------------------

export const lockAllProductBatches = async (db) => {
  await db.$queryRaw`
    SELECT id
    FROM "ProductBatch"
    ORDER BY id
    FOR UPDATE
  `;
};

// --------------------------------------------------
// FIND BATCHES AND THEIR MOVEMENT HISTORY
// --------------------------------------------------

export const findAllBatchesForOpeningBalance = async (db) => {
  return db.productBatch.findMany({
    orderBy: {
      id: "asc",
    },
    select: {
      id: true,
      productId: true,
      remainingQuantity: true,
      purchasePrice: true,
      stockMovements: {
        select: {
          id: true,
          movementType: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// CREATE OPENING-BALANCE MOVEMENT
// --------------------------------------------------

export const createOpeningBalanceMovement = async (
  movementData,
  db
) => {
  return db.stockMovement.create({
    data: {
      productId: movementData.productId,
      productBatchId: movementData.productBatchId,

      movementType: "OPENING_BALANCE",

      quantityDelta: movementData.quantity,
      quantityBefore: "0.000",
      quantityAfter: movementData.quantity,

      unitCostSnapshot: movementData.unitCostSnapshot,

      referenceType: "OPENING_BALANCE",
      referenceId: movementData.productBatchId,

      reason:
        "Opening stock balance recorded during stock movement ledger initialization.",

      notes: null,

      createdById: movementData.createdById,
      occurredAt: movementData.occurredAt,
    },
  });
};

// Reuse the existing Serializable transaction implementation.
export const runTransaction = stockReceiptRepository.runTransaction;

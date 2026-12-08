
import * as openingBalanceRepository from "./opening-balance.repository.js";
import AppError from "../../utils/appError.js";
import { toScaledInteger } from "./stock-receipt.calculations.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await openingBalanceRepository.runTransaction(
        callback
      );
    } catch (error) {
      const isSerializationConflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.meta?.driverAdapterError?.name ===
          "TransactionWriteConflict" ||
        /could not serialize access due to concurrent update/i.test(
          error.message || ""
        );

      if (!isSerializationConflict || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// INITIALIZE OPENING BALANCES
// --------------------------------------------------

export const initializeOpeningBalances = async (createdById) => {
  if (!createdById) {
    throw new AppError(
      "An authenticated manager is required to initialize opening balances.",
      401
    );
  }

  return runTransactionWithRetry(async (tx) => {
    // Prevent concurrent operations from changing existing batches
    // while their opening balances are being captured.
    await openingBalanceRepository.lockAllProductBatches(tx);

    const batches =
      await openingBalanceRepository.findAllBatchesForOpeningBalance(
        tx
      );

    const initializedAt = new Date();

    let initializedCount = 0;
    let skippedZeroQuantityCount = 0;
    let alreadyInitializedCount = 0;
    let skippedExistingMovementCount = 0;

    for (const batch of batches) {
      const existingMovements = batch.stockMovements;

      // Never create an opening balance for a batch
      // that already has any movement history.
      if (existingMovements.length > 0) {
        const alreadyHasOpeningBalance =
          existingMovements.some(
            (movement) =>
              movement.movementType === "OPENING_BALANCE"
          );

        if (alreadyHasOpeningBalance) {
          alreadyInitializedCount++;
        } else {
          skippedExistingMovementCount++;
        }

        continue;
      }

      const quantity = batch.remainingQuantity.toString();

      // Zero quantity cannot be recorded because the ledger
      // intentionally prohibits zero-value movements.
      if (toScaledInteger(quantity, 3) <= 0n) {
        skippedZeroQuantityCount++;
        continue;
      }

      await openingBalanceRepository.createOpeningBalanceMovement(
        {
          productId: batch.productId,
          productBatchId: batch.id,
          quantity,
          unitCostSnapshot: batch.purchasePrice.toString(),
          createdById,
          occurredAt: initializedAt,
        },
        tx
      );

      initializedCount++;
    }

    return {
      initializedAt,
      totalBatches: batches.length,
      initializedCount,
      alreadyInitializedCount,
      skippedExistingMovementCount,
      skippedZeroQuantityCount,
    };
  });
};

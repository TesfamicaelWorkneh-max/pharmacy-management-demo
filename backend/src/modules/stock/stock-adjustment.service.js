
import { randomBytes } from "node:crypto";

import * as stockAdjustmentRepository from "./stock-adjustment.repository.js";
import AppError from "../../utils/appError.js";

import {
  toScaledInteger,
  fromScaledInteger,
  validateDecimalIntegerDigits,
} from "./stock-receipt.calculations.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await stockAdjustmentRepository.runTransaction(callback);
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
// DATE AND NUMBER HELPERS
// --------------------------------------------------

const getAddisDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const generateAdjustmentNumber = () => {
  const date = getAddisDateString().replaceAll("-", "");
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `SA-${date}-${random}`;
};

// --------------------------------------------------
// DECIMAL HELPERS
// --------------------------------------------------

const formatQuantity = (value) => {
  return fromScaledInteger(value, 3);
};

const getQuantityDifference = (countedQuantity, currentQuantity) => {
  const counted = toScaledInteger(countedQuantity, 3);
  const current = toScaledInteger(currentQuantity, 3);

  const difference = counted - current;

  return {
    counted,
    current,
    difference,
    formattedDifference:
      difference < 0n
        ? `-${formatQuantity(-difference)}`
        : formatQuantity(difference),
  };
};

// --------------------------------------------------
// BATCH VALIDATION
// --------------------------------------------------

const validateAdjustmentBatches = async (items, db) => {
  const batchIds = items.map((item) => item.productBatchId);

  const batches =
    await stockAdjustmentRepository.findProductBatchesByIds(
      batchIds,
      db
    );

  const batchesById = new Map(
    batches.map((batch) => [batch.id, batch])
  );

  for (const item of items) {
    const batch = batchesById.get(item.productBatchId);

    if (!batch) {
      throw new AppError(
        `Product batch "${item.productBatchId}" was not found.`,
        404
      );
    }

    if (batch.productId !== item.productId) {
      throw new AppError(
        "The selected batch does not belong to the specified product.",
        400
      );
    }

    validateDecimalIntegerDigits(
      item.countedQuantity,
      11,
      "Counted quantity"
    );
  }

  return batches;
};

// --------------------------------------------------
// GET ADJUSTMENTS
// --------------------------------------------------

export const getAllStockAdjustments = async () => {
  return stockAdjustmentRepository.findAllStockAdjustments();
};

export const getStockAdjustmentById = async (adjustmentId) => {
  const adjustment =
    await stockAdjustmentRepository.findStockAdjustmentById(
      adjustmentId
    );

  if (!adjustment) {
    throw new AppError("Stock adjustment not found.", 404);
  }

  return adjustment;
};

// --------------------------------------------------
// CREATE DRAFT ADJUSTMENT
// --------------------------------------------------

export const createStockAdjustment = async (
  adjustmentData,
  createdById
) => {
  if (!createdById) {
    throw new AppError(
      "An authenticated manager is required to create a stock adjustment.",
      401
    );
  }

  const createdAdjustment = await runTransactionWithRetry(
    async (tx) => {
      await validateAdjustmentBatches(adjustmentData.items, tx);

      return stockAdjustmentRepository.createStockAdjustment(
        {
          adjustmentNumber: generateAdjustmentNumber(),
          reason: adjustmentData.reason,
          notes: adjustmentData.notes,
          createdById,
          items: adjustmentData.items,
        },
        tx
      );
    }
  );

  return stockAdjustmentRepository.findStockAdjustmentById(
    createdAdjustment.id
  );
};

// --------------------------------------------------
// UPDATE DRAFT ADJUSTMENT
// --------------------------------------------------

export const updateStockAdjustment = async (
  adjustmentId,
  adjustmentData
) => {
  return runTransactionWithRetry(async (tx) => {
    await stockAdjustmentRepository.lockStockAdjustment(
      adjustmentId,
      tx
    );

    const existingAdjustment =
      await stockAdjustmentRepository.findStockAdjustmentById(
        adjustmentId,
        tx
      );

    if (!existingAdjustment) {
      throw new AppError("Stock adjustment not found.", 404);
    }

    if (existingAdjustment.status !== "DRAFT") {
      throw new AppError(
        "Posted stock adjustments cannot be modified.",
        409
      );
    }

    await validateAdjustmentBatches(adjustmentData.items, tx);

    await stockAdjustmentRepository.updateStockAdjustment(
      adjustmentId,
      adjustmentData,
      tx
    );

    return stockAdjustmentRepository.findStockAdjustmentById(
      adjustmentId,
      tx
    );
  });
};

// --------------------------------------------------
// POST STOCK ADJUSTMENT
// --------------------------------------------------

export const postStockAdjustment = async (
  adjustmentId,
  postedById
) => {
  if (!postedById) {
    throw new AppError(
      "An authenticated manager is required to post a stock adjustment.",
      401
    );
  }

  const postedAt = new Date();

  await runTransactionWithRetry(async (tx) => {
    // Prevent concurrent posting or draft modification.
    await stockAdjustmentRepository.lockStockAdjustment(
      adjustmentId,
      tx
    );

    const adjustment =
      await stockAdjustmentRepository.findStockAdjustmentById(
        adjustmentId,
        tx
      );

    if (!adjustment) {
      throw new AppError("Stock adjustment not found.", 404);
    }

    if (adjustment.status !== "DRAFT") {
      throw new AppError(
        "This stock adjustment has already been posted.",
        409
      );
    }

    if (!adjustment.items.length) {
      throw new AppError(
        "Cannot post a stock adjustment without items.",
        400
      );
    }

    const batchIds = adjustment.items.map(
      (item) => item.productBatchId
    );

    // Lock all affected batches in stable order.
    await stockAdjustmentRepository.lockProductBatches(
      batchIds,
      tx
    );

    // Read quantities only after acquiring the locks.
    const batches =
      await stockAdjustmentRepository.findProductBatchesByIds(
        batchIds,
        tx
      );

    const batchesById = new Map(
      batches.map((batch) => [batch.id, batch])
    );

    // --------------------------------------------------
    // APPLY EACH PHYSICAL COUNT
    // --------------------------------------------------

    const orderedItems = [...adjustment.items].sort((a, b) =>
      a.productBatchId.localeCompare(b.productBatchId)
    );

    for (const item of orderedItems) {
      const batch = batchesById.get(item.productBatchId);

      if (!batch) {
        throw new AppError(
          `Product batch "${item.productBatchId}" was not found.`,
          404
        );
      }

      if (batch.productId !== item.productId) {
        throw new AppError(
          "The adjustment item does not match its product batch.",
          409
        );
      }

      const calculation = getQuantityDifference(
        item.countedQuantity.toString(),
        batch.remainingQuantity.toString()
      );

      validateDecimalIntegerDigits(
        item.countedQuantity,
        11,
        "Counted quantity"
      );

      const quantityBefore = formatQuantity(
        calculation.current
      );

      const quantityAfter = formatQuantity(
        calculation.counted
      );

      const quantityDelta = calculation.formattedDifference;

      // Save the actual before-quantity and calculated difference.
      await stockAdjustmentRepository.updateStockAdjustmentItemPostingData(
        item.id,
        {
          quantityBefore,
          quantityDelta,
        },
        tx
      );

      // A zero difference is a valid physical count.
      // It must not create a zero-value stock movement.
      if (calculation.difference === 0n) {
        continue;
      }

      const movementType =
        calculation.difference > 0n
          ? "ADJUSTMENT_IN"
          : "ADJUSTMENT_OUT";

      // Update the batch's physical stock quantity.
      await stockAdjustmentRepository.updateBatchQuantity(
        batch.id,
        quantityAfter,
        tx
      );

      // Record the corresponding immutable ledger movement.
      await stockAdjustmentRepository.createStockMovement(
        {
          productId: batch.productId,
          productBatchId: batch.id,

          movementType,

          quantityDelta,
          quantityBefore,
          quantityAfter,

          unitCostSnapshot: batch.purchasePrice.toString(),

          referenceId: item.id,

          reason: adjustment.reason,
          notes: item.notes ?? adjustment.notes,

          createdById: postedById,
          occurredAt: postedAt,
        },
        tx
      );
    }

    // Mark posted only after all stock updates and ledger
    // entries have succeeded.
    await stockAdjustmentRepository.markStockAdjustmentPosted(
      adjustmentId,
      postedById,
      postedAt,
      tx
    );
  });

  return stockAdjustmentRepository.findStockAdjustmentById(
    adjustmentId
  );
};


import { randomBytes } from "node:crypto";

import * as stockWriteOffRepository from "./stock-write-off.repository.js";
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
      return await stockWriteOffRepository.runTransaction(callback);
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

const generateWriteOffNumber = () => {
  const date = getAddisDateString().replaceAll("-", "");
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `SWO-${date}-${random}`;
};

// --------------------------------------------------
// DECIMAL HELPERS
// --------------------------------------------------

const formatQuantity = (value) => {
  return fromScaledInteger(value, 3);
};

const calculateWriteOffQuantities = (
  writeOffQuantity,
  currentQuantity
) => {
  const requested = toScaledInteger(writeOffQuantity, 3);
  const current = toScaledInteger(currentQuantity, 3);

  if (requested <= 0n) {
    throw new AppError(
      "Write-off quantity must be greater than zero.",
      400
    );
  }

  if (requested > current) {
    throw new AppError(
      `Insufficient stock. Requested write-off quantity is ${formatQuantity(
        requested
      )}, but only ${formatQuantity(current)} is available.`,
      409
    );
  }

  const after = current - requested;

  return {
    requested,
    current,
    after,
    quantityBefore: formatQuantity(current),
    quantityAfter: formatQuantity(after),
    quantityDelta: `-${formatQuantity(requested)}`,
  };
};

// --------------------------------------------------
// BATCH VALIDATION
// --------------------------------------------------

const validateWriteOffBatches = async (items, db) => {
  const batchIds = items.map((item) => item.productBatchId);

  const batches =
    await stockWriteOffRepository.findProductBatchesByIds(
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
      item.writeOffQuantity,
      11,
      "Write-off quantity"
    );

    const quantity = toScaledInteger(
      item.writeOffQuantity,
      3
    );

    if (quantity <= 0n) {
      throw new AppError(
        "Write-off quantity must be greater than zero.",
        400
      );
    }
  }

  return batches;
};

// --------------------------------------------------
// GET WRITE-OFFS
// --------------------------------------------------

export const getAllStockWriteOffs = async () => {
  return stockWriteOffRepository.findAllStockWriteOffs();
};

export const getStockWriteOffById = async (writeOffId) => {
  const writeOff =
    await stockWriteOffRepository.findStockWriteOffById(
      writeOffId
    );

  if (!writeOff) {
    throw new AppError("Stock write-off not found.", 404);
  }

  return writeOff;
};

// --------------------------------------------------
// CREATE DRAFT WRITE-OFF
// --------------------------------------------------

export const createStockWriteOff = async (
  writeOffData,
  createdById
) => {
  if (!createdById) {
    throw new AppError(
      "An authenticated manager is required to create a stock write-off.",
      401
    );
  }

  const createdWriteOff = await runTransactionWithRetry(
    async (tx) => {
      await validateWriteOffBatches(writeOffData.items, tx);

      return stockWriteOffRepository.createStockWriteOff(
        {
          writeOffNumber: generateWriteOffNumber(),
          reason: writeOffData.reason,
          notes: writeOffData.notes,
          createdById,
          items: writeOffData.items,
        },
        tx
      );
    }
  );

  return stockWriteOffRepository.findStockWriteOffById(
    createdWriteOff.id
  );
};

// --------------------------------------------------
// UPDATE DRAFT WRITE-OFF
// --------------------------------------------------

export const updateStockWriteOff = async (
  writeOffId,
  writeOffData
) => {
  return runTransactionWithRetry(async (tx) => {
    // Prevent concurrent posting or draft modification.
    await stockWriteOffRepository.lockStockWriteOff(
      writeOffId,
      tx
    );

    const existingWriteOff =
      await stockWriteOffRepository.findStockWriteOffById(
        writeOffId,
        tx
      );

    if (!existingWriteOff) {
      throw new AppError("Stock write-off not found.", 404);
    }

    if (existingWriteOff.status !== "DRAFT") {
      throw new AppError(
        "Posted stock write-offs cannot be modified.",
        409
      );
    }

    await validateWriteOffBatches(writeOffData.items, tx);

    await stockWriteOffRepository.updateStockWriteOff(
      writeOffId,
      writeOffData,
      tx
    );

    return stockWriteOffRepository.findStockWriteOffById(
      writeOffId,
      tx
    );
  });
};

// --------------------------------------------------
// POST STOCK WRITE-OFF
// --------------------------------------------------

export const postStockWriteOff = async (
  writeOffId,
  postedById
) => {
  if (!postedById) {
    throw new AppError(
      "An authenticated manager is required to post a stock write-off.",
      401
    );
  }

  const postedAt = new Date();

  await runTransactionWithRetry(async (tx) => {
    // --------------------------------------------------
    // LOCK AND VALIDATE DOCUMENT
    // --------------------------------------------------

    // Prevent concurrent posting or draft modification.
    await stockWriteOffRepository.lockStockWriteOff(
      writeOffId,
      tx
    );

    const writeOff =
      await stockWriteOffRepository.findStockWriteOffById(
        writeOffId,
        tx
      );

    if (!writeOff) {
      throw new AppError("Stock write-off not found.", 404);
    }

    if (writeOff.status !== "DRAFT") {
      throw new AppError(
        "This stock write-off has already been posted.",
        409
      );
    }

    if (!writeOff.items.length) {
      throw new AppError(
        "Cannot post a stock write-off without items.",
        400
      );
    }

    // --------------------------------------------------
    // LOCK AFFECTED BATCHES
    // --------------------------------------------------

    const batchIds = writeOff.items.map(
      (item) => item.productBatchId
    );

    // Lock all batches in stable order to reduce deadlocks.
    await stockWriteOffRepository.lockProductBatches(
      batchIds,
      tx
    );

    // Read current quantities only after acquiring locks.
    const batches =
      await stockWriteOffRepository.findProductBatchesByIds(
        batchIds,
        tx
      );

    const batchesById = new Map(
      batches.map((batch) => [batch.id, batch])
    );

    // Process items in stable batch order.
    const orderedItems = [...writeOff.items].sort((a, b) =>
      a.productBatchId.localeCompare(b.productBatchId)
    );

    // --------------------------------------------------
    // APPLY WRITE-OFF QUANTITIES
    // --------------------------------------------------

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
          "The write-off item does not match its product batch.",
          409
        );
      }

      validateDecimalIntegerDigits(
        item.writeOffQuantity,
        11,
        "Write-off quantity"
      );

      const calculation = calculateWriteOffQuantities(
        item.writeOffQuantity.toString(),
        batch.remainingQuantity.toString()
      );

      // Save the actual before and after quantities.
      await stockWriteOffRepository.updateStockWriteOffItemPostingData(
        item.id,
        {
          quantityBefore: calculation.quantityBefore,
          quantityAfter: calculation.quantityAfter,
        },
        tx
      );

      // Deduct stock from the batch.
      await stockWriteOffRepository.updateBatchQuantity(
        batch.id,
        calculation.quantityAfter,
        tx
      );

      // Record the corresponding immutable stock movement.
      await stockWriteOffRepository.createStockMovement(
        {
          productId: batch.productId,
          productBatchId: batch.id,

          quantityDelta: calculation.quantityDelta,
          quantityBefore: calculation.quantityBefore,
          quantityAfter: calculation.quantityAfter,

          unitCostSnapshot: batch.purchasePrice.toString(),

          referenceId: item.id,

          reason: writeOff.reason,
          notes: item.notes ?? writeOff.notes,

          createdById: postedById,
          occurredAt: postedAt,
        },
        tx
      );
    }

    // --------------------------------------------------
    // MARK DOCUMENT AS POSTED
    // --------------------------------------------------

    // This happens only after every stock deduction and
    // ledger entry has succeeded.
    await stockWriteOffRepository.markStockWriteOffPosted(
      writeOffId,
      postedById,
      postedAt,
      tx
    );
  });

  return stockWriteOffRepository.findStockWriteOffById(
    writeOffId
  );
};

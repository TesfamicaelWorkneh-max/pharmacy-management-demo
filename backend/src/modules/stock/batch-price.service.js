
import * as batchPriceRepository from "./batch-price.repository.js";

import AppError from "../../utils/appError.js";

// --------------------------------------------------
// DECIMAL COMPARISON
// Avoid floating-point comparison for monetary values.
// --------------------------------------------------

const toCents = (value) => {
  const [integerPart, decimalPart = ""] = String(value).split(".");

  return (
    BigInt(integerPart) * 100n +
    BigInt(decimalPart.padEnd(2, "0"))
  );
};

// --------------------------------------------------
// UPDATE BATCH SELLING PRICES
// --------------------------------------------------

export const updateBatchPrices = async (
  batchId,
  data,
  manager
) => {
  if (!manager?.id || manager.role !== "MANAGER") {
    throw new AppError(
      "Only an authenticated manager can update batch selling prices.",
      403
    );
  }

  const { reason = null, unitPrices } = data;

  return batchPriceRepository.runTransaction(async (tx) => {
    // ------------------------------------------------
    // 1. LOCK BATCH
    // ------------------------------------------------

    const locked = await batchPriceRepository.lockProductBatch(
      batchId,
      tx
    );

    if (!locked) {
      throw new AppError("Product batch not found.", 404);
    }

    // ------------------------------------------------
    // 2. LOAD AND VALIDATE BATCH
    // ------------------------------------------------

    const batch =
      await batchPriceRepository.findBatchForPriceUpdate(
        batchId,
        tx
      );

    if (!batch) {
      throw new AppError("Product batch not found.", 404);
    }

    if (batch.status !== "ACTIVE") {
      throw new AppError(
        "Only active batches can have their selling prices updated.",
        400
      );
    }

    // ------------------------------------------------
    // 3. LOAD REQUESTED PRODUCT UNITS
    // ------------------------------------------------

    const productUnitIds = unitPrices.map(
      (item) => item.productUnitId
    );

    const units =
      await batchPriceRepository.findProductUnitsForPriceUpdate(
        {
          productId: batch.productId,
          productUnitIds,
        },
        tx
      );

    if (units.length !== productUnitIds.length) {
      throw new AppError(
        "One or more units do not belong to this product or are inactive or not sellable.",
        400
      );
    }

    const unitsById = new Map(
      units.map((unit) => [unit.id, unit])
    );

    // ------------------------------------------------
    // 4. LOAD EXISTING BATCH PRICES
    // ------------------------------------------------

    const existingPrices =
      await batchPriceRepository.findBatchUnitPrices(
        {
          productBatchId: batchId,
          productUnitIds,
        },
        tx
      );

    if (existingPrices.length !== productUnitIds.length) {
      throw new AppError(
        "One or more selling prices do not exist for this batch.",
        400
      );
    }

    const existingPricesByUnitId = new Map(
      existingPrices.map((price) => [
        price.productUnitId,
        price,
      ])
    );

    // ------------------------------------------------
    // 5. PREPARE PRICE CHANGES
    // ------------------------------------------------

    const changes = [];

    for (const item of unitPrices) {
      const unit = unitsById.get(item.productUnitId);

      const existingPrice = existingPricesByUnitId.get(
        item.productUnitId
      );

      if (!unit || !existingPrice) {
        throw new AppError(
          "Unable to verify an existing batch selling price.",
          400
        );
      }

      const oldPrice = existingPrice.sellingPrice;
      const newPrice = item.sellingPrice;

      // Skip unchanged prices.
      if (toCents(oldPrice) === toCents(newPrice)) {
        continue;
      }

      changes.push({
        productUnitId: unit.id,
        productUnit: unit,

        oldSellingPrice: oldPrice,
        newSellingPrice: newPrice,
      });
    }

  if (changes.length === 0) {
  return {
    batch: {
      id: batch.id,
      batchNumber: batch.batchNumber,
      productId: batch.productId,
      productName: batch.product.name,
      sku: batch.product.sku,
      status: batch.status,
      sellingPrice: batch.sellingPrice.toString(),
    },
    updatedCount: 0,
    prices: [],
    message: "All submitted selling prices are already up to date.",
  };
}

    // ------------------------------------------------
    // 6. UPDATE PRICES AND CREATE AUDIT RECORDS
    // ------------------------------------------------

    const updatedPrices = [];

    for (const change of changes) {
      const updatedPrice =
        await batchPriceRepository.updateBatchUnitPrice(
          {
            productBatchId: batchId,
            productUnitId: change.productUnitId,
            sellingPrice: change.newSellingPrice,
          },
          tx
        );

      const audit =
        await batchPriceRepository.createBatchPriceChange(
          {
            productBatchId: batchId,
            productUnitId: change.productUnitId,
            productId: batch.productId,

            oldSellingPrice: change.oldSellingPrice,
            newSellingPrice: change.newSellingPrice,

           reason: reason?.trim() || null,
            changedById: manager.id,
          },
          tx
        );

      updatedPrices.push({
        productUnit: {
          id: change.productUnit.id,
          name: change.productUnit.name,
          abbreviation: change.productUnit.abbreviation,
          isBaseUnit: change.productUnit.isBaseUnit,
        },

        oldSellingPrice: change.oldSellingPrice.toString(),
        newSellingPrice: updatedPrice.sellingPrice.toString(),

        audit,
      });
    }

    // ------------------------------------------------
    // 7. SYNCHRONIZE BASE-UNIT PRICE
    // ------------------------------------------------

    const baseUnitChange = changes.find(
      (change) => change.productUnit.isBaseUnit
    );

    let updatedBatch = null;

    if (baseUnitChange) {
      updatedBatch =
        await batchPriceRepository.updateBatchBaseSellingPrice(
          {
            batchId,
            sellingPrice: baseUnitChange.newSellingPrice,
          },
          tx
        );
    }

    // ------------------------------------------------
    // 8. RETURN RESULT
    // ------------------------------------------------

    return {
      batch: {
        id: batch.id,
        batchNumber: batch.batchNumber,
        productId: batch.productId,
        productName: batch.product.name,
        sku: batch.product.sku,
        status: batch.status,

        sellingPrice:
          updatedBatch?.sellingPrice.toString() ??
          batch.sellingPrice.toString(),
      },

      updatedCount: updatedPrices.length,

      prices: updatedPrices,
    };
  });
};

// --------------------------------------------------
// GET BATCH PRICE HISTORY
// --------------------------------------------------

export const getBatchPriceHistory = async (
  batchId,
  { page = 1, limit = 20 } = {}
) => {
  if (!Number.isInteger(page) || page < 1) {
    throw new AppError("Page must be a positive integer.", 400);
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError(
      "Limit must be between 1 and 100.",
      400
    );
  }

const batch = await batchPriceRepository.findBatchById(batchId);

  if (!batch) {
    throw new AppError("Product batch not found.", 404);
  }

  const skip = (page - 1) * limit;

  const [history, total] = await Promise.all([
    batchPriceRepository.findBatchPriceHistory({
      batchId,
      skip,
      take: limit,
    }),

    batchPriceRepository.countBatchPriceHistory(batchId),
  ]);

  return {
    batch: {
      id: batch.id,
      batchNumber: batch.batchNumber,
      productId: batch.productId,
      productName: batch.product.name,
      sku: batch.product.sku,
    },

    history,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};
// --------------------------------------------------
// GET CURRENT BATCH SELLING PRICES
// --------------------------------------------------

export const getCurrentBatchPrices = async (batchId) => {
  const batch =
    await batchPriceRepository.findBatchCurrentPrices(batchId);

  if (!batch) {
    throw new AppError("Product batch not found.", 404);
  }

  return {
    batch: {
      id: batch.id,
      productId: batch.productId,
      productName: batch.product.name,
      sku: batch.product.sku,
      batchNumber: batch.batchNumber,
      status: batch.status,
      sellingPrice: batch.sellingPrice.toString(),
    },

    unitPrices: batch.unitPrices
      .filter(
        (price) =>
          price.productUnit.isActive &&
          price.productUnit.isSellable
      )
      .map((price) => ({
        productUnitId: price.productUnitId,
        sellingPrice: price.sellingPrice.toString(),
        productUnit: price.productUnit,
      })),
  };
};
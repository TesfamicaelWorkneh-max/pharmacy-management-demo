
import { randomBytes } from "node:crypto";
import * as stockReceiptRepository from "./stock-receipt.repository.js";
import AppError from "../../utils/appError.js";
import {
  toScaledInteger,
  multiplyDecimals,
  divideDecimals,
  validateDecimalIntegerDigits,
} from "./stock-receipt.calculations.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await stockReceiptRepository.runTransaction(callback);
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
// DATE HELPERS
// --------------------------------------------------

// Get the current calendar date in Addis Ababa.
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

// A database DATE value is represented as a UTC date.
const getDateOnlyString = (date) => {
  if (!date) return null;

  return new Date(date).toISOString().slice(0, 10);
};

const validateExpiryAgainstReceivedDate = (expiryDate, receivedAt) => {
  if (!expiryDate) return;

  const expiry = getDateOnlyString(expiryDate);
  const received = getAddisDateString(receivedAt);

  if (expiry < received) {
    throw new AppError(
      "Cannot receive a product batch that was already expired on the receiving date.",
      400
    );
  }
};

const validateExpiryBeforePosting = (expiryDate) => {
  if (!expiryDate) return;

  const expiry = getDateOnlyString(expiryDate);
  const today = getAddisDateString();

  if (expiry < today) {
    throw new AppError(
      "Cannot post this receipt because one or more product batches have expired.",
      409
    );
  }
};

// --------------------------------------------------
// RECEIPT NUMBER GENERATION
// --------------------------------------------------

const generateReceiptNumber = () => {
  const date = getAddisDateString().replaceAll("-", "");
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `SR-${date}-${random}`;
};

// --------------------------------------------------
// PRODUCT LOCKING
// --------------------------------------------------

// Lock products in a consistent order to reduce deadlocks.
const lockReceiptProducts = async (items, tx) => {
  const productIds = [...new Set(items.map((item) => item.productId))].sort();

  for (const productId of productIds) {
    await stockReceiptRepository.lockProduct(productId, tx);
  }
};

// --------------------------------------------------
// RECEIPT ITEM VALIDATION
// --------------------------------------------------

const validateReceiptItem = async (
  item,
  db,
  receivedAt,
  { useExistingConversion = false } = {}
) => {
  const product = await stockReceiptRepository.findProductStatusById(
    item.productId,
    db
  );

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  if (!product.isActive) {
    throw new AppError(
      `Cannot receive stock for inactive product "${product.name}".`,
      409
    );
  }

  const units = await stockReceiptRepository.findProductUnits(
    item.productId,
    db
  );

  const purchaseUnit = units.find(
    (unit) => unit.id === item.purchaseUnitId
  );

  if (!purchaseUnit) {
    throw new AppError(
      "The selected purchase unit does not belong to this product.",
      400
    );
  }

  if (!purchaseUnit.isActive) {
    throw new AppError(
      "Cannot receive stock using an inactive purchase unit.",
      409
    );
  }

  if (!purchaseUnit.isPurchasable) {
    throw new AppError(
      "The selected product unit is not configured for purchasing.",
      409
    );
  }

  const baseUnits = units.filter((unit) => unit.isBaseUnit);

  if (baseUnits.length !== 1) {
    throw new AppError(
      "This product must have exactly one configured base unit.",
      409
    );
  }

  const baseUnit = baseUnits[0];

  if (!baseUnit.isActive || !baseUnit.isSellable) {
    throw new AppError(
      "The product's base unit must be active and sellable.",
      409
    );
  }

  const requestedUnitIds = item.unitPrices.map(
    (unitPrice) => unitPrice.productUnitId
  );

  const sellingUnits = [];

  for (const unitId of requestedUnitIds) {
    const unit = units.find((candidate) => candidate.id === unitId);

    if (!unit) {
      throw new AppError(
        "A selling-price unit does not belong to this product.",
        400
      );
    }

    if (!unit.isActive) {
      throw new AppError(
        "Cannot set a selling price for an inactive product unit.",
        409
      );
    }

    if (!unit.isSellable) {
      throw new AppError(
        "A selected product unit is not configured for selling.",
        409
      );
    }

    sellingUnits.push(unit);
  }

  // Every receipt item must contain exactly one base-unit price.
  const baseUnitPriceCount = sellingUnits.filter(
    (unit) => unit.isBaseUnit
  ).length;

  if (baseUnitPriceCount !== 1) {
    throw new AppError(
      "Each receipt item must include exactly one selling price for its base unit.",
      400
    );
  }

  validateExpiryAgainstReceivedDate(item.expiryDate, receivedAt);

  const conversion = useExistingConversion
    ? item.purchaseUnitConversion
    : String(purchaseUnit.conversionToBaseUnit);

  // Validate the conversion factor without floating-point arithmetic.
  const conversionValue = toScaledInteger(conversion, 6);

  if (conversionValue <= 0n) {
    throw new AppError(
      "The purchase unit has an invalid conversion factor.",
      409
    );
  }

  return {
    ...item,
    purchaseUnitConversion: conversion,
    baseUnit,
    purchaseUnit,
  };
};

// Validate all items and attach their conversion snapshots.
const prepareReceiptItems = async (items, db, receivedAt) => {
  const preparedItems = [];

  for (const item of items) {
    const preparedItem = await validateReceiptItem(
      item,
      db,
      receivedAt
    );

    preparedItems.push({
      productId: item.productId,
      batchNumber: item.batchNumber,
      purchaseUnitId: item.purchaseUnitId,
      receivedQuantity: item.receivedQuantity,
      purchaseUnitConversion: preparedItem.purchaseUnitConversion,
      purchasePricePerPurchaseUnit: item.purchasePricePerPurchaseUnit,
      expiryDate: item.expiryDate,
      notes: item.notes,
      unitPrices: item.unitPrices,
    });
  }

  return preparedItems;
};

// --------------------------------------------------
// GET STOCK RECEIPTS
// --------------------------------------------------

export const getAllStockReceipts = async () => {
  return stockReceiptRepository.findAllStockReceipts();
};

export const getStockReceiptById = async (receiptId) => {
  const receipt = await stockReceiptRepository.findStockReceiptById(
    receiptId
  );

  if (!receipt) {
    throw new AppError("Stock receipt not found.", 404);
  }

  return receipt;
};

// --------------------------------------------------
// CREATE STOCK RECEIPT
// --------------------------------------------------

export const createStockReceipt = async (receiptData, createdById) => {
  const createdReceipt = await runTransactionWithRetry(async (tx) => {
    const receivedAt = receiptData.receivedAt ?? new Date();

    await lockReceiptProducts(receiptData.items, tx);

    const preparedItems = await prepareReceiptItems(
      receiptData.items,
      tx,
      receivedAt
    );

    return stockReceiptRepository.createStockReceipt(
      {
        receiptNumber: generateReceiptNumber(),
        supplierName: receiptData.supplierName,
        supplierInvoiceNumber: receiptData.supplierInvoiceNumber,
        receivedAt,
        createdById,
        items: preparedItems,
      },
      tx
    );
  });

  // Load the complete receipt after the transaction commits.
  return stockReceiptRepository.findStockReceiptById(
    createdReceipt.id
  );
};

// --------------------------------------------------
// UPDATE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const updateStockReceipt = async (receiptId, receiptData) => {
  return runTransactionWithRetry(async (tx) => {
    // Lock the receipt before checking or changing its status.
    await stockReceiptRepository.lockStockReceipt(receiptId, tx);

    // Retrieve only the fields needed for the update.
    const existingReceipt =
      await stockReceiptRepository.findStockReceiptForUpdate(
        receiptId,
        tx
      );

    if (!existingReceipt) {
      throw new AppError("Stock receipt not found.", 404);
    }

    if (existingReceipt.status !== "DRAFT") {
      throw new AppError(
        "Posted stock receipts cannot be modified.",
        409
      );
    }

    // Revalidate existing item expiries if only the receiving date changes.
    if (
      receiptData.receivedAt !== undefined &&
      receiptData.items === undefined
    ) {
      const existingItems =
        await stockReceiptRepository.findStockReceiptItemExpiryDates(
          receiptId,
          tx
        );

      for (const item of existingItems) {
        validateExpiryAgainstReceivedDate(
          item.expiryDate,
          receiptData.receivedAt
        );
      }
    }

    let preparedItems;

    if (receiptData.items !== undefined) {
      await lockReceiptProducts(receiptData.items, tx);

      const receivedAt =
        receiptData.receivedAt ?? existingReceipt.receivedAt;

      preparedItems = await prepareReceiptItems(
        receiptData.items,
        tx,
        receivedAt
      );
    }

    return stockReceiptRepository.updateDraftStockReceipt(
      receiptId,
      {
        ...receiptData,
        ...(preparedItems !== undefined && {
          items: preparedItems,
        }),
      },
      tx
    );
  });
};

// --------------------------------------------------
// POST STOCK RECEIPT
// --------------------------------------------------

export const postStockReceipt = async (receiptId, postedById) => {
  await runTransactionWithRetry(async (tx) => {
    // Lock the receipt so two requests cannot post it concurrently.
    await stockReceiptRepository.lockStockReceipt(receiptId, tx);

    // Retrieve only the receipt fields needed for posting.
    const receipt =
      await stockReceiptRepository.findStockReceiptForUpdate(
        receiptId,
        tx
      );

    if (!receipt) {
      throw new AppError("Stock receipt not found.", 404);
    }

    if (receipt.status !== "DRAFT") {
      throw new AppError(
        "This stock receipt has already been posted.",
        409
      );
    }

    // Retrieve receipt items without loading nested relations.
    const receiptItems =
      await stockReceiptRepository.findStockReceiptItemsForPosting(
        receiptId,
        tx
      );

    if (!receiptItems.length) {
      throw new AppError(
        "Cannot post a stock receipt without items.",
        400
      );
    }

    // Retrieve selling prices separately.
    const unitPrices =
      await stockReceiptRepository.findStockReceiptItemUnitPrices(
        receiptItems.map((item) => item.id),
        tx
      );

    // Attach each selling price to its corresponding receipt item.
    const unitPricesByItemId = new Map();

    for (const unitPrice of unitPrices) {
      const itemPrices =
        unitPricesByItemId.get(unitPrice.receiptItemId) ?? [];

      itemPrices.push({
        productUnitId: unitPrice.productUnitId,
        sellingPrice: unitPrice.sellingPrice,
      });

      unitPricesByItemId.set(
        unitPrice.receiptItemId,
        itemPrices
      );
    }

    const itemsWithPrices = receiptItems.map((item) => ({
      ...item,
      unitPrices: unitPricesByItemId.get(item.id) ?? [],
    }));

    await lockReceiptProducts(itemsWithPrices, tx);

    // Validate current product/unit status, while retaining
    // the historical conversion captured when the draft was made.
    const validatedItems = [];

    for (const item of itemsWithPrices) {
      const validatedItem = await validateReceiptItem(
        {
          productId: item.productId,
          batchNumber: item.batchNumber,
          purchaseUnitId: item.purchaseUnitId,
          receivedQuantity: item.receivedQuantity,
          purchaseUnitConversion: item.purchaseUnitConversion,
          purchasePricePerPurchaseUnit:
            item.purchasePricePerPurchaseUnit,
          expiryDate: item.expiryDate,
          notes: item.notes,
          unitPrices: item.unitPrices.map((unitPrice) => ({
            productUnitId: unitPrice.productUnitId,
            sellingPrice: unitPrice.sellingPrice,
          })),
        },
        tx,
        receipt.receivedAt,
        { useExistingConversion: true }
      );

      validatedItems.push({
        receiptItem: item,
        validatedItem,
      });
    }

    // Create one inventory batch for each receipt item.
    for (const { receiptItem, validatedItem } of validatedItems) {
      validateExpiryBeforePosting(receiptItem.expiryDate);

      const baseQuantity = multiplyDecimals(
        receiptItem.receivedQuantity,
        3,
        receiptItem.purchaseUnitConversion,
        6,
        3
      );

      if (toScaledInteger(baseQuantity, 3) <= 0n) {
        throw new AppError(
          "The calculated base-unit quantity must be greater than zero.",
          400
        );
      }

      validateDecimalIntegerDigits(
        baseQuantity,
        11,
        "Base-unit quantity"
      );

      const baseUnitPrice = receiptItem.unitPrices.find(
        (unitPrice) =>
          unitPrice.productUnitId === validatedItem.baseUnit.id
      );

      if (!baseUnitPrice) {
        throw new AppError(
          "The base-unit selling price is missing.",
          400
        );
      }

      // Convert purchase price per purchase unit into
      // purchase price per base unit, preserving six decimals.
      const purchasePricePerBaseUnit = divideDecimals(
        receiptItem.purchasePricePerPurchaseUnit,
        2,
        receiptItem.purchaseUnitConversion,
        6,
        6
      );

      if (toScaledInteger(purchasePricePerBaseUnit, 6) <= 0n) {
        throw new AppError(
          "The calculated purchase price per base unit must be greater than zero.",
          400
        );
      }

      // Decimal(16,6) allows 10 integer digits and 6 decimal digits.
      validateDecimalIntegerDigits(
        purchasePricePerBaseUnit,
        10,
        "Purchase price"
      );

      const batch = {
        productId: receiptItem.productId,
        stockReceiptItemId: receiptItem.id,
        batchNumber: receiptItem.batchNumber,
        status: "ACTIVE",
        purchasePrice: purchasePricePerBaseUnit,
        sellingPrice: String(baseUnitPrice.sellingPrice),
        quantityReceived: baseQuantity,
        remainingQuantity: baseQuantity,
        expiryDate: receiptItem.expiryDate,
        receivedAt: receipt.receivedAt,
        unitPrices: receiptItem.unitPrices.map((unitPrice) => ({
          productUnitId: unitPrice.productUnitId,
          sellingPrice: String(unitPrice.sellingPrice),
        })),
      };

      await stockReceiptRepository.createProductBatch(batch, tx);
    }

    // Mark the receipt as posted only after every batch
    // has been created successfully in this transaction.
    await stockReceiptRepository.markStockReceiptAsPosted(
      receiptId,
      postedById,
      new Date(),
      tx
    );
  });

  // Fetch the complete receipt only after the transaction commits.
  return stockReceiptRepository.findStockReceiptById(receiptId);
};

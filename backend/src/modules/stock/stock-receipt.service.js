
import { randomBytes } from "node:crypto";

import * as stockReceiptRepository from "./stock-receipt.repository.js";

import AppError from "../../utils/appError.js";

import {
  toScaledInteger,
  fromScaledInteger,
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

const getDateOnlyString = (date) => {
  if (!date) return null;

  return new Date(date).toISOString().slice(0, 10);
};

const validateExpiryAgainstReceivedDate = (
  expiryDate,
  receivedAt
) => {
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
// INVOICE FINANCIAL CALCULATIONS
// --------------------------------------------------

const ZERO_AMOUNT = "0.00";

const normalizeAmount = (value) => {
  if (value === undefined || value === null) {
    return ZERO_AMOUNT;
  }

  return String(value);
};

const calculateProductPurchaseTotal = (items) => {
  let total = 0n;

  for (const item of items) {
    // Each receipt line is rounded to two decimal places
    // before being added to the invoice.
    const lineTotal = multiplyDecimals(
      item.receivedQuantity,
      3,
      item.purchasePricePerPurchaseUnit,
      2,
      2
    );

    total += toScaledInteger(lineTotal, 2);
  }

  const result = fromScaledInteger(total, 2);

  validateDecimalIntegerDigits(
    result,
    14,
    "Product purchase total"
  );

  return result;
};

const calculateInvoiceTotals = ({
  productPurchaseTotal,
  vatAmount,
  transportationCost,
  otherCharges,
  discountAmount,
}) => {
  const productTotal = toScaledInteger(
    productPurchaseTotal,
    2
  );

  const vat = toScaledInteger(vatAmount, 2);
  const transportation = toScaledInteger(
    transportationCost,
    2
  );
  const other = toScaledInteger(otherCharges, 2);
  const discount = toScaledInteger(discountAmount, 2);

  const invoiceTotal =
    productTotal + vat + transportation + other - discount;

  if (invoiceTotal < 0n) {
    throw new AppError(
      "The invoice discount cannot exceed the total before discount.",
      400
    );
  }

  const result = fromScaledInteger(invoiceTotal, 2);

  validateDecimalIntegerDigits(
    result,
    14,
    "Invoice total"
  );

  return result;
};

const calculateReceiptFinancials = (items, charges = {}) => {
  const productPurchaseTotal =
    calculateProductPurchaseTotal(items);

  const vatAmount = normalizeAmount(charges.vatAmount);

  const transportationCost = normalizeAmount(
    charges.transportationCost
  );

  const otherCharges = normalizeAmount(
    charges.otherCharges
  );

  const discountAmount = normalizeAmount(
    charges.discountAmount
  );

  const invoiceTotal = calculateInvoiceTotals({
    productPurchaseTotal,
    vatAmount,
    transportationCost,
    otherCharges,
    discountAmount,
  });

  return {
    productPurchaseTotal,
    vatAmount,
    transportationCost,
    otherCharges,
    discountAmount,
    invoiceTotal,
  };
};

// --------------------------------------------------
// SUPPLIER VALIDATION
// --------------------------------------------------

const getActiveSupplier = async (supplierId, db) => {
  const supplier =
    await stockReceiptRepository.findSupplierById(
      supplierId,
      db
    );

  if (!supplier) {
    throw new AppError("Supplier not found.", 404);
  }

  if (!supplier.isActive) {
    throw new AppError(
      "Cannot create or update a stock receipt using an inactive supplier.",
      409
    );
  }

  return supplier;
};

 // --------------------------------------------------
 // SUPPLIER PAYMENT CALCULATIONS
 // --------------------------------------------------

const calculateSupplierPaymentSummary = (
  invoiceTotal,
  paidAmount
) => {
  const invoice = toScaledInteger(invoiceTotal, 2);
  const paid = toScaledInteger(paidAmount, 2);

  const outstanding = invoice - paid;

  if (outstanding < 0n) {
    throw new AppError(
      "Supplier payments exceed the invoice total.",
      500
    );
  }

  let paymentStatus = "UNPAID";

  if (paid > 0n && outstanding > 0n) {
    paymentStatus = "PARTIALLY_PAID";
  } else if (outstanding === 0n) {
    paymentStatus = "PAID";
  }

  return {
    invoiceTotal: fromScaledInteger(invoice, 2),
    paidAmount: fromScaledInteger(paid, 2),
    outstandingAmount: fromScaledInteger(outstanding, 2),
    paymentStatus,
  };
};

// --------------------------------------------------
// PRODUCT LOCKING
// --------------------------------------------------

const lockReceiptProducts = async (items, tx) => {
  const productIds = [
    ...new Set(items.map((item) => item.productId)),
  ].sort();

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
  const product =
    await stockReceiptRepository.findProductStatusById(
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

  const units =
    await stockReceiptRepository.findProductUnits(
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

  const baseUnits = units.filter(
    (unit) => unit.isBaseUnit
  );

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
    const unit = units.find(
      (candidate) => candidate.id === unitId
    );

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

  const baseUnitPriceCount = sellingUnits.filter(
    (unit) => unit.isBaseUnit
  ).length;

  if (baseUnitPriceCount !== 1) {
    throw new AppError(
      "Each receipt item must include exactly one selling price for its base unit.",
      400
    );
  }

  validateExpiryAgainstReceivedDate(
    item.expiryDate,
    receivedAt
  );

  const conversion = useExistingConversion
    ? item.purchaseUnitConversion
    : String(purchaseUnit.conversionToBaseUnit);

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

const prepareReceiptItems = async (
  items,
  db,
  receivedAt
) => {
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
      purchaseUnitConversion:
        preparedItem.purchaseUnitConversion,
      purchasePricePerPurchaseUnit:
        item.purchasePricePerPurchaseUnit,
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
  const receipt =
    await stockReceiptRepository.findStockReceiptById(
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

export const createStockReceipt = async (
  receiptData,
  createdById
) => {
  const createdReceipt = await runTransactionWithRetry(
    async (tx) => {
      const receivedAt =
        receiptData.receivedAt ?? new Date();

      // Supplier must exist and be active.
      const supplier = await getActiveSupplier(
        receiptData.supplierId,
        tx
      );

      // Lock products before validating their units.
      await lockReceiptProducts(receiptData.items, tx);

      const preparedItems = await prepareReceiptItems(
        receiptData.items,
        tx,
        receivedAt
      );

      // Calculate invoice values using exact decimal arithmetic.
      const financials = calculateReceiptFinancials(
        preparedItems,
        receiptData
      );

      return stockReceiptRepository.createStockReceipt(
        {
          receiptNumber: generateReceiptNumber(),

          supplierId: supplier.id,
          supplierName: supplier.name,

          supplierInvoiceNumber:
            receiptData.supplierInvoiceNumber,

          receivedAt,
          createdById,

          ...financials,

          items: preparedItems,
        },
        tx
      );
    }
  );

  return stockReceiptRepository.findStockReceiptById(
    createdReceipt.id
  );
};

// --------------------------------------------------
// UPDATE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const updateStockReceipt = async (
  receiptId,
  receiptData
) => {
  return runTransactionWithRetry(async (tx) => {
    await stockReceiptRepository.lockStockReceipt(
      receiptId,
      tx
    );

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

    const receivedAt =
      receiptData.receivedAt ??
      existingReceipt.receivedAt;

    // A changed supplier must be active.
    let supplierId = existingReceipt.supplierId;
    let supplierName = existingReceipt.supplierName;

    if (receiptData.supplierId !== undefined) {
      const supplier = await getActiveSupplier(
        receiptData.supplierId,
        tx
      );

      supplierId = supplier.id;
      supplierName = supplier.name;
    }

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
          receivedAt
        );
      }
    }

    let preparedItems;
    let productPurchaseTotal;

    if (receiptData.items !== undefined) {
      await lockReceiptProducts(
        receiptData.items,
        tx
      );

      preparedItems = await prepareReceiptItems(
        receiptData.items,
        tx,
        receivedAt
      );

      productPurchaseTotal =
        calculateProductPurchaseTotal(preparedItems);
    } else {
      productPurchaseTotal = String(
        existingReceipt.productPurchaseTotal
      );
    }

    const charges = {
      vatAmount:
        receiptData.vatAmount ??
        String(existingReceipt.vatAmount),

      transportationCost:
        receiptData.transportationCost ??
        String(existingReceipt.transportationCost),

      otherCharges:
        receiptData.otherCharges ??
        String(existingReceipt.otherCharges),

      discountAmount:
        receiptData.discountAmount ??
        String(existingReceipt.discountAmount),
    };

    const financials = {
      productPurchaseTotal,
      ...charges,
    };

    financials.invoiceTotal = calculateInvoiceTotals(
      financials
    );

    return stockReceiptRepository.updateDraftStockReceipt(
      receiptId,
      {
        ...(receiptData.supplierId !== undefined && {
          supplierId,
          supplierName,
        }),

        ...(receiptData.supplierInvoiceNumber !== undefined && {
          supplierInvoiceNumber:
            receiptData.supplierInvoiceNumber,
        }),

        ...(receiptData.receivedAt !== undefined && {
          receivedAt: receiptData.receivedAt,
        }),

        ...financials,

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

export const postStockReceipt = async (
  receiptId,
  postedById
) => {
  await runTransactionWithRetry(async (tx) => {
    // Lock receipt to prevent concurrent posting.
    await stockReceiptRepository.lockStockReceipt(
      receiptId,
      tx
    );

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

    // Legacy drafts may have no supplier link.
    // They must be updated with a supplier before posting.
    if (!receipt.supplierId) {
      throw new AppError(
        "Select a supplier before posting this stock receipt.",
        409
      );
    }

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

    const unitPrices =
      await stockReceiptRepository.findStockReceiptItemUnitPrices(
        receiptItems.map((item) => item.id),
        tx
      );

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
      unitPrices:
        unitPricesByItemId.get(item.id) ?? [],
    }));

    await lockReceiptProducts(
      itemsWithPrices,
      tx
    );

    // Revalidate product and unit configuration.
    const validatedItems = [];

    for (const item of itemsWithPrices) {
      const validatedItem = await validateReceiptItem(
        {
          productId: item.productId,
          batchNumber: item.batchNumber,
          purchaseUnitId: item.purchaseUnitId,
          receivedQuantity: item.receivedQuantity,
          purchaseUnitConversion:
            item.purchaseUnitConversion,
          purchasePricePerPurchaseUnit:
            item.purchasePricePerPurchaseUnit,
          expiryDate: item.expiryDate,
          notes: item.notes,

          unitPrices: item.unitPrices.map(
            (unitPrice) => ({
              productUnitId:
                unitPrice.productUnitId,
              sellingPrice: unitPrice.sellingPrice,
            })
          ),
        },
        tx,
        receipt.receivedAt,
        {
          useExistingConversion: true,
        }
      );

      validatedItems.push({
        receiptItem: item,
        validatedItem,
      });
    }

    // --------------------------------------------------
    // CREATE BATCHES AND LEDGER ENTRIES
    // --------------------------------------------------

    for (const {
      receiptItem,
      validatedItem,
    } of validatedItems) {
      validateExpiryBeforePosting(
        receiptItem.expiryDate
      );

      // Convert purchase quantity into base units.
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
          unitPrice.productUnitId ===
          validatedItem.baseUnit.id
      );

      if (!baseUnitPrice) {
        throw new AppError(
          "The base-unit selling price is missing.",
          400
        );
      }

      // Purchase cost is based ONLY on the product purchase price.
      // VAT, transportation and other invoice charges are excluded.
      const purchasePricePerBaseUnit = divideDecimals(
        receiptItem.purchasePricePerPurchaseUnit,
        2,
        receiptItem.purchaseUnitConversion,
        6,
        6
      );

      if (
        toScaledInteger(
          purchasePricePerBaseUnit,
          6
        ) <= 0n
      ) {
        throw new AppError(
          "The calculated purchase price per base unit must be greater than zero.",
          400
        );
      }

      validateDecimalIntegerDigits(
        purchasePricePerBaseUnit,
        10,
        "Purchase price"
      );

      // Create the inventory batch.
      const batch =
        await stockReceiptRepository.createProductBatch(
          {
            productId: receiptItem.productId,
            stockReceiptItemId: receiptItem.id,
            batchNumber: receiptItem.batchNumber,
            status: "ACTIVE",

            purchasePrice: purchasePricePerBaseUnit,
            sellingPrice: String(
              baseUnitPrice.sellingPrice
            ),

            quantityReceived: baseQuantity,
            remainingQuantity: baseQuantity,

            expiryDate: receiptItem.expiryDate,
            receivedAt: receipt.receivedAt,

            unitPrices: receiptItem.unitPrices.map(
              (unitPrice) => ({
                productUnitId:
                  unitPrice.productUnitId,
                sellingPrice: String(
                  unitPrice.sellingPrice
                ),
              })
            ),
          },
          tx
        );

      // Create the corresponding stock movement.
      await stockReceiptRepository.createStockMovement(
        {
          productId: receiptItem.productId,
          productBatchId: batch.id,

          movementType: "STOCK_RECEIVED",

          quantityDelta: baseQuantity,
          quantityBefore: "0.000",
          quantityAfter: baseQuantity,

          unitCostSnapshot:
            purchasePricePerBaseUnit,

          referenceType: "STOCK_RECEIPT_ITEM",
          referenceId: receiptItem.id,

          reason:
            "Stock received through a posted stock receipt.",

          notes: receiptItem.notes,

          createdById: postedById,
          occurredAt: receipt.receivedAt,
        },
        tx
      );
    }

    // Mark receipt posted after all inventory operations succeed.
    await stockReceiptRepository.markStockReceiptAsPosted(
      receiptId,
      postedById,
      new Date(),
      tx
    );
  });

  // Return the complete receipt after transaction commit.
  return stockReceiptRepository.findStockReceiptById(
    receiptId
  );
};

 // --------------------------------------------------
 // RECORD SUPPLIER PAYMENT
 // --------------------------------------------------

export const recordSupplierPayment = async (
  receiptId,
  paymentData,
  recordedById
) => {
  const payment = await runTransactionWithRetry(
    async (tx) => {
      // Lock receipt to prevent concurrent overpayments.
      await stockReceiptRepository.lockStockReceipt(
        receiptId,
        tx
      );

      const receipt =
        await stockReceiptRepository.findStockReceiptForUpdate(
          receiptId,
          tx
        );

      if (!receipt) {
        throw new AppError(
          "Stock receipt not found.",
          404
        );
      }

      if (receipt.status !== "POSTED") {
        throw new AppError(
          "Payments can only be recorded for posted stock receipts.",
          409
        );
      }

      const invoiceTotal = String(receipt.invoiceTotal);
      const requestedAmount = String(paymentData.amount);

      const totals =
        await stockReceiptRepository.getSupplierPaymentTotals(
          receiptId,
          tx
        );

      // Use exact decimal arithmetic.
      const invoiceValue = toScaledInteger(
        invoiceTotal,
        2
      );

      const paidValue = toScaledInteger(
        String(totals.paidAmount),
        2
      );

      const requestedValue = toScaledInteger(
        requestedAmount,
        2
      );

      const outstandingValue =
        invoiceValue - paidValue;

      if (outstandingValue <= 0n) {
        throw new AppError(
          "This supplier invoice has already been fully paid.",
          409
        );
      }

      if (requestedValue > outstandingValue) {
        throw new AppError(
          `Payment exceeds the outstanding balance of ${fromScaledInteger(
            outstandingValue,
            2
          )} ETB.`,
          400
        );
      }

      const paymentRecord =
        await stockReceiptRepository.createSupplierPayment(
          {
            receiptId,
            amount: requestedAmount,
            method: paymentData.method,
            referenceNumber:
              paymentData.referenceNumber ?? null,
            notes: paymentData.notes ?? null,
            paidAt: paymentData.paidAt ?? new Date(),
            recordedById,
          },
          tx
        );

      const updatedTotals =
        await stockReceiptRepository.getSupplierPaymentTotals(
          receiptId,
          tx
        );

      const summary = calculateSupplierPaymentSummary(
        invoiceTotal,
        String(updatedTotals.paidAmount)
      );

      return {
        payment: paymentRecord,
        summary,
        paymentCount: updatedTotals.paymentCount,
      };
    }
  );

  return payment;
};

// --------------------------------------------------
// GET SUPPLIER PAYMENT HISTORY
// --------------------------------------------------

export const getSupplierPayments = async (receiptId) => {
  const receipt =
    await stockReceiptRepository.findStockReceiptForUpdate(
      receiptId
    );

  if (!receipt) {
    throw new AppError(
      "Stock receipt not found.",
      404
    );
  }

  const [payments, totals] = await Promise.all([
    stockReceiptRepository.findSupplierPaymentsByReceiptId(
      receiptId
    ),

    stockReceiptRepository.getSupplierPaymentTotals(
      receiptId
    ),
  ]);

  const summary = calculateSupplierPaymentSummary(
    String(receipt.invoiceTotal),
    String(totals.paidAmount)
  );

  return {
    receiptId: receipt.id,
    receiptNumber: receipt.receiptNumber,
    supplierName: receipt.supplierName,
    ...summary,
    paymentCount: totals.paymentCount,
    payments,
  };
};

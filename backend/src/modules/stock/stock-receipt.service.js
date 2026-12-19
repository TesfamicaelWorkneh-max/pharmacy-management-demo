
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
  if (!expiryDate || !receivedAt) return;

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
    if (
      item.receivedQuantity === null ||
      item.receivedQuantity === undefined ||
      item.purchasePricePerPurchaseUnit === null ||
      item.purchasePricePerPurchaseUnit === undefined
    ) {
      throw new AppError(
        "Actual received quantities and purchase prices are required to calculate the product purchase total.",
        400
      );
    }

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
// PRODUCT AND UNIT VALIDATION
// --------------------------------------------------

const validatePurchaseRequestItem = async (
  item,
  db,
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
      `Cannot create a purchase request for inactive product "${product.name}".`,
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
      "Cannot use an inactive purchase unit.",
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

  const conversion = useExistingConversion
    ? item.purchaseUnitConversion
    : String(purchaseUnit.conversionToBaseUnit);

  if (!conversion) {
    throw new AppError(
      "The purchase unit conversion factor is missing.",
      400
    );
  }

  const conversionValue = toScaledInteger(
    conversion,
    6
  );

  if (conversionValue <= 0n) {
    throw new AppError(
      "The purchase unit has an invalid conversion factor.",
      409
    );
  }

  return {
    ...item,
    purchaseUnitConversion: String(conversion),
    baseUnit,
    purchaseUnit,
    units,
  };
};

// --------------------------------------------------
// RECEIVING VALIDATION
// --------------------------------------------------

const validateReceivingFields = async (
  item,
  db,
  receivedAt,
  options = {}
) => {
  const prepared = await validatePurchaseRequestItem(
    item,
    db,
    options
  );

  const unitPrices = item.unitPrices ?? [];

  const requestedUnitIds = unitPrices.map(
    (unitPrice) => unitPrice.productUnitId
  );

  const sellingUnits = [];

  for (const unitId of requestedUnitIds) {
    const unit = prepared.units.find(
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
      "Each received item must include exactly one selling price for its base unit.",
      400
    );
  }

  if (
    item.receivedQuantity === undefined ||
    item.receivedQuantity === null
  ) {
    throw new AppError(
      "Enter the actual received quantity for every item before completing receiving.",
      400
    );
  }

  if (toScaledInteger(item.receivedQuantity, 3) <= 0n) {
    throw new AppError(
      "Actual received quantity must be greater than zero.",
      400
    );
  }

  if (!item.batchNumber?.trim()) {
    throw new AppError(
      "A batch number is required for every received item.",
      400
    );
  }

  if (
    item.purchasePricePerPurchaseUnit === undefined ||
    item.purchasePricePerPurchaseUnit === null
  ) {
    throw new AppError(
      "Enter the purchase price for every received item.",
      400
    );
  }

  if (
    toScaledInteger(
      item.purchasePricePerPurchaseUnit,
      2
    ) <= 0n
  ) {
    throw new AppError(
      "Purchase price must be greater than zero.",
      400
    );
  }

  validateExpiryAgainstReceivedDate(
    item.expiryDate,
    receivedAt
  );

  return {
    ...prepared,
    unitPrices,
  };
};

// --------------------------------------------------
// PREPARE PURCHASE REQUEST ITEMS
// --------------------------------------------------

const preparePurchaseRequestItems = async (
  items,
  db
) => {
  const preparedItems = [];

  for (const item of items) {
    const preparedItem =
      await validatePurchaseRequestItem(item, db);

    preparedItems.push({
      productId: item.productId,

      requestedQuantity: item.requestedQuantity,

      purchaseUnitId: item.purchaseUnitId,

      purchaseUnitConversion:
        preparedItem.purchaseUnitConversion,

      receivedQuantity: null,
      batchNumber: null,
      expiryDate: null,
      purchasePricePerPurchaseUnit: null,

      notes: item.notes ?? null,

      unitPrices: [],
    });
  }

  return preparedItems;
};

// --------------------------------------------------
// PREPARE RECEIVING ITEMS
// --------------------------------------------------

const prepareReceivingItems = async (
  items,
  db,
  receivedAt
) => {
  const preparedItems = [];

  for (const item of items) {
    const preparedItem =
      await validateReceivingFields(
        item,
        db,
        receivedAt
      );

    preparedItems.push({
      productId: item.productId,

      requestedQuantity: item.requestedQuantity,

      purchaseUnitId: item.purchaseUnitId,

      purchaseUnitConversion:
        preparedItem.purchaseUnitConversion,

      receivedQuantity: item.receivedQuantity,

      batchNumber: item.batchNumber.trim(),

      expiryDate: item.expiryDate ?? null,

      purchasePricePerPurchaseUnit:
        item.purchasePricePerPurchaseUnit,

      notes: item.notes ?? null,

      unitPrices: preparedItem.unitPrices.map(
        (unitPrice) => ({
          productUnitId: unitPrice.productUnitId,
          sellingPrice: unitPrice.sellingPrice,
        })
      ),
    });
  }

  return preparedItems;
};

// --------------------------------------------------
// DETECT RECEIVING DATA
// --------------------------------------------------

const hasReceivingData = (item) => {
  return (
    item.receivedQuantity !== undefined ||
    item.batchNumber !== undefined ||
    item.expiryDate !== undefined ||
    item.purchasePricePerPurchaseUnit !== undefined ||
    item.unitPrices !== undefined
  );
};

const hasCompleteReceivingData = (items) => {
  return items.every(
    (item) =>
      item.receivedQuantity !== null &&
      item.receivedQuantity !== undefined &&
      item.batchNumber?.trim() &&
      item.expiryDate !== undefined &&
      item.expiryDate !== null &&
      item.purchasePricePerPurchaseUnit !== null &&
      item.purchasePricePerPurchaseUnit !== undefined &&
      Array.isArray(item.unitPrices) &&
      item.unitPrices.length > 0
  );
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
// CREATE STOCK RECEIPT PURCHASE REQUEST
// --------------------------------------------------

export const createStockReceipt = async (
  receiptData,
  createdById
) => {
  const createdReceipt = await runTransactionWithRetry(
    async (tx) => {
      const supplier = await getActiveSupplier(
        receiptData.supplierId,
        tx
      );

      await lockReceiptProducts(
        receiptData.items,
        tx
      );

      const preparedItems =
        await preparePurchaseRequestItems(
          receiptData.items,
          tx
        );

      // A new draft is a purchase request.
      // No actual delivery or invoice prices are recorded here.
      const financials = {
        productPurchaseTotal: ZERO_AMOUNT,
        vatAmount: ZERO_AMOUNT,
        transportationCost: ZERO_AMOUNT,
        otherCharges: ZERO_AMOUNT,
        discountAmount: ZERO_AMOUNT,
        invoiceTotal: ZERO_AMOUNT,
      };

      return stockReceiptRepository.createStockReceipt(
        {
          receiptNumber: generateReceiptNumber(),

          supplierId: supplier.id,
          supplierName: supplier.name,

          supplierInvoiceNumber: null,

          receivedAt: new Date(),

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

    const receivedAt =
      receiptData.receivedAt ??
      existingReceipt.receivedAt ??
      new Date();

    let preparedItems;
    let productPurchaseTotal = String(
      existingReceipt.productPurchaseTotal
    );

    if (receiptData.items !== undefined) {
      if (!Array.isArray(receiptData.items) || !receiptData.items.length) {
        throw new AppError(
          "A stock receipt must contain at least one item.",
          400
        );
      }

      await lockReceiptProducts(
        receiptData.items,
        tx
      );

      const receivingStarted =
        receiptData.items.some(hasReceivingData);

      if (receivingStarted) {
        preparedItems = await prepareReceivingItems(
          receiptData.items,
          tx,
          receivedAt
        );

        // Calculate product purchase total only when every
        // item has complete actual receiving information.
        if (hasCompleteReceivingData(preparedItems)) {
          productPurchaseTotal =
            calculateProductPurchaseTotal(preparedItems);
        }
      } else {
        preparedItems =
          await preparePurchaseRequestItems(
            receiptData.items,
            tx
          );
      }
    }

    // If the receiving date changes, validate any existing
    // expiry dates against the new receiving date.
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

    const charges = {
      vatAmount:
        receiptData.vatAmount ??
        String(existingReceipt.vatAmount ?? ZERO_AMOUNT),

      transportationCost:
        receiptData.transportationCost ??
        String(existingReceipt.transportationCost ?? ZERO_AMOUNT),

      otherCharges:
        receiptData.otherCharges ??
        String(existingReceipt.otherCharges ?? ZERO_AMOUNT),

      discountAmount:
        receiptData.discountAmount ??
        String(existingReceipt.discountAmount ?? ZERO_AMOUNT),
    };

    const financials = {
      productPurchaseTotal,
      ...charges,
    };

    financials.invoiceTotal = calculateInvoiceTotals(
      financials
    );

    // Supplier invoice details and financial charges are
    // recorded when actual supplier invoice information arrives.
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

    // Every requested item must have complete actual
    // receiving information before inventory can be posted.
    for (const item of receiptItems) {
      if (
        item.receivedQuantity === null ||
        item.receivedQuantity === undefined
      ) {
        throw new AppError(
          "Enter the actual received quantity for every requested item before posting.",
          409
        );
      }

      if (!item.batchNumber?.trim()) {
        throw new AppError(
          "Enter a batch number for every received item before posting.",
          409
        );
      }

      if (
        item.purchasePricePerPurchaseUnit === null ||
        item.purchasePricePerPurchaseUnit === undefined
      ) {
        throw new AppError(
          "Enter the purchase price for every received item before posting.",
          409
        );
      }

      if (!item.expiryDate) {
        throw new AppError(
          "Enter the expiry date for every received item before posting.",
          409
        );
      }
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

    const validatedItems = [];

    for (const item of itemsWithPrices) {
      if (!item.unitPrices.length) {
        throw new AppError(
          "Selling prices are required for every received item before posting.",
          409
        );
      }

      const validatedItem =
        await validateReceivingFields(
          {
            productId: item.productId,
            requestedQuantity: item.requestedQuantity,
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
    // VERIFY INVOICE FINANCIAL TOTALS
    // --------------------------------------------------

    const productPurchaseTotal =
      calculateProductPurchaseTotal(itemsWithPrices);

    const financials = calculateReceiptFinancials(
      itemsWithPrices,
      {
        vatAmount: String(receipt.vatAmount ?? ZERO_AMOUNT),
        transportationCost: String(
          receipt.transportationCost ?? ZERO_AMOUNT
        ),
        otherCharges: String(
          receipt.otherCharges ?? ZERO_AMOUNT
        ),
        discountAmount: String(
          receipt.discountAmount ?? ZERO_AMOUNT
        ),
      }
    );

    // Ensure the stored product total agrees with the
    // actual received quantities and purchase prices.
    if (
      toScaledInteger(
        String(receipt.productPurchaseTotal),
        2
      ) !==
      toScaledInteger(productPurchaseTotal, 2)
    ) {
      throw new AppError(
        "The product purchase total does not match the actual received quantities and purchase prices. Update the receipt before posting.",
        409
      );
    }

    if (
      toScaledInteger(
        String(receipt.invoiceTotal),
        2
      ) !==
      toScaledInteger(financials.invoiceTotal, 2)
    ) {
      throw new AppError(
        "The supplier invoice total does not match the recorded invoice details. Update the receipt before posting.",
        409
      );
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

      // Use actual received quantity, never requested quantity.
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

      // Product purchase cost only.
      // VAT, transportation and other invoice charges
      // are excluded from inventory purchase cost and profit.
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

    await stockReceiptRepository.markStockReceiptAsPosted(
      receiptId,
      postedById,
      new Date(),
      tx
    );
  });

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

 // --------------------------------------------------
 // DELETE DRAFT STOCK RECEIPT
 // --------------------------------------------------

// --------------------------------------------------
// DELETE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const deleteStockReceipt = async (receiptId) => {
  return runTransactionWithRetry(async (tx) => {
    // Prevent concurrent posting or modification.
    await stockReceiptRepository.lockStockReceipt(
      receiptId,
      tx
    );

    const receipt =
      await stockReceiptRepository.findStockReceiptForDeletion(
        receiptId,
        tx
      );

    if (!receipt) {
      throw new AppError(
        "Stock receipt not found.",
        404
      );
    }

    // Only unposted purchase requests can be deleted.
    if (receipt.status !== "DRAFT") {
      throw new AppError(
        "Only draft purchase requests can be deleted. Posted stock receipts cannot be deleted.",
        409
      );
    }

    // Protect posting history.
    if (receipt.postedAt) {
      throw new AppError(
        "This receipt has posting history and cannot be deleted.",
        409
      );
    }

    // Protect supplier invoice relationships.
    if (receipt.supplierInvoiceId) {
      throw new AppError(
        "This purchase request is connected to a supplier invoice and cannot be deleted. Detach it from the invoice first.",
        409
      );
    }

    // Protect payment history.
    if (receipt.payments?.length > 0) {
      throw new AppError(
        "This purchase request has payment records and cannot be deleted.",
        409
      );
    }

    // Protect inventory batches.
    const hasCreatedBatches = (receipt.items ?? []).some(
      (item) => Boolean(item.productBatch)
    );

    if (hasCreatedBatches) {
      throw new AppError(
        "This receipt has created product batches and cannot be deleted.",
        409
      );
    }

    // Delete dependent item prices, items, and receipt
    // atomically inside the same transaction.
    const deleted =
      await stockReceiptRepository.deleteDraftStockReceipt(
        receiptId,
        tx
      );

    return {
      message: "Draft purchase request deleted successfully.",
      receipt: {
        id: deleted.id,
        receiptNumber: deleted.receiptNumber,
        status: deleted.status,
      },
    };
  });
};
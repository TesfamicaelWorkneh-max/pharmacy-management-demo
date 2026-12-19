
import { z } from "zod";

// --------------------------------------------------
// DECIMAL VALIDATION HELPERS
// --------------------------------------------------

const createDecimalSchema = ({
  maxIntegerDigits,
  maxDecimalPlaces,
  positive = false,
}) => {
  const decimalPattern = new RegExp(
    `^\\d+(?:\\.\\d{1,${maxDecimalPlaces}})?$`
  );

  return z
    .union([z.string(), z.number().finite()])
    .transform((value) => String(value).trim())
    .pipe(
      z
        .string()
        .min(1, "A decimal value is required.")
        .regex(
          decimalPattern,
          `Enter a valid decimal with at most ${maxDecimalPlaces} decimal places.`
        )
        .refine((value) => {
          const integerPart = value.split(".")[0];
          const normalizedInteger =
            integerPart.replace(/^0+(?=\d)/, "");

          return normalizedInteger.length <= maxIntegerDigits;
        }, "The integer part exceeds the allowed maximum.")
        .refine((value) => {
          if (!positive) return true;

          return /[1-9]/.test(value);
        }, "Value must be greater than zero.")
    );
};

// Decimal(14, 3)
const quantitySchema = createDecimalSchema({
  maxIntegerDigits: 11,
  maxDecimalPlaces: 3,
  positive: true,
});

// Decimal(12, 2)
const priceSchema = createDecimalSchema({
  maxIntegerDigits: 10,
  maxDecimalPlaces: 2,
  positive: true,
});

// Decimal(16, 2)
const invoiceAmountSchema = createDecimalSchema({
  maxIntegerDigits: 14,
  maxDecimalPlaces: 2,
});

// --------------------------------------------------
// RECEIPT FINANCIAL FIELDS
// --------------------------------------------------

const receiptFinancialFieldsSchema = z.object({
  vatAmount: invoiceAmountSchema.optional(),

  transportationCost: invoiceAmountSchema.optional(),

  otherCharges: invoiceAmountSchema.optional(),

  discountAmount: invoiceAmountSchema.optional(),
}).strict();

// --------------------------------------------------
// PURCHASE REQUEST ITEM
// --------------------------------------------------

const purchaseRequestItemSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),

  requestedQuantity: quantitySchema,

  purchaseUnitId: z.string().uuid(
    "Invalid purchase unit ID."
  ),

  notes: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional(),
}).strict();

// --------------------------------------------------
// SELLING PRICE
// --------------------------------------------------

const unitPriceSchema = z.object({
  productUnitId: z.string().uuid(
    "Invalid product unit ID."
  ),

  sellingPrice: priceSchema,
}).strict();

// --------------------------------------------------
// UPDATE RECEIPT ITEM
// --------------------------------------------------

const updateReceiptItemSchema = purchaseRequestItemSchema
  .extend({
    batchNumber: z
      .string()
      .trim()
      .min(1, "Manufacturer batch number is required.")
      .max(100)
      .nullable()
      .optional(),

    receivedQuantity: quantitySchema.nullable().optional(),

    purchasePricePerPurchaseUnit:
      priceSchema.nullable().optional(),

    // Some products may legitimately have no expiry date.
    expiryDate: z.coerce.date().nullable().optional(),

    unitPrices: z
      .array(unitPriceSchema)
      .min(1, "At least one selling price is required.")
      .optional(),
  })
  .strict()
  .superRefine((item, ctx) => {
    const hasReceivingData =
      item.batchNumber !== undefined ||
      item.receivedQuantity !== undefined ||
      item.purchasePricePerPurchaseUnit !== undefined ||
      item.expiryDate !== undefined ||
      item.unitPrices !== undefined;

    // Request-only updates are allowed.
    if (!hasReceivingData) return;

    // Once receiving information is supplied for an item,
    // its required receiving fields must be supplied together.

    if (!item.batchNumber?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Manufacturer batch number is required.",
        path: ["batchNumber"],
      });
    }

    if (
      item.receivedQuantity === undefined ||
      item.receivedQuantity === null
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Actual received quantity is required.",
        path: ["receivedQuantity"],
      });
    }

    if (
      item.purchasePricePerPurchaseUnit === undefined ||
      item.purchasePricePerPurchaseUnit === null
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Purchase price is required.",
        path: ["purchasePricePerPurchaseUnit"],
      });
    }

    if (
      !item.unitPrices ||
      item.unitPrices.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        message: "At least one selling price is required.",
        path: ["unitPrices"],
      });
    }

    // Prevent duplicate selling-price units.
    if (item.unitPrices) {
      const unitIds = item.unitPrices.map(
        (unitPrice) => unitPrice.productUnitId
      );

      if (new Set(unitIds).size !== unitIds.length) {
        ctx.addIssue({
          code: "custom",
          message:
            "Duplicate selling-price units are not allowed.",
          path: ["unitPrices"],
        });
      }
    }
  });

// --------------------------------------------------
// CREATE STOCK RECEIPT PURCHASE REQUEST
// --------------------------------------------------

export const createStockReceiptSchema = z.object({
  supplierId: z.string().uuid("Invalid supplier ID."),

  items: z
    .array(purchaseRequestItemSchema)
    .min(
      1,
      "A purchase request must contain at least one item."
    ),
}).strict();

// --------------------------------------------------
// UPDATE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const updateStockReceiptSchema = z.object({
  supplierId: z.string().uuid(
    "Invalid supplier ID."
  ).optional(),

  supplierInvoiceNumber: z
    .string()
    .trim()
    .min(1, "Invoice number cannot be empty.")
    .max(100)
    .nullable()
    .optional(),

  receivedAt: z.coerce.date().optional(),

  ...receiptFinancialFieldsSchema.shape,

  items: z
    .array(updateReceiptItemSchema)
    .min(
      1,
      "A stock receipt must contain at least one item."
    )
    .optional(),
})
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// --------------------------------------------------
// PAYMENT AMOUNT
// --------------------------------------------------

const paymentAmountSchema = z
  .union([z.string(), z.number().finite()])
  .transform((value) => String(value).trim())
  .pipe(
    z
      .string()
      .min(1, "Payment amount is required.")
      .regex(
        /^\d+(?:\.\d{1,2})?$/,
        "Enter a valid amount with at most 2 decimal places."
      )
      .refine((value) => {
        const integerPart = value.split(".")[0];
        const normalizedInteger =
          integerPart.replace(/^0+(?=\d)/, "");

        return normalizedInteger.length <= 14;
      }, "Payment amount exceeds the allowed maximum.")
      .refine(
        (value) => /[1-9]/.test(value),
        "Payment amount must be greater than zero."
      )
  );

// --------------------------------------------------
// CREATE SUPPLIER PAYMENT
// --------------------------------------------------

export const createSupplierPaymentSchema = z
  .object({
    amount: paymentAmountSchema,

    method: z.enum([
      "CASH",
      "CBE",
      "TELEBIRR",
      "BANK_TRANSFER",
    ]),

    referenceNumber: z
      .string()
      .trim()
      .min(1, "Reference number cannot be empty.")
      .max(100)
      .nullable()
      .optional(),

    notes: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional(),

    paidAt: z.coerce.date().optional(),
  })
  .strict();

// --------------------------------------------------
// RECEIPT ID
// --------------------------------------------------

export const stockReceiptIdSchema = z.object({
  receiptId: z.string().uuid(
    "Invalid stock receipt ID."
  ),
}).strict();

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateStockReceipt = (
  req,
  res,
  next
) => {
  const result = createStockReceiptSchema.safeParse(
    req.body
  );

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid stock receipt data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateUpdateStockReceipt = (
  req,
  res,
  next
) => {
  const result = updateStockReceiptSchema.safeParse(
    req.body
  );

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid stock receipt data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateStockReceiptId = (
  req,
  res,
  next
) => {
  const result = stockReceiptIdSchema.safeParse(
    req.params
  );

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid stock receipt ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

export const validateCreateSupplierPayment = (
  req,
  res,
  next
) => {
  const result = createSupplierPaymentSchema.safeParse(
    req.body
  );

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid supplier payment data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

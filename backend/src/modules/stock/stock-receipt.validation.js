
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

// Decimal(14, 3): 11 integer digits, 3 decimal places.
const quantitySchema = createDecimalSchema({
  maxIntegerDigits: 11,
  maxDecimalPlaces: 3,
  positive: true,
});

// Decimal(12, 2): 10 integer digits, 2 decimal places.
const priceSchema = createDecimalSchema({
  maxIntegerDigits: 10,
  maxDecimalPlaces: 2,
  positive: true,
});

// Decimal(16, 2): 14 integer digits, 2 decimal places.
// Used for VAT, transportation, other charges and discount.
const invoiceAmountSchema = createDecimalSchema({
  maxIntegerDigits: 14,
  maxDecimalPlaces: 2,
});

// --------------------------------------------------
// SHARED RECEIPT FIELDS
// --------------------------------------------------

const receiptFieldsSchema = z.object({
  supplierId: z.string().uuid("Invalid supplier ID."),

  supplierInvoiceNumber: z
    .string()
    .trim()
    .min(1, "Invoice number cannot be empty.")
    .max(100)
    .nullable()
    .optional(),

  vatAmount: invoiceAmountSchema.optional(),

  transportationCost: invoiceAmountSchema.optional(),

  otherCharges: invoiceAmountSchema.optional(),

  discountAmount: invoiceAmountSchema.optional(),

  receivedAt: z.coerce.date().optional(),
}).strict();

// --------------------------------------------------
// RECEIPT ITEM
// --------------------------------------------------

const receiptItemSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),

  batchNumber: z
    .string()
    .trim()
    .min(1, "Manufacturer batch number is required.")
    .max(100),

  purchaseUnitId: z.string().uuid("Invalid purchase unit ID."),

  receivedQuantity: quantitySchema,

  purchasePricePerPurchaseUnit: priceSchema,

  expiryDate: z.coerce.date().nullable().optional(),

  notes: z.string().trim().max(500).nullable().optional(),

  unitPrices: z
    .array(
      z.object({
        productUnitId: z.string().uuid(
          "Invalid product unit ID."
        ),

        sellingPrice: priceSchema,
      }).strict()
    )
    .min(1, "At least one selling price is required."),
}).strict().superRefine((item, ctx) => {
  // A product unit can only have one selling price per receipt item.
  const unitIds = item.unitPrices.map(
    (unitPrice) => unitPrice.productUnitId
  );

  if (new Set(unitIds).size !== unitIds.length) {
    ctx.addIssue({
      code: "custom",
      message: "Duplicate selling-price units are not allowed.",
      path: ["unitPrices"],
    });
  }

  // Purchase-unit and selling-unit relationships are checked
  // against the database in the service layer.
});

// --------------------------------------------------
// CREATE RECEIPT
// --------------------------------------------------

export const createStockReceiptSchema = receiptFieldsSchema.extend({
  items: z
    .array(receiptItemSchema)
    .min(1, "A stock receipt must contain at least one item."),
}).strict();

// --------------------------------------------------
// UPDATE DRAFT RECEIPT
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
// VALIDATE CREATE PAYMENT
// --------------------------------------------------


export const updateStockReceiptSchema = receiptFieldsSchema
  .partial()
  .extend({
    items: z
      .array(receiptItemSchema)
      .min(1, "A stock receipt must contain at least one item.")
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
// RECEIPT ID
// --------------------------------------------------

export const stockReceiptIdSchema = z.object({
  receiptId: z.string().uuid("Invalid stock receipt ID."),
}).strict();

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateStockReceipt = (req, res, next) => {
  const result = createStockReceiptSchema.safeParse(req.body);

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

export const validateUpdateStockReceipt = (req, res, next) => {
  const result = updateStockReceiptSchema.safeParse(req.body);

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

export const validateStockReceiptId = (req, res, next) => {
  const result = stockReceiptIdSchema.safeParse(req.params);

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
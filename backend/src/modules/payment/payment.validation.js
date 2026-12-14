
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
        }, "Amount must be greater than zero.")
    );
};

// Decimal(16, 2): 14 integer digits, 2 decimal places.
const paymentAmountSchema = createDecimalSchema({
  maxIntegerDigits: 14,
  maxDecimalPlaces: 2,
  positive: true,
});

// --------------------------------------------------
// PAYMENT ENUMS
// --------------------------------------------------

const paymentMethodSchema = z.enum([
  "CASH",
  "CBE",
  "TELEBIRR",
  "BANK_TRANSFER",
]);

// --------------------------------------------------
// SHARED TEXT FIELDS
// --------------------------------------------------

const notesSchema = z
  .string()
  .trim()
  .max(500, "Notes cannot exceed 500 characters.")
  .nullable()
  .optional();

const referenceNumberSchema = z
  .string()
  .trim()
  .min(1, "Transaction reference cannot be empty.")
  .max(100, "Transaction reference cannot exceed 100 characters.")
  .nullable()
  .optional();

const reasonSchema = z
  .string()
  .trim()
  .min(3, "A reason must contain at least 3 characters.")
  .max(500, "Reason cannot exceed 500 characters.");

// --------------------------------------------------
// QUOTATION FINGERPRINT
// --------------------------------------------------

const quoteFingerprintSchema = z
  .string()
  .regex(
    /^[a-f0-9]{64}$/i,
    "Invalid checkout quotation fingerprint."
  );

// --------------------------------------------------
// CREATE PAYMENT
// --------------------------------------------------

export const createPaymentSchema = z.object({
  method: paymentMethodSchema,

  amount: paymentAmountSchema,

  quoteFingerprint: quoteFingerprintSchema,

  referenceNumber: referenceNumberSchema,

  notes: notesSchema,
}).strict().superRefine((data, ctx) => {
  // Electronic payments must have a transaction reference.
  if (
    ["CBE", "TELEBIRR", "BANK_TRANSFER"].includes(data.method) &&
    !data.referenceNumber
  ) {
    ctx.addIssue({
      code: "custom",
      message: "A transaction reference is required for this payment method.",
      path: ["referenceNumber"],
    });
  }
});

// --------------------------------------------------
// FAIL PAYMENT
// --------------------------------------------------

export const failPaymentSchema = z.object({
  reason: reasonSchema,
}).strict();

// --------------------------------------------------
// VOID PAYMENT
// --------------------------------------------------

export const voidPaymentSchema = z.object({
  reason: reasonSchema,
}).strict();

// --------------------------------------------------
// PAYMENT IDS
// --------------------------------------------------

export const paymentIdSchema = z.object({
  orderId: z.string().uuid("Invalid sales order ID."),

  paymentId: z.string().uuid("Invalid payment ID."),
});

export const paymentOrderIdSchema = z.object({
  orderId: z.string().uuid("Invalid sales order ID."),
});

// --------------------------------------------------
// VALIDATION MIDDLEWARE HELPER
// --------------------------------------------------

const validateBody = (schema, message) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message,
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreatePayment = validateBody(
  createPaymentSchema,
  "Invalid payment data."
);

export const validateFailPayment = validateBody(
  failPaymentSchema,
  "Invalid payment failure data."
);

export const validateVoidPayment = validateBody(
  voidPaymentSchema,
  "Invalid payment void data."
);

// --------------------------------------------------
// PARAMETER VALIDATION
// --------------------------------------------------

export const validatePaymentId = (req, res, next) => {
  const result = paymentIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid sales order or payment ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

export const validatePaymentOrderId = (req, res, next) => {
  const result = paymentOrderIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid sales order ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

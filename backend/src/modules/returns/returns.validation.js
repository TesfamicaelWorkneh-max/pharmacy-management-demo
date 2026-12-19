
import { z } from "zod";

// --------------------------------------------------
// COMMON SCHEMAS
// --------------------------------------------------

const uuid = z.string().uuid("Invalid ID.");

const decimalStringSchema = (maxIntegerDigits = 11) =>
  z
    .union([z.string(), z.number().finite()])
    .transform((value) => String(value).trim())
    .pipe(
      z
        .string()
        .regex(
          /^\d+(?:\.\d{1,3})?$/,
          "Enter a valid quantity with at most 3 decimal places."
        )
        .refine(
          (value) =>
            value.split(".")[0].replace(/^0+(?=\d)/, "").length <=
            maxIntegerDigits,
          "Quantity integer part exceeds the allowed maximum."
        )
    );

const positiveDecimalSchema = decimalStringSchema().refine(
  (value) => /[1-9]/.test(value),
  "Quantity must be greater than zero."
);

const nonNegativeDecimalSchema = decimalStringSchema();

const moneySchema = z
  .union([z.string(), z.number().finite()])
  .transform((value) => String(value).trim())
  .pipe(
    z
      .string()
      .regex(
        /^\d+(?:\.\d{1,2})?$/,
        "Enter a valid amount with at most 2 decimal places."
      )
      .refine(
        (value) =>
          value.split(".")[0].replace(/^0+(?=\d)/, "").length <= 14,
        "Amount integer part exceeds the allowed maximum."
      )
      .refine(
        (value) => /[1-9]/.test(value),
        "Amount must be greater than zero."
      )
  );

const optionalText = (max = 500) =>
  z.string().trim().max(max).nullable().optional();

const reasonSchema = z
  .string()
  .trim()
  .min(3, "Reason must contain at least 3 characters.")
  .max(500, "Reason cannot exceed 500 characters.");

// --------------------------------------------------
// CREATE SALES RETURN
// --------------------------------------------------

export const createSaleReturnSchema = z
  .object({
    reason: reasonSchema,
    notes: optionalText(),

    items: z
      .array(
        z
          .object({
            allocationId: uuid,
            quantity: positiveDecimalSchema,

            itemCondition: z.enum([
              "SEALED",
              "OPENED",
              "DAMAGED",
              "DEFECTIVE",
              "EXPIRED",
              "OTHER",
            ]),
          })
          .strict()
      )
      .min(1, "At least one return item is required.")
      .max(100, "A maximum of 100 return items is allowed."),
  })
  .strict();

// --------------------------------------------------
// APPROVE SALES RETURN
// --------------------------------------------------

export const approveSaleReturnSchema = z
  .object({
    reviewNotes: optionalText(),

    items: z
      .array(
        z
          .object({
            returnItemId: uuid,

            // Zero is allowed when the manager declines
            // an individual item in a partially approved return.
            approvedQuantity: nonNegativeDecimalSchema,

            disposition: z
              .enum(["RESTOCK", "QUARANTINE", "WRITE_OFF"])
              .optional(),
          })
          .strict()
      )
      .min(1, "At least one return item decision is required.")
      .max(100, "A maximum of 100 return items is allowed."),
  })
  .strict()
  .superRefine((data, ctx) => {
    for (let index = 0; index < data.items.length; index++) {
      const item = data.items[index];

      const positive = /[1-9]/.test(item.approvedQuantity);

      if (positive && !item.disposition) {
        ctx.addIssue({
          code: "custom",
          message:
            "Disposition is required for a positive approved quantity.",
          path: ["items", index, "disposition"],
        });
      }

      if (!positive && item.disposition) {
        ctx.addIssue({
          code: "custom",
          message:
            "Omit disposition when approved quantity is zero.",
          path: ["items", index, "disposition"],
        });
      }
    }
  });

// --------------------------------------------------
// REJECT SALES RETURN
// --------------------------------------------------

export const rejectSaleReturnSchema = z
  .object({
    reason: reasonSchema,
  })
  .strict();

// --------------------------------------------------
// RECORD REFUND
// --------------------------------------------------

const refundMethodSchema = z.enum([
  "CASH",
  "CBE",
  "TELEBIRR",
  "BANK_TRANSFER",
]);

export const recordRefundSchema = z
  .object({
    method: refundMethodSchema,
    amount: moneySchema,

    referenceNumber: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .nullable()
      .optional(),

    notes: optionalText(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      ["CBE", "TELEBIRR", "BANK_TRANSFER"].includes(data.method) &&
      !data.referenceNumber
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "A transaction reference is required for electronic refunds.",
        path: ["referenceNumber"],
      });
    }
  });

// --------------------------------------------------
// VALIDATION MIDDLEWARE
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

const validateId = (schema, message) => (req, res, next) => {
  const result = schema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message,
      errors: result.error.flatten(),
    });
  }

  next();
};

// --------------------------------------------------
// EXPORTED MIDDLEWARE
// --------------------------------------------------

export const validateCreateSaleReturn = validateBody(
  createSaleReturnSchema,
  "Invalid sales return request."
);

export const validateApproveSaleReturn = validateBody(
  approveSaleReturnSchema,
  "Invalid sales return approval."
);

export const validateRejectSaleReturn = validateBody(
  rejectSaleReturnSchema,
  "Invalid sales return rejection."
);

export const validateRecordRefund = validateBody(
  recordRefundSchema,
  "Invalid refund payout."
);

// --------------------------------------------------
// PARAMETER VALIDATION
// --------------------------------------------------

export const validateSaleId = validateId(
  z.object({ saleId: uuid }),
  "Invalid sale ID."
);

export const validateReturnId = validateId(
  z.object({ returnId: uuid }),
  "Invalid sales return ID."
);

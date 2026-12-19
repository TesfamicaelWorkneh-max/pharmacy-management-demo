
// import { z } from "zod";

// // ==================================================
// // DECIMAL VALIDATION HELPERS
// // ==================================================

// const createDecimalSchema = ({
//   maxIntegerDigits,
//   maxDecimalPlaces,
//   positive = false,
// }) => {
//   const decimalPattern = new RegExp(
//     `^\\d+(?:\\.\\d{1,${maxDecimalPlaces}})?$`
//   );

//   return z
//     .union([
//       z.string(),
//       z.number().finite(),
//     ])
//     .transform((value) => String(value).trim())
//     .pipe(
//       z
//         .string()
//         .min(1, "A decimal value is required.")
//         .regex(
//           decimalPattern,
//           `Enter a valid decimal with at most ${maxDecimalPlaces} decimal places.`
//         )
//         .refine((value) => {
//           const integerPart = value.split(".")[0];

//           const normalizedInteger =
//             integerPart.replace(/^0+(?=\d)/, "");

//           return normalizedInteger.length <= maxIntegerDigits;
//         }, "The integer part exceeds the allowed maximum.")
//         .refine(
//           (value) => {
//             if (positive) {
//               return /[1-9]/.test(value);
//             }

//             return true;
//           },
//           positive
//             ? "Value must be greater than zero."
//             : "Invalid decimal value."
//         )
//     );
// };

// // Prisma Decimal(16, 2):
// // Maximum 14 integer digits and 2 decimal places.

// const invoiceAmountSchema = createDecimalSchema({
//   maxIntegerDigits: 14,
//   maxDecimalPlaces: 2,
// });

// const paymentAmountSchema = createDecimalSchema({
//   maxIntegerDigits: 14,
//   maxDecimalPlaces: 2,
//   positive: true,
// });

// // ==================================================
// // SHARED STRING VALIDATORS
// // ==================================================

// const supplierInvoiceNumberSchema = z
//   .string()
//   .trim()
//   .min(1, "Supplier invoice number cannot be empty.")
//   .max(100)
//   .nullable()
//   .optional();

// const notesSchema = z
//   .string()
//   .trim()
//   .max(500)
//   .nullable()
//   .optional();

// const reopenReasonSchema = z
//   .string()
//   .trim()
//   .min(5, "Reopening reason must contain at least 5 characters.")
//   .max(500, "Reopening reason cannot exceed 500 characters.");

// // ==================================================
// // SHARED DATE VALIDATORS
// // ==================================================

// const invoiceDateSchema = z.coerce
//   .date()
//   .nullable()
//   .optional();

// const dueDateSchema = z.coerce
//   .date()
//   .nullable()
//   .optional();

// const validateDateRange = (data, ctx) => {
//   if (
//     data.invoiceDate instanceof Date &&
//     data.dueDate instanceof Date &&
//     data.dueDate < data.invoiceDate
//   ) {
//     ctx.addIssue({
//       code: "custom",
//       message: "Due date cannot be earlier than invoice date.",
//       path: ["dueDate"],
//     });
//   }
// };

// // ==================================================
// // CREATE SUPPLIER INVOICE
// // ==================================================

// export const createSupplierInvoiceSchema = z
//   .object({
//     supplierId: z.string().uuid(
//       "Invalid supplier ID."
//     ),

//     supplierInvoiceNumber:
//       supplierInvoiceNumberSchema,

//     invoiceDate: invoiceDateSchema,

//     dueDate: dueDateSchema,

//     vatAmount: invoiceAmountSchema.optional(),

//     transportationCost:
//       invoiceAmountSchema.optional(),

//     otherCharges: invoiceAmountSchema.optional(),

//     discountAmount: invoiceAmountSchema.optional(),

//     notes: notesSchema,
//   })
//   .strict()
//   .superRefine(validateDateRange);

// // ==================================================
// // UPDATE SUPPLIER INVOICE
// // ==================================================

// export const updateSupplierInvoiceSchema = z
//   .object({
//     supplierInvoiceNumber:
//       supplierInvoiceNumberSchema,

//     invoiceDate: invoiceDateSchema,

//     dueDate: dueDateSchema,

//     vatAmount: invoiceAmountSchema.optional(),

//     transportationCost:
//       invoiceAmountSchema.optional(),

//     otherCharges: invoiceAmountSchema.optional(),

//     discountAmount: invoiceAmountSchema.optional(),

//     notes: notesSchema,
//   })
//   .strict()
//   .refine(
//     (data) => Object.keys(data).length > 0,
//     {
//       message: "At least one field must be provided.",
//     }
//   )
//   .superRefine(validateDateRange);

// // ==================================================
// // ATTACH STOCK RECEIPT
// // ==================================================

// export const attachReceiptSchema = z
//   .object({
//     receiptId: z.string().uuid(
//       "Invalid stock receipt ID."
//     ),
//   })
//   .strict();

// // ==================================================
// // DETACH STOCK RECEIPT
// // ==================================================

// export const detachReceiptParamsSchema = z
//   .object({
//     invoiceId: z.string().uuid(
//       "Invalid supplier invoice ID."
//     ),

//     receiptId: z.string().uuid(
//       "Invalid stock receipt ID."
//     ),
//   })
//   .strict();

// // ==================================================
// // CREATE SUPPLIER INVOICE PAYMENT
// // ==================================================

// export const createSupplierInvoicePaymentSchema = z
//   .object({
//     amount: paymentAmountSchema,

//     method: z.enum([
//       "CASH",
//       "CBE",
//       "TELEBIRR",
//       "BANK_TRANSFER",
//     ]),

//     referenceNumber: z
//       .string()
//       .trim()
//       .min(1, "Reference number cannot be empty.")
//       .max(100)
//       .nullable()
//       .optional(),

//     notes: notesSchema,

//     paidAt: z.coerce.date().optional(),
//   })
//   .strict();

// // ==================================================
// // INVOICE ID
// // ==================================================

// export const supplierInvoiceIdSchema = z
//   .object({
//     invoiceId: z.string().uuid(
//       "Invalid supplier invoice ID."
//     ),
//   })
//   .strict();

// // ==================================================
// // LIST INVOICE QUERY PARAMETERS
// // ==================================================

// export const listSupplierInvoicesQuerySchema = z
//   .object({
//     supplierId: z.string().uuid().optional(),

//     status: z.enum([
//       "OPEN",
//       "FINALIZED",
//       "VOIDED",
//     ]).optional(),

//     search: z
//       .string()
//       .trim()
//       .max(100)
//       .optional(),

//     page: z.coerce
//       .number()
//       .int()
//       .min(1)
//       .default(1),

//     limit: z.coerce
//       .number()
//       .int()
//       .min(1)
//       .max(100)
//       .default(20),
//   })
//   .strict();

// // ==================================================
// // VOID INVOICE
// // ==================================================

// export const voidSupplierInvoiceSchema = z
//   .object({
//     reason: z
//       .string()
//       .trim()
//       .min(3, "A reason is required to void an invoice.")
//       .max(500),
//   })
//   .strict();

// // ==================================================
// // REOPEN INVOICE
// // ==================================================

// export const reopenSupplierInvoiceSchema = z
//   .object({
//     reason: reopenReasonSchema,
//   })
//   .strict();

// // ==================================================
// // VALIDATION MIDDLEWARE HELPER
// // EXPRESS 5 COMPATIBLE
// // ==================================================

// const validate = (schema, source, message) => {
//   return (req, res, next) => {
//     const result = schema.safeParse(req[source]);

//     if (!result.success) {
//       return res.status(400).json({
//         status: "fail",
//         message,
//         errors: result.error.flatten(),
//       });
//     }

//     if (source === "query") {
//       req.validatedQuery = result.data;
//     } else {
//       req[source] = result.data;
//     }

//     return next();
//   };
// };

// // ==================================================
// // EXPORTED VALIDATION MIDDLEWARE
// // ==================================================

// export const validateCreateSupplierInvoice = validate(
//   createSupplierInvoiceSchema,
//   "body",
//   "Invalid supplier invoice data."
// );

// export const validateUpdateSupplierInvoice = validate(
//   updateSupplierInvoiceSchema,
//   "body",
//   "Invalid supplier invoice update data."
// );

// export const validateAttachReceipt = validate(
//   attachReceiptSchema,
//   "body",
//   "Invalid stock receipt attachment data."
// );

// export const validateCreateSupplierInvoicePayment = validate(
//   createSupplierInvoicePaymentSchema,
//   "body",
//   "Invalid supplier invoice payment data."
// );

// export const validateSupplierInvoiceId = validate(
//   supplierInvoiceIdSchema,
//   "params",
//   "Invalid supplier invoice ID."
// );

// export const validateDetachReceiptParams = validate(
//   detachReceiptParamsSchema,
//   "params",
//   "Invalid receipt detachment parameters."
// );

// export const validateListSupplierInvoices = validate(
//   listSupplierInvoicesQuerySchema,
//   "query",
//   "Invalid supplier invoice filters."
// );

// export const validateVoidSupplierInvoice = validate(
//   voidSupplierInvoiceSchema,
//   "body",
//   "Invalid invoice void data."
// );

// export const validateReopenSupplierInvoice = validate(
//   reopenSupplierInvoiceSchema,
//   "body",
//   "Invalid invoice reopening data."
// );

import { z } from "zod";

// ==================================================
// SHARED STRING VALIDATORS
// ==================================================

const supplierInvoiceNumberSchema = z
  .string()
  .trim()
  .min(1, "Supplier invoice number is required.")
  .max(100, "Supplier invoice number cannot exceed 100 characters.");

// ==================================================
// CREATE SUPPLIER INVOICE
// Only supplier and supplier reference are required.
// Financial details are calculated from posted receipts.
// ==================================================

export const createSupplierInvoiceSchema = z
  .object({
    supplierId: z.string().uuid("Invalid supplier ID."),

    supplierInvoiceNumber: supplierInvoiceNumberSchema,
  })
  .strict();

// ==================================================
// UPDATE SUPPLIER INVOICE
// Only the supplier invoice reference can be updated.
// ==================================================

export const updateSupplierInvoiceSchema = z
  .object({
    supplierInvoiceNumber: supplierInvoiceNumberSchema,
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// ==================================================
// ATTACH STOCK RECEIPT
// ==================================================

export const attachReceiptSchema = z
  .object({
    receiptId: z.string().uuid("Invalid stock receipt ID."),
  })
  .strict();

// ==================================================
// DETACH STOCK RECEIPT
// ==================================================

export const detachReceiptParamsSchema = z
  .object({
    invoiceId: z.string().uuid("Invalid supplier invoice ID."),

    receiptId: z.string().uuid("Invalid stock receipt ID."),
  })
  .strict();

// ==================================================
// CREATE SUPPLIER INVOICE PAYMENT
// ==================================================

const paymentAmountSchema = z
  .union([
    z.string(),
    z.number().finite(),
  ])
  .transform((value) => String(value).trim())
  .pipe(
    z
      .string()
      .min(1, "Payment amount is required.")
      .regex(
        /^\d+(?:\.\d{1,2})?$/,
        "Enter a valid amount with at most 2 decimal places."
      )
      .refine(
        (value) => {
          const [whole] = value.split(".");
          const normalized = whole.replace(/^0+(?=\d)/, "");

          return normalized.length <= 14;
        },
        "The integer part exceeds the allowed maximum."
      )
      .refine(
        (value) => /[1-9]/.test(value),
        "Payment amount must be greater than zero."
      )
  );

export const createSupplierInvoicePaymentSchema = z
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

// ==================================================
// INVOICE ID
// ==================================================

export const supplierInvoiceIdSchema = z
  .object({
    invoiceId: z.string().uuid("Invalid supplier invoice ID."),
  })
  .strict();

// ==================================================
// LIST INVOICE QUERY PARAMETERS
// ==================================================

export const listSupplierInvoicesQuerySchema = z
  .object({
    supplierId: z.string().uuid().optional(),

    status: z.enum([
      "OPEN",
      "FINALIZED",
      "VOIDED",
    ]).optional(),

    search: z
      .string()
      .trim()
      .max(100)
      .optional(),

    page: z.coerce
      .number()
      .int()
      .min(1)
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20),
  })
  .strict();

// ==================================================
// VOID INVOICE
// ==================================================

export const voidSupplierInvoiceSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3, "A reason is required to void an invoice.")
      .max(500),
  })
  .strict();

// ==================================================
// REOPEN INVOICE
// ==================================================

export const reopenSupplierInvoiceSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(5, "Reopening reason must contain at least 5 characters.")
      .max(500, "Reopening reason cannot exceed 500 characters."),
  })
  .strict();

// ==================================================
// VALIDATION MIDDLEWARE HELPER
// EXPRESS 5 COMPATIBLE
// ==================================================

const validate = (schema, source, message) => {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return res.status(400).json({
        status: "fail",
        message,
        errors: result.error.flatten(),
      });
    }

    if (source === "query") {
      req.validatedQuery = result.data;
    } else {
      req[source] = result.data;
    }

    return next();
  };
};

// ==================================================
// EXPORTED VALIDATION MIDDLEWARE
// ==================================================

export const validateCreateSupplierInvoice = validate(
  createSupplierInvoiceSchema,
  "body",
  "Invalid supplier invoice data."
);

export const validateUpdateSupplierInvoice = validate(
  updateSupplierInvoiceSchema,
  "body",
  "Invalid supplier invoice update data."
);

export const validateAttachReceipt = validate(
  attachReceiptSchema,
  "body",
  "Invalid stock receipt attachment data."
);

export const validateCreateSupplierInvoicePayment = validate(
  createSupplierInvoicePaymentSchema,
  "body",
  "Invalid supplier invoice payment data."
);

export const validateSupplierInvoiceId = validate(
  supplierInvoiceIdSchema,
  "params",
  "Invalid supplier invoice ID."
);

export const validateDetachReceiptParams = validate(
  detachReceiptParamsSchema,
  "params",
  "Invalid receipt detachment parameters."
);

export const validateListSupplierInvoices = validate(
  listSupplierInvoicesQuerySchema,
  "query",
  "Invalid supplier invoice filters."
);

export const validateVoidSupplierInvoice = validate(
  voidSupplierInvoiceSchema,
  "body",
  "Invalid invoice void data."
);

export const validateReopenSupplierInvoice = validate(
  reopenSupplierInvoiceSchema,
  "body",
  "Invalid invoice reopening data."
);

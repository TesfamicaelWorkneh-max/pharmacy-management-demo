import { z } from "zod";

// --------------------------------------------------
// SHARED SCHEMAS
// --------------------------------------------------

const uuidSchema = z.string().uuid();

const titleSchema = z
  .string()
  .trim()
  .min(3, "Expense title must contain at least 3 characters.")
  .max(150, "Expense title cannot exceed 150 characters.");

const descriptionSchema = z
  .string()
  .trim()
  .max(1000, "Description cannot exceed 1000 characters.")
  .nullable()
  .optional();

const notesSchema = z
  .string()
  .trim()
  .max(1000, "Notes cannot exceed 1000 characters.")
  .nullable()
  .optional();

const payeeSchema = z
  .string()
  .trim()
  .max(150, "Payee cannot exceed 150 characters.")
  .nullable()
  .optional();

const referenceNumberSchema = z
  .string()
  .trim()
  .max(100, "Reference number cannot exceed 100 characters.")
  .nullable()
  .optional();

const receiptUrlSchema = z
  .string()
  .trim()
  .url("Receipt URL must be a valid URL.")
  .max(2000, "Receipt URL cannot exceed 2000 characters.")
  .nullable()
  .optional();

const receiptFileIdSchema = z
  .string()
  .trim()
  .max(255, "Receipt file ID cannot exceed 255 characters.")
  .nullable()
  .optional();

const amountSchema = z
  .string()
  .regex(
    /^\d{1,14}(\.\d{1,2})?$/,
    "Amount must be a positive number with at most 2 decimal places."
  )
  .refine(
    (value) => Number(value) > 0,
    "Expense amount must be greater than zero."
  );

const expenseDateSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Expense date must use YYYY-MM-DD format."
  )
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Expense date is invalid.");

// Dynamic category model: categoryId is a UUID foreign key.
const categoryIdSchema = uuidSchema;

const paymentMethodSchema = z.enum([
  "CASH",
  "CBE",
  "TELEBIRR",
  "BANK_TRANSFER",
]);

const expenseStatusSchema = z.enum([
  "DRAFT",
  "POSTED",
  "VOIDED",
]);

const expenseFieldsSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema,

    categoryId: categoryIdSchema,

    amount: amountSchema,
    expenseDate: expenseDateSchema,
    paymentMethod: paymentMethodSchema,

    referenceNumber: referenceNumberSchema,
    payee: payeeSchema,

    receiptUrl: receiptUrlSchema,
    receiptFileId: receiptFileIdSchema,

    notes: notesSchema,
  })
  .strict();

// --------------------------------------------------
// CREATE EXPENSE
// --------------------------------------------------

export const createExpenseSchema = expenseFieldsSchema;

// --------------------------------------------------
// UPDATE DRAFT EXPENSE
// --------------------------------------------------

export const updateExpenseSchema = expenseFieldsSchema;

// --------------------------------------------------
// EXPENSE ID
// --------------------------------------------------

export const expenseIdSchema = z
  .object({
    expenseId: uuidSchema,
  })
  .strict();

// --------------------------------------------------
// VOID EXPENSE
// --------------------------------------------------

export const voidExpenseSchema = z
  .object({
    voidReason: z
      .string()
      .trim()
      .min(3, "Void reason must contain at least 3 characters.")
      .max(500, "Void reason cannot exceed 500 characters."),
  })
  .strict();

// --------------------------------------------------
// GET EXPENSES QUERY
// --------------------------------------------------

const pageSchema = z.coerce
  .number()
  .int()
  .min(1)
  .default(1);

const limitSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(100)
  .default(20);

const optionalDateSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Date must use YYYY-MM-DD format."
  )
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Date is invalid.")
  .optional();

export const getExpensesQuerySchema = z
  .object({
    page: pageSchema,
    limit: limitSchema,

    search: z
      .string()
      .trim()
      .max(150)
      .optional(),

    // Filter by dynamic ExpenseCategory record ID.
    categoryId: categoryIdSchema.optional(),

    status: expenseStatusSchema.optional(),

    paymentMethod: paymentMethodSchema.optional(),

    startDate: optionalDateSchema,
    endDate: optionalDateSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.startDate &&
      data.endDate &&
      data.startDate > data.endDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message:
          "Start date must be before or equal to end date.",
      });
    }
  });

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

const validate =
  (schema, property = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[property]);

    if (!result.success) {
      return res.status(400).json({
        status: "fail",
        message: "Validation failed.",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // Express 5 req.query is getter-only.
    // Store validated query separately.
    if (property === "query") {
      req.validatedQuery = result.data;
    } else {
      req[property] = result.data;
    }

    next();
  };

// --------------------------------------------------
// EXPORTED VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateExpense = validate(
  createExpenseSchema
);

export const validateUpdateExpense = validate(
  updateExpenseSchema
);

export const validateExpenseId = validate(
  expenseIdSchema,
  "params"
);

export const validateVoidExpense = validate(
  voidExpenseSchema
);

export const validateGetExpensesQuery = validate(
  getExpensesQuerySchema,
  "query"
);
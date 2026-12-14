
import { z } from "zod";

// --------------------------------------------------
// SHARED SCHEMAS
// --------------------------------------------------

const uuidSchema = z.string().uuid();

const reasonSchema = z
  .string()
  .trim()
  .min(3, "Reason must contain at least 3 characters.")
  .max(500, "Reason cannot exceed 500 characters.");

const notesSchema = z
  .string()
  .trim()
  .max(1000, "Notes cannot exceed 1000 characters.")
  .nullable()
  .optional();

const writeOffQuantitySchema = z
  .string()
  .regex(
    /^\d{1,11}(\.\d{1,3})?$/,
    "Write-off quantity must be a positive number with at most 3 decimal places."
  )
  .refine(
    (value) => Number(value) > 0,
    "Write-off quantity must be greater than zero."
  );

const writeOffItemSchema = z
  .object({
    productId: uuidSchema,
    productBatchId: uuidSchema,
    writeOffQuantity: writeOffQuantitySchema,
    notes: notesSchema,
  })
  .strict();

const writeOffItemsSchema = z
  .array(writeOffItemSchema)
  .min(1, "At least one write-off item is required.")
  .max(100, "A write-off cannot contain more than 100 items.")
  .superRefine((items, ctx) => {
    const seenBatchIds = new Set();

    items.forEach((item, index) => {
      if (seenBatchIds.has(item.productBatchId)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "productBatchId"],
          message: "A batch can only appear once in a write-off.",
        });
      }

      seenBatchIds.add(item.productBatchId);
    });
  });

// --------------------------------------------------
// CREATE WRITE-OFF
// --------------------------------------------------

export const createStockWriteOffSchema = z
  .object({
    reason: reasonSchema,
    notes: notesSchema,
    items: writeOffItemsSchema,
  })
  .strict();

// --------------------------------------------------
// UPDATE DRAFT WRITE-OFF
// --------------------------------------------------

export const updateStockWriteOffSchema = z
  .object({
    reason: reasonSchema,
    notes: notesSchema,
    items: writeOffItemsSchema,
  })
  .strict();

// --------------------------------------------------
// WRITE-OFF ID
// --------------------------------------------------

export const stockWriteOffIdSchema = z
  .object({
    writeOffId: uuidSchema,
  })
  .strict();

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

    req[property] = result.data;
    next();
  };

export const validateCreateStockWriteOff = validate(
  createStockWriteOffSchema
);

export const validateUpdateStockWriteOff = validate(
  updateStockWriteOffSchema
);

export const validateStockWriteOffId = validate(
  stockWriteOffIdSchema,
  "params"
);

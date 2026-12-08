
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

const countedQuantitySchema = z
  .string()
  .regex(
    /^\d{1,11}(\.\d{1,3})?$/,
    "Counted quantity must be a non-negative number with at most 3 decimal places."
  )
  .refine(
    (value) => Number(value) >= 0,
    "Counted quantity cannot be negative."
  );

const adjustmentItemSchema = z
  .object({
    productId: uuidSchema,
    productBatchId: uuidSchema,
    countedQuantity: countedQuantitySchema,
    notes: notesSchema,
  })
  .strict();

const adjustmentItemsSchema = z
  .array(adjustmentItemSchema)
  .min(1, "At least one adjustment item is required.")
  .max(100, "An adjustment cannot contain more than 100 items.")
  .superRefine((items, ctx) => {
    const seenBatchIds = new Set();

    items.forEach((item, index) => {
      if (seenBatchIds.has(item.productBatchId)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "productBatchId"],
          message:
            "A batch can only appear once in an adjustment.",
        });
      }

      seenBatchIds.add(item.productBatchId);
    });
  });

// --------------------------------------------------
// CREATE ADJUSTMENT
// --------------------------------------------------

export const createStockAdjustmentSchema = z
  .object({
    reason: reasonSchema,
    notes: notesSchema,
    items: adjustmentItemsSchema,
  })
  .strict();

// --------------------------------------------------
// UPDATE DRAFT ADJUSTMENT
// --------------------------------------------------

export const updateStockAdjustmentSchema = z
  .object({
    reason: reasonSchema,
    notes: notesSchema,
    items: adjustmentItemsSchema,
  })
  .strict();

// --------------------------------------------------
// ADJUSTMENT ID
// --------------------------------------------------

export const stockAdjustmentIdSchema = z.object({
  adjustmentId: uuidSchema,
}).strict();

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

export const validateCreateStockAdjustment = validate(
  createStockAdjustmentSchema
);

export const validateUpdateStockAdjustment = validate(
  updateStockAdjustmentSchema
);

export const validateStockAdjustmentId = validate(
  stockAdjustmentIdSchema,
  "params"
);


import { z } from "zod";

// --------------------------------------------------
// SHARED SCHEMAS
// --------------------------------------------------

const nameSchema = z
  .string()
  .trim()
  .min(2, "Category name must contain at least 2 characters.")
  .max(100, "Category name cannot exceed 100 characters.");

const descriptionSchema = z
  .string()
  .trim()
  .max(500, "Description cannot exceed 500 characters.")
  .nullable()
  .optional();

const uuidSchema = z.string().uuid();

// --------------------------------------------------
// VALIDATION SCHEMAS
// --------------------------------------------------

export const createExpenseCategorySchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
});

export const updateExpenseCategorySchema = z
  .object({
    name: nameSchema.optional(),
    description: descriptionSchema,
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided."
  );

export const expenseCategoryIdSchema = z.object({
  id: uuidSchema,
});

export const listExpenseCategoriesSchema = z.object({
  search: z.string().trim().max(100).optional(),
  isActive: z.enum(["true", "false"]).optional(),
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

export const validateCreateExpenseCategory = validate(
  createExpenseCategorySchema
);

export const validateUpdateExpenseCategory = validate(
  updateExpenseCategorySchema
);

export const validateExpenseCategoryId = validate(
  expenseCategoryIdSchema,
  "params"
);

export const validateListExpenseCategories = validate(
  listExpenseCategoriesSchema,
  "query"
);

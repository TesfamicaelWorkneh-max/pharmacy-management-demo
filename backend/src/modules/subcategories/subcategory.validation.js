
import { z } from "zod";
import AppError from "../../utils/appError.js";

// Subcategory name schema.
const subcategoryNameSchema = z
  .string()
  .trim()
  .min(2)
  .max(80);

// Create subcategory schema.
const createSubcategorySchema = z.object({
  name: subcategoryNameSchema,
  categoryId: z.string().uuid(),
});

// Subcategory ID schema.
const subcategoryIdSchema = z.object({
  id: z.string().uuid(),
});

// Update subcategory schema.
const updateSubcategorySchema = z
  .object({
    name: subcategoryNameSchema.optional(),
    categoryId: z.string().uuid().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined || data.categoryId !== undefined,
    {
      message: "At least one field must be provided",
    }
  );

// Validate subcategory creation input.
export const validateCreateSubcategory = (req, res, next) => {
  const result = createSubcategorySchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid subcategory input", 400));
  }

  req.body = result.data;
  next();
};

// Validate subcategory ID.
export const validateSubcategoryId = (req, res, next) => {
  const result = subcategoryIdSchema.safeParse(req.params);

  if (!result.success) {
    return next(new AppError("Invalid subcategory ID", 400));
  }

  next();
};

// Validate subcategory update input.
export const validateUpdateSubcategory = (req, res, next) => {
  const result = updateSubcategorySchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid subcategory update input", 400));
  }

  req.body = result.data;
  next();
};

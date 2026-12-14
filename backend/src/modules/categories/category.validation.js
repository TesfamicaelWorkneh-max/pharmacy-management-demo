import { z } from "zod";
import AppError from "../../utils/appError.js";

const productProfileSchema = z.enum([
  "MEDICINE",
  "COSMETIC",
  "GENERAL",
]);

// --------------------------------------------------
// CREATE CATEGORY
// --------------------------------------------------

const createCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80),

    description: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional(),

    // Defaults to GENERAL for backward compatibility.
    productProfile: productProfileSchema.default("GENERAL"),
  })
  .strict();

// --------------------------------------------------
// UPDATE CATEGORY
// --------------------------------------------------

const updateCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),

    description: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional(),

    productProfile: productProfileSchema.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required.",
    }
  );

// --------------------------------------------------
// CATEGORY ID
// --------------------------------------------------

const categoryIdSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateCategory = (req, res, next) => {
  const result = createCategorySchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid category input.", 400));
  }

  req.body = result.data;
  next();
};

export const validateUpdateCategory = (req, res, next) => {
  const result = updateCategorySchema.safeParse(req.body);

  if (!result.success) {
    return next(
      new AppError("Invalid category update input.", 400)
    );
  }

  req.body = result.data;
  next();
};

export const validateCategoryId = (req, res, next) => {
  const result = categoryIdSchema.safeParse(req.params);

  if (!result.success) {
    return next(new AppError("Invalid category ID.", 400));
  }

  req.params = result.data;
  next();
};
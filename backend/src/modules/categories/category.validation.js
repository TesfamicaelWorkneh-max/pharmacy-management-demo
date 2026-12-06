import { z } from "zod";
import AppError from "../../utils/appError.js";

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),

  description: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional(),
});

const updateCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),

    description: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required.",
    }
  );

const categoryIdSchema = z.object({
  id: z.string().uuid(),
});

export const validateCreateCategory = (req, res, next) => {
  console.log("CATEGORY VALIDATION EXECUTED");
  console.log("REQUEST BODY:", req.body);

  const result = createCategorySchema.safeParse(req.body);

  console.log("VALIDATION SUCCESS:", result.success);

  if (!result.success) {
    console.log("VALIDATION ERRORS:", result.error.issues);

    return next(new AppError("Invalid category input.", 400));
  }

  req.body = result.data;
  next();
};

export const validateUpdateCategory = (req, res, next) => {
  const result = updateCategorySchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid category update input.", 400));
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


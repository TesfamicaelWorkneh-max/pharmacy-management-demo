import { z } from "zod";
import AppError from "../../utils/appError.js";

// Brand name validation.
const brandNameSchema = z.string().trim().min(2).max(80);

// Create brand validation.
const createBrandSchema = z.object({
  name: brandNameSchema,
});

// Brand ID validation.
const brandIdSchema = z.object({
  id: z.string().uuid(),
});

// Update brand validation.
const updateBrandSchema = z.object({
  name: brandNameSchema,
});

// Validate brand creation.
export const validateCreateBrand = (req, res, next) => {
  const result = createBrandSchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid brand input.", 400));
  }

  req.body = result.data;
  next();
};

// Validate brand ID.
export const validateBrandId = (req, res, next) => {
  const result = brandIdSchema.safeParse(req.params);

  if (!result.success) {
    return next(new AppError("Invalid brand ID.", 400));
  }

  next();
};

// Validate brand update.
export const validateUpdateBrand = (req, res, next) => {
  const result = updateBrandSchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid brand update input.", 400));
  }

  req.body = result.data;
  next();
};
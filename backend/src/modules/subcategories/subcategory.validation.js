
import { z } from "zod";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// COMMON SCHEMAS
// --------------------------------------------------

const subcategoryNameSchema = z
  .string()
  .trim()
  .min(2, "Subcategory name must contain at least 2 characters.")
  .max(80, "Subcategory name cannot exceed 80 characters.");

const uuidSchema = z.string().uuid();

const paginationQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .optional(),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional(),

  search: z.string().trim().max(100).optional(),

  status: z.enum(["ALL", "ACTIVE", "INACTIVE"]).optional(),
});

// --------------------------------------------------
// CREATE SUBCATEGORY
// --------------------------------------------------

const createSubcategorySchema = z
  .object({
    name: subcategoryNameSchema,
    categoryId: uuidSchema,
  })
  .strict();

// --------------------------------------------------
// UPDATE SUBCATEGORY
// --------------------------------------------------

const updateSubcategorySchema = z
  .object({
    name: subcategoryNameSchema.optional(),
    categoryId: uuidSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.categoryId !== undefined,
    {
      message: "At least one field must be provided.",
    }
  );

// --------------------------------------------------
// SUBCATEGORY ID
// --------------------------------------------------

const subcategoryIdSchema = z
  .object({
    id: uuidSchema,
  })
  .strict();

// --------------------------------------------------
// GET SUBCATEGORIES QUERY
// --------------------------------------------------

const getSubcategoriesQuerySchema = z
  .object({
    categoryId: uuidSchema.optional(),
    ...paginationQuerySchema.shape,
  })
  .strict();

// --------------------------------------------------
// VALIDATE CREATE SUBCATEGORY
// --------------------------------------------------

export const validateCreateSubcategory = (req, res, next) => {
  const result = createSubcategorySchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid subcategory input.", 400));
  }

  req.body = result.data;
  next();
};

// --------------------------------------------------
// VALIDATE UPDATE SUBCATEGORY
// --------------------------------------------------

export const validateUpdateSubcategory = (req, res, next) => {
  const result = updateSubcategorySchema.safeParse(req.body);

  if (!result.success) {
    return next(
      new AppError("Invalid subcategory update input.", 400)
    );
  }

  req.body = result.data;
  next();
};

// --------------------------------------------------
// VALIDATE SUBCATEGORY ID
// --------------------------------------------------

export const validateSubcategoryId = (req, res, next) => {
  const result = subcategoryIdSchema.safeParse(req.params);

  if (!result.success) {
    return next(new AppError("Invalid subcategory ID.", 400));
  }

  req.params = result.data;
  next();
};

// --------------------------------------------------
// VALIDATE SUBCATEGORY QUERY
// --------------------------------------------------

export const validateGetSubcategoriesQuery = (req, res, next) => {
  const result = getSubcategoriesQuerySchema.safeParse(req.query);

  if (!result.success) {
    return next(
      new AppError("Invalid subcategory query parameters.", 400)
    );
  }

  // Express 5 exposes req.query through a getter.
  // Store validated values separately.
  req.validatedQuery = result.data;

  next();
};

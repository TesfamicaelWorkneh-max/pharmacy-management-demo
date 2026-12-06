
import { z } from "zod";

// --------------------------------------------------
// DECIMAL VALIDATION HELPERS
// --------------------------------------------------

const decimal14_6 = z.coerce
  .number()
  .finite()
  .positive("Conversion factor must be greater than zero.")
  .max(99999999.999999, "Conversion factor exceeds the allowed maximum.")
  .refine(
    (value) => Number(value.toFixed(6)) === value,
    "Conversion factor cannot have more than 6 decimal places."
  );

const reorderLevelSchema = z.coerce
  .number()
  .finite()
  .nonnegative("Reorder level cannot be negative.")
  .max(99999999999.999, "Reorder level exceeds the allowed maximum.")
  .refine(
    (value) => Number(value.toFixed(3)) === value,
    "Reorder level cannot have more than 3 decimal places."
  );

// --------------------------------------------------
// PRODUCT UNIT SCHEMA
// --------------------------------------------------

const productUnitSchema = z.object({
  name: z.string().trim().min(1, "Unit name is required.").max(50),

  abbreviation: z.string().trim().max(20).nullable().optional(),

  barcode: z.string().trim().min(1).max(100).nullable().optional(),

  conversionToBaseUnit: decimal14_6,

  isBaseUnit: z.boolean().default(false),

  isSellable: z.boolean().default(true),

  isPurchasable: z.boolean().default(false),
}).strict();

// --------------------------------------------------
// SHARED PRODUCT FIELDS
// --------------------------------------------------

const productFieldsSchema = z.object({
  name: z.string().trim().min(2).max(150),

  genericName: z.string().trim().max(150).nullable().optional(),

  strength: z.string().trim().max(50).nullable().optional(),

  dosageForm: z.string().trim().max(50).nullable().optional(),

  requiresPrescription: z.boolean(),

  sku: z.string().trim().min(2).max(50),

  description: z.string().trim().max(1000).nullable().optional(),

  imageUrl: z.string().url().nullable().optional(),

  imageFileId: z.string().trim().max(255).nullable().optional(),

  reorderLevel: reorderLevelSchema,

  subcategoryId: z.string().uuid(),

  brandId: z.string().uuid().nullable().optional(),
}).strict();

// --------------------------------------------------
// CREATE PRODUCT
// --------------------------------------------------

export const createProductSchema = productFieldsSchema
  .extend({
    requiresPrescription: z.boolean().default(false),

    reorderLevel: reorderLevelSchema.default(10),

    units: z.array(productUnitSchema).min(1),
  })
  .superRefine((data, ctx) => {
    const baseUnits = data.units.filter(
      (unit) => unit.isBaseUnit
    );

    if (baseUnits.length !== 1) {
      ctx.addIssue({
        code: "custom",
        message: "Exactly one base unit is required.",
        path: ["units"],
      });
    }

    if (
      baseUnits.length === 1 &&
      baseUnits[0].conversionToBaseUnit !== 1
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Base unit conversion must be exactly 1.",
        path: ["units"],
      });
    }

    const names = data.units.map(
      (unit) => unit.name.trim().toLowerCase()
    );

    if (new Set(names).size !== names.length) {
      ctx.addIssue({
        code: "custom",
        message: "Unit names must be unique within a product.",
        path: ["units"],
      });
    }

    const barcodes = data.units
      .map((unit) => unit.barcode)
      .filter(Boolean);

    if (new Set(barcodes).size !== barcodes.length) {
      ctx.addIssue({
        code: "custom",
        message: "Unit barcodes must be unique within a product.",
        path: ["units"],
      });
    }
  });

// --------------------------------------------------
// UPDATE PRODUCT
// --------------------------------------------------

export const updateProductSchema = productFieldsSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// --------------------------------------------------
// ID SCHEMAS
// --------------------------------------------------

export const productIdSchema = z.object({
  id: z.string().uuid("Invalid product ID."),
});

const productAndUnitIdSchema = z.object({
  id: z.string().uuid("Invalid product ID."),
  unitId: z.string().uuid("Invalid product unit ID."),
});

// --------------------------------------------------
// PRODUCT UNIT CREATE
// --------------------------------------------------

const createProductUnitSchema = z.object({
  name: z.string().trim().min(1).max(50),

  abbreviation: z.string().trim().max(20).nullable().optional(),

  barcode: z.string().trim().min(1).max(100).nullable().optional(),

  conversionToBaseUnit: decimal14_6,

  isSellable: z.boolean().default(true),

  isPurchasable: z.boolean().default(false),
}).strict();

// --------------------------------------------------
// PRODUCT UNIT UPDATE
// --------------------------------------------------

const updateProductUnitSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),

  abbreviation: z.string().trim().max(20).nullable().optional(),

  barcode: z.string().trim().min(1).max(100).nullable().optional(),

  conversionToBaseUnit: decimal14_6.optional(),

  isSellable: z.boolean().optional(),

  isPurchasable: z.boolean().optional(),
})
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateProductUnit = (req, res, next) => {
  const result = createProductUnitSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product unit data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateUpdateProductUnit = (req, res, next) => {
  const result = updateProductUnitSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product unit data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateProductAndUnitId = (req, res, next) => {
  const result = productAndUnitIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product or unit ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

export const validateCreateProduct = (req, res, next) => {
  const result = createProductSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateUpdateProduct = (req, res, next) => {
  const result = updateProductSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateProductId = (req, res, next) => {
  const result = productIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

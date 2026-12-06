
import { z } from "zod";

// --------------------------------------------------
// DECIMAL VALIDATION HELPERS
// --------------------------------------------------

const createDecimalSchema = ({
  maxIntegerDigits,
  maxDecimalPlaces,
  positive = false,
}) => {
  const decimalPattern = new RegExp(
    `^\\d+(?:\\.\\d{1,${maxDecimalPlaces}})?$`
  );

  return z
    .union([z.string(), z.number().finite()])
    .transform((value) => String(value).trim())
    .pipe(
      z
        .string()
        .min(1, "A decimal value is required.")
        .regex(
          decimalPattern,
          `Enter a valid decimal with at most ${maxDecimalPlaces} decimal places.`
        )
        .refine(
          (value) => {
            const integerPart = value.split(".")[0];

            // Ignore leading zeros when checking the integer limit.
            const normalizedInteger =
              integerPart.replace(/^0+(?=\d)/, "");

            return normalizedInteger.length <= maxIntegerDigits;
          },
          "The integer part exceeds the allowed maximum."
        )
        .refine(
          (value) => {
            if (!positive) return true;

            return /[1-9]/.test(value);
          },
          "Value must be greater than zero."
        )
    );
};

// PostgreSQL Decimal(14, 6):
// 8 integer digits and 6 decimal places.
const decimal14_6 = createDecimalSchema({
  maxIntegerDigits: 8,
  maxDecimalPlaces: 6,
  positive: true,
});

// PostgreSQL Decimal(14, 3):
// 11 integer digits and 3 decimal places.
const reorderLevelSchema = createDecimalSchema({
  maxIntegerDigits: 11,
  maxDecimalPlaces: 3,
});

// Normalize a validated decimal string for exact comparisons.
// Examples:
// "1.000" -> "1"
// "001.500" -> "1.5"
const normalizeDecimal = (value) => {
  const [integerPart, decimalPart = ""] = String(value).split(".");

  const normalizedInteger =
    integerPart.replace(/^0+(?=\d)/, "");

  const normalizedDecimal =
    decimalPart.replace(/0+$/, "");

  return normalizedDecimal
    ? `${normalizedInteger}.${normalizedDecimal}`
    : normalizedInteger;
};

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

    reorderLevel: reorderLevelSchema.default("10"),

    units: z.array(productUnitSchema).min(1),
  })
  .superRefine((data, ctx) => {
    const baseUnits = data.units.filter(
      (unit) => unit.isBaseUnit
    );

    // Exactly one base unit is required.
    if (baseUnits.length !== 1) {
      ctx.addIssue({
        code: "custom",
        message: "Exactly one base unit is required.",
        path: ["units"],
      });
    }

    // Base unit conversion must equal exactly 1.
    if (
      baseUnits.length === 1 &&
      normalizeDecimal(baseUnits[0].conversionToBaseUnit) !== "1"
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Base unit conversion must be exactly 1.",
        path: ["units"],
      });
    }

    // Unit names must be unique within a product.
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

    // Barcodes must be unique within a product.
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

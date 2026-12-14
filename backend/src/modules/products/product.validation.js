
import { z } from "zod";
import AppError from "../../utils/appError.js";
// --------------------------------------------------
// DECIMAL VALIDATION HELPERS
// --------------------------------------------------

const createDecimalSchema = ({
  maxIntegerDigits,
  maxDecimalPlaces,
  positive = false,
}) => {
  const decimalPattern = new RegExp(`^\\d+(?:\\.\\d{1,${maxDecimalPlaces}})?$`);

  return z
    .union([z.string(), z.number().finite()])
    .transform((value) => String(value).trim())
    .pipe(
      z
        .string()
        .min(1, "A decimal value is required.")
        .regex(
          decimalPattern,
          `Enter a valid decimal with at most ${maxDecimalPlaces} decimal places.`,
        )
        .refine((value) => {
          const integerPart = value.split(".")[0];
          const normalizedInteger = integerPart.replace(/^0+(?=\d)/, "");

          return normalizedInteger.length <= maxIntegerDigits;
        }, "The integer part exceeds the allowed maximum.")
        .refine((value) => {
          if (!positive) return true;
          return /[1-9]/.test(value);
        }, "Value must be greater than zero."),
    );
};

// Decimal(14,6): 8 integer digits, 6 decimal places.
const decimal14_6 = createDecimalSchema({
  maxIntegerDigits: 8,
  maxDecimalPlaces: 6,
  positive: true,
});

// Decimal(14,3): 11 integer digits, 3 decimal places.
const reorderLevelSchema = createDecimalSchema({
  maxIntegerDigits: 11,
  maxDecimalPlaces: 3,
});

// Normalize decimals for exact comparisons.
const normalizeDecimal = (value) => {
  const [integerPart, decimalPart = ""] = String(value).split(".");

  const normalizedInteger = integerPart.replace(/^0+(?=\d)/, "");

  const normalizedDecimal = decimalPart.replace(/0+$/, "");

  return normalizedDecimal
    ? `${normalizedInteger}.${normalizedDecimal}`
    : normalizedInteger;
};

// --------------------------------------------------
// SHARED PRODUCT UNIT SCHEMA
// --------------------------------------------------

const productUnitSchema = z
  .object({
    name: z.string().trim().min(1).max(50),

    abbreviation: z.string().trim().max(20).nullable().optional(),

    barcode: z.string().trim().min(1).max(100).nullable().optional(),

    conversionToBaseUnit: decimal14_6,

    isBaseUnit: z.boolean().default(false),

    isSellable: z.boolean().default(true),

    isPurchasable: z.boolean().default(false),
  })
  .strict();

// --------------------------------------------------
// MEDICINE DETAILS
// --------------------------------------------------

const medicineDetailsSchema = z
  .object({
    genericName: z.string().trim().max(150).nullable().optional(),

    strength: z.string().trim().max(50).nullable().optional(),

    dosageForm: z.string().trim().max(50).nullable().optional(),

    requiresPrescription: z.boolean().default(false),
  })
  .strict();

// Update accepts partial medicine details.
const updateMedicineDetailsSchema = medicineDetailsSchema.partial();

// --------------------------------------------------
// COSMETIC DETAILS
// --------------------------------------------------

const cosmeticDetailsSchema = z
  .object({
    productType: z.string().trim().max(100).nullable().optional(),

    skinType: z.string().trim().max(100).nullable().optional(),

    hairType: z.string().trim().max(100).nullable().optional(),

    ingredients: z.string().trim().max(2000).nullable().optional(),

    shade: z.string().trim().max(100).nullable().optional(),

    netContent: createDecimalSchema({
      maxIntegerDigits: 11,
      maxDecimalPlaces: 3,
      positive: true,
    })
      .nullable()
      .optional(),

    netContentUnit: z.string().trim().max(30).nullable().optional(),
  })
  .strict();

const updateCosmeticDetailsSchema = cosmeticDetailsSchema.partial();

// --------------------------------------------------
// SHARED PRODUCT FIELDS
// --------------------------------------------------

const productFieldsSchema = z
  .object({
    name: z.string().trim().min(2).max(150),

    sku: z.string().trim().min(2).max(50),

    description: z.string().trim().max(1000).nullable().optional(),

    imageUrl: z.string().url().nullable().optional(),

    imageFileId: z.string().trim().max(255).nullable().optional(),

    reorderLevel: reorderLevelSchema,

    categoryId: z.string().uuid(),

    subcategoryId: z.string().uuid().nullable().optional(),

    brandId: z.string().uuid().nullable().optional(),
  })
  .strict();

// --------------------------------------------------
// CREATE PRODUCT
// --------------------------------------------------

export const createProductSchema = productFieldsSchema
  .extend({
    reorderLevel: reorderLevelSchema.default("10"),

    medicineDetails: medicineDetailsSchema.optional(),

    cosmeticDetails: cosmeticDetailsSchema.optional(),

    units: z.array(productUnitSchema).min(1),
  })
  .superRefine((data, ctx) => {
    // Exactly one base unit is required.
    const baseUnits = data.units.filter((unit) => unit.isBaseUnit);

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
    const names = data.units.map((unit) => unit.name.toLowerCase());

    if (new Set(names).size !== names.length) {
      ctx.addIssue({
        code: "custom",
        message: "Unit names must be unique within a product.",
        path: ["units"],
      });
    }

    // Barcodes must be unique within a product.
    const barcodes = data.units.map((unit) => unit.barcode).filter(Boolean);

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

const updateProductFieldsSchema = z
  .object({
    name: productFieldsSchema.shape.name.optional(),

    sku: productFieldsSchema.shape.sku.optional(),

    description: productFieldsSchema.shape.description,

    imageUrl: productFieldsSchema.shape.imageUrl,

    imageFileId: productFieldsSchema.shape.imageFileId,

    reorderLevel: reorderLevelSchema.optional(),

    categoryId: z.string().uuid().optional(),

    subcategoryId: z.string().uuid().nullable().optional(),

    brandId: z.string().uuid().nullable().optional(),

    medicineDetails: updateMedicineDetailsSchema.optional(),

    cosmeticDetails: updateCosmeticDetailsSchema.optional(),
  })
  .strict();

export const updateProductSchema = updateProductFieldsSchema.refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided.",
  },
);

// --------------------------------------------------
// ID SCHEMAS
// --------------------------------------------------

export const productIdSchema = z
  .object({
    id: z.string().uuid("Invalid product ID."),
  })
  .strict();

const productAndUnitIdSchema = z
  .object({
    id: z.string().uuid("Invalid product ID."),
    unitId: z.string().uuid("Invalid product unit ID."),
  })
  .strict();

// --------------------------------------------------
// PRODUCT UNIT CREATE
// --------------------------------------------------

const createProductUnitSchema = z
  .object({
    name: z.string().trim().min(1).max(50),

    abbreviation: z.string().trim().max(20).nullable().optional(),

    barcode: z.string().trim().min(1).max(100).nullable().optional(),

    conversionToBaseUnit: decimal14_6,

    isSellable: z.boolean().default(true),

    isPurchasable: z.boolean().default(false),
  })
  .strict();

// --------------------------------------------------
// PRODUCT UNIT UPDATE
// --------------------------------------------------

const updateProductUnitSchema = z
  .object({
    name: z.string().trim().min(1).max(50).optional(),

    abbreviation: z.string().trim().max(20).nullable().optional(),

    barcode: z.string().trim().min(1).max(100).nullable().optional(),

    conversionToBaseUnit: decimal14_6.optional(),

    isSellable: z.boolean().optional(),

    isPurchasable: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });
 const uuidSchema = z.string().uuid();
 const getProductsQuerySchema = z
  .object({
    // Search
    search: z
      .string()
      .trim()
      .max(150, "Search cannot exceed 150 characters.")
      .optional(),

    // Filters
    categoryId: uuidSchema.optional(),
   
    subcategoryId: uuidSchema.optional(),
    brandId: uuidSchema.optional(),

    productProfile: z.enum(["MEDICINE", "COSMETIC", "GENERAL"]).optional(),

    status: z.enum(["ACTIVE", "INACTIVE", "ALL"]).default("ALL"),

    // Pagination
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),

    // Sorting
    sortBy: z
      .enum(["name", "sku", "createdAt", "updatedAt", "reorderLevel"])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

export const validateGetProductsQuery = (req, res, next) => {
  const result = getProductsQuerySchema.safeParse(req.query);

  if (!result.success) {
    return next(new AppError("Invalid product query parameters.", 400));
  }

  // Express 5 exposes req.query through a getter.
  // Keep validated query values separately.
  req.validatedQuery = result.data;

  next();
};

// --------------------------------------------------
// VALIDATION MIDDLEWARE HELPER
// --------------------------------------------------


const validate = (schema, message, source = "body") => {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return res.status(400).json({
        status: "fail",
        message,
        errors: result.error.flatten(),
      });
    }

    if (source === "body") {
      req.body = result.data;
    }

    if (source === "params") {
      req.params = result.data;
    }

    next();
  };
};


// --------------------------------------------------
// EXPORTED VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateProduct = validate(
  createProductSchema,
  "Invalid product data.",
);

export const validateUpdateProduct = validate(
  updateProductSchema,
  "Invalid product data.",
);

export const validateProductId = validate(
  productIdSchema,
  "Invalid product ID.",
  "params",
);

export const validateCreateProductUnit = validate(
  createProductUnitSchema,
  "Invalid product unit data.",
);

export const validateUpdateProductUnit = validate(
  updateProductUnitSchema,
  "Invalid product unit data.",
);

export const validateProductAndUnitId = validate(
  productAndUnitIdSchema,
  "Invalid product or unit ID.",
  "params",
);

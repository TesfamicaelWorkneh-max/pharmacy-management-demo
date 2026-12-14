import { z } from "zod";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const optionalText = (maxLength) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .transform((value) => value || null);

const dateTimeSchema = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

const dateRangeFields = {
  startDate: dateTimeSchema.optional(),
  endDate: dateTimeSchema.optional(),
};

const validateDateRange = (data, ctx) => {
  const { startDate, endDate } = data;

  if (Boolean(startDate) !== Boolean(endDate)) {
    ctx.addIssue({
      code: "custom",
      message: "Both startDate and endDate must be provided together.",
      path: [startDate ? "endDate" : "startDate"],
    });

    return;
  }

  if (startDate && endDate && startDate >= endDate) {
    ctx.addIssue({
      code: "custom",
      message: "Start date must be earlier than end date.",
      path: ["startDate"],
    });
  }
};

// --------------------------------------------------
// CREATE REQUEST
// --------------------------------------------------

export const createProductRequestSchema = z
  .object({
    productName: z
      .string()
      .trim()
      .min(2, "Product name must contain at least 2 characters.")
      .max(150, "Product name cannot exceed 150 characters."),

    strength: optionalText(80),

    dosageForm: optionalText(80),

    brandName: optionalText(120),

    requestedQuantity: z
      .string()
      .regex(
        /^(?:0|[1-9]\d{0,10})(?:\.\d{1,3})?$/,
        "Requested quantity must be a positive number with at most 3 decimal places."
      )
      .refine(
        (value) => Number(value) > 0,
        "Requested quantity must be greater than zero."
      )
      .optional()
      .nullable(),

    quantityUnit: optionalText(40),

    notes: optionalText(500),
  })
  .strict();

// --------------------------------------------------
// LIST REQUESTS
// --------------------------------------------------

export const listProductRequestsSchema = z
  .object({
    ...dateRangeFields,

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()
  .superRefine(validateDateRange);

// --------------------------------------------------
// DEMAND ANALYTICS
// --------------------------------------------------

export const productDemandAnalyticsSchema = z
  .object({
    ...dateRangeFields,

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict()
  .superRefine(validateDateRange);
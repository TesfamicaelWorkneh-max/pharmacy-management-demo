
import { z } from "zod";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// COMMON SCHEMAS
// --------------------------------------------------

const dateRangeFields = {
  startDate: z
    .string()
    .datetime({ offset: true })
    .transform((value) => new Date(value)),

  endDate: z
    .string()
    .datetime({ offset: true })
    .transform((value) => new Date(value)),
};

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const validateDateRange = (schema) =>
  schema.refine(
    ({ startDate, endDate }) => startDate < endDate,
    {
      message: "Start date must be earlier than end date.",
      path: ["endDate"],
    },
  );

// --------------------------------------------------
// ENDPOINT SCHEMAS
// --------------------------------------------------

const overviewQuerySchema = validateDateRange(
  z.object(dateRangeFields).strict(),
);

const profitTrendQuerySchema = validateDateRange(
  z.object({
    ...dateRangeFields,
    period: z.enum(["day", "week", "month", "year"]).default("day"),
  }).strict(),
);

const productProfitabilityQuerySchema = validateDateRange(
  z.object({
    ...dateRangeFields,
    ...paginationFields,
    productId: z.string().uuid().optional(),
  }).strict(),
);

const categoryProfitabilityQuerySchema = validateDateRange(
  z.object({
    ...dateRangeFields,
    ...paginationFields,
    categoryId: z.string().uuid().optional(),
  }).strict(),
);

const salesQuerySchema = validateDateRange(
  z.object({
    ...dateRangeFields,
    ...paginationFields,
  }).strict(),
);

const returnsQuerySchema = validateDateRange(
  z.object({
    ...dateRangeFields,
    ...paginationFields,
  }).strict(),
);

const comparisonQuerySchema = validateDateRange(
  z.object(dateRangeFields).strict(),
);

// --------------------------------------------------
// COMPLETE REPORT EXPORT SCHEMA
// --------------------------------------------------

const reportExportQuerySchema = validateDateRange(
  z.object({
    ...dateRangeFields,
    period: z.enum(["day", "week", "month", "year"]).default("day"),
  }).strict(),
);

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => issue.message)
      .join(". ");

    return next(new AppError(message, 400));
  }

  req.validatedQuery = result.data;

  next();
};

// --------------------------------------------------
// EXPORTED VALIDATORS
// --------------------------------------------------

export const validateOverviewQuery =
  validateQuery(overviewQuerySchema);

export const validateProfitTrendQuery =
  validateQuery(profitTrendQuerySchema);

export const validateProductProfitabilityQuery =
  validateQuery(productProfitabilityQuerySchema);

export const validateCategoryProfitabilityQuery =
  validateQuery(categoryProfitabilityQuerySchema);

export const validateSalesQuery =
  validateQuery(salesQuerySchema);

export const validateReturnsQuery =
  validateQuery(returnsQuerySchema);

export const validateComparisonQuery =
  validateQuery(comparisonQuerySchema);

export const validateReportExportQuery =
  validateQuery(reportExportQuerySchema);

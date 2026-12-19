
import { z } from "zod";

// --------------------------------------------------
// SELLING PRICE
// Decimal(12, 2): 10 integer digits, 2 decimal places.
// --------------------------------------------------

const sellingPriceSchema = z
  .union([z.string(), z.number().finite()])
  .transform((value) => String(value).trim())
  .pipe(
    z
      .string()
      .min(1, "Selling price is required.")
      .regex(
        /^\d+(?:\.\d{1,2})?$/,
        "Enter a valid price with at most 2 decimal places."
      )
      .refine((value) => {
        const integerPart = value.split(".")[0];
        const normalizedInteger = integerPart.replace(
          /^0+(?=\d)/,
          ""
        );

        return normalizedInteger.length <= 10;
      }, "Selling price exceeds the allowed maximum.")
      .refine(
        (value) => /[1-9]/.test(value),
        "Selling price must be greater than zero."
      )
  );

// --------------------------------------------------
// BATCH ID
// --------------------------------------------------

export const batchPriceParamsSchema = z
  .object({
    batchId: z.string().uuid("Invalid product batch ID."),
  })
  .strict();

// --------------------------------------------------
// UPDATE BATCH SELLING PRICES
// --------------------------------------------------

export const updateBatchPricesSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .max(500, "Reason cannot exceed 500 characters.")
      .nullable()
      .optional(),

    unitPrices: z
      .array(
        z
          .object({
            productUnitId: z.string().uuid(
              "Invalid product unit ID."
            ),

            sellingPrice: sellingPriceSchema,
          })
          .strict()
      )
      .min(1, "At least one selling price is required."),
  })
  .strict()
  .superRefine((data, ctx) => {
    const unitIds = data.unitPrices.map(
      (item) => item.productUnitId
    );

    if (new Set(unitIds).size !== unitIds.length) {
      ctx.addIssue({
        code: "custom",
        message: "Duplicate product units are not allowed.",
        path: ["unitPrices"],
      });
    }
  });

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateUpdateBatchPrices = (req, res, next) => {
  const paramsResult = batchPriceParamsSchema.safeParse(
    req.params
  );

  if (!paramsResult.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product batch ID.",
      errors: paramsResult.error.flatten(),
    });
  }

  const bodyResult = updateBatchPricesSchema.safeParse(
    req.body
  );

  if (!bodyResult.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid batch selling-price data.",
      errors: bodyResult.error.flatten(),
    });
  }

  req.body = bodyResult.data;

  next();
};

export const validateBatchPriceParams = (req, res, next) => {
  const result = batchPriceParamsSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid product batch ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

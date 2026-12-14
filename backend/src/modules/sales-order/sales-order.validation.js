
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
        .refine((value) => {
          const integerPart = value.split(".")[0];
          const normalizedInteger =
            integerPart.replace(/^0+(?=\d)/, "");

          return normalizedInteger.length <= maxIntegerDigits;
        }, "The integer part exceeds the allowed maximum.")
        .refine((value) => {
          if (!positive) return true;

          return /[1-9]/.test(value);
        }, "Value must be greater than zero.")
    );
};

// Decimal(14, 3): 11 integer digits, 3 decimal places.
const quantitySchema = createDecimalSchema({
  maxIntegerDigits: 11,
  maxDecimalPlaces: 3,
  positive: true,
});

// --------------------------------------------------
// SHARED TEXT FIELDS
// --------------------------------------------------

const notesSchema = z
  .string()
  .trim()
  .max(500, "Notes cannot exceed 500 characters.")
  .nullable()
  .optional();

// --------------------------------------------------
// SALES ORDER ITEM
// --------------------------------------------------

const salesOrderItemSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),

  productUnitId: z.string().uuid("Invalid product unit ID."),

  quantity: quantitySchema,
}).strict();

// --------------------------------------------------
// CREATE SALES ORDER
// --------------------------------------------------

export const createSalesOrderSchema = z.object({
  sellerNotes: notesSchema,

  items: z
    .array(salesOrderItemSchema)
    .min(1, "A sales order must contain at least one item.")
    .max(100, "A sales order cannot contain more than 100 items."),
}).strict().superRefine((data, ctx) => {
  // One product can appear only once in an order.
  // If the same product is added again, the service
  // should update its existing quantity instead.
  const productIds = data.items.map((item) => item.productId);

  if (new Set(productIds).size !== productIds.length) {
    ctx.addIssue({
      code: "custom",
      message: "A product can only appear once in a sales order.",
      path: ["items"],
    });
  }
});

// --------------------------------------------------
// ADD SALES ORDER ITEM
// --------------------------------------------------

export const addSalesOrderItemSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),

  productUnitId: z.string().uuid("Invalid product unit ID."),

  quantity: quantitySchema,
}).strict();

// --------------------------------------------------
// UPDATE SALES ORDER ITEM
// --------------------------------------------------

export const updateSalesOrderItemSchema = z.object({
  quantity: quantitySchema,
}).strict();

// --------------------------------------------------
// UPDATE SALES ORDER NOTES
// --------------------------------------------------

export const updateSalesOrderNotesSchema = z.object({
  sellerNotes: notesSchema,
  cashierNotes: notesSchema,
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided.",
  }
);

// --------------------------------------------------
// RETURN ORDER TO SELLER / CANCEL ORDER
// --------------------------------------------------

const reasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "A reason must contain at least 3 characters.")
    .max(500, "Reason cannot exceed 500 characters."),
}).strict();

export const returnSalesOrderSchema = reasonSchema;

export const cancelSalesOrderSchema = reasonSchema;

// --------------------------------------------------
// SALES ORDER ID
// --------------------------------------------------

export const salesOrderIdSchema = z.object({
  orderId: z.string().uuid("Invalid sales order ID."),
});

// --------------------------------------------------
// SALES ORDER ITEM ID
// --------------------------------------------------

export const salesOrderItemIdSchema = z.object({
  orderId: z.string().uuid("Invalid sales order ID."),

  itemId: z.string().uuid("Invalid sales order item ID."),
});

// --------------------------------------------------
// VALIDATION MIDDLEWARE HELPER
// --------------------------------------------------

const validateBody = (schema, message) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message,
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateSalesOrder = validateBody(
  createSalesOrderSchema,
  "Invalid sales order data."
);

export const validateAddSalesOrderItem = validateBody(
  addSalesOrderItemSchema,
  "Invalid sales order item data."
);

export const validateUpdateSalesOrderItem = validateBody(
  updateSalesOrderItemSchema,
  "Invalid sales order item data."
);

export const validateUpdateSalesOrderNotes = validateBody(
  updateSalesOrderNotesSchema,
  "Invalid sales order notes."
);

export const validateReturnSalesOrder = validateBody(
  returnSalesOrderSchema,
  "Invalid sales order return data."
);

export const validateCancelSalesOrder = validateBody(
  cancelSalesOrderSchema,
  "Invalid sales order cancellation data."
);

// --------------------------------------------------
// PARAMETER VALIDATION
// --------------------------------------------------

export const validateSalesOrderId = (req, res, next) => {
  const result = salesOrderIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid sales order ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

export const validateSalesOrderItemId = (req, res, next) => {
  const result = salesOrderItemIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid sales order or item ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

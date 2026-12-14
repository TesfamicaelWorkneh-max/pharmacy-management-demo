
import { z } from "zod";

// --------------------------------------------------
// SHARED SUPPLIER FIELDS
// --------------------------------------------------

const supplierFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Supplier name must contain at least 2 characters.")
    .max(150, "Supplier name cannot exceed 150 characters."),

  phone: z
    .string()
    .trim()
    .max(30, "Phone number cannot exceed 30 characters.")
    .nullable()
    .optional(),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(150, "Email cannot exceed 150 characters.")
    .nullable()
    .optional(),

  address: z
    .string()
    .trim()
    .max(250, "Address cannot exceed 250 characters.")
    .nullable()
    .optional(),

  contactName: z
    .string()
    .trim()
    .max(100, "Contact name cannot exceed 100 characters.")
    .nullable()
    .optional(),

  notes: z
    .string()
    .trim()
    .max(500, "Notes cannot exceed 500 characters.")
    .nullable()
    .optional(),
}).strict();

// --------------------------------------------------
// CREATE SUPPLIER
// --------------------------------------------------

export const createSupplierSchema = supplierFieldsSchema;

// --------------------------------------------------
// UPDATE SUPPLIER
// --------------------------------------------------

export const updateSupplierSchema = supplierFieldsSchema
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// --------------------------------------------------
// SUPPLIER ID
// --------------------------------------------------

export const supplierIdSchema = z.object({
  supplierId: z.string().uuid("Invalid supplier ID."),
}).strict();

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCreateSupplier = (req, res, next) => {
  const result = createSupplierSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid supplier data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateUpdateSupplier = (req, res, next) => {
  const result = updateSupplierSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid supplier data.",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};

export const validateSupplierId = (req, res, next) => {
  const result = supplierIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid supplier ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

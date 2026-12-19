
import { z } from "zod";
import AppError from "../../utils/appError.js";

const uuidSchema = z.string().uuid("Invalid batch ID.");

const reasonSchema = z
  .string()
  .trim()
  .min(3, "Reason must contain at least 3 characters.")
  .max(500, "Reason cannot exceed 500 characters.");

const notesSchema = z
  .string()
  .trim()
  .max(1000, "Notes cannot exceed 1000 characters.")
  .nullable()
  .optional();

const batchIdSchema = z.object({
  batchId: uuidSchema,
});

const statusChangeSchema = z.object({
  reason: reasonSchema,
  notes: notesSchema,
});

const querySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
});

const validate = (schema, source) => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    return next(
      new AppError(
        result.error.issues[0]?.message || "Invalid request data.",
        400,
      ),
    );
  }

  if (source !== "query") {
    req[source] = result.data;
  }

  next();
};
export const validateQuarantineBatchId = validate(
  batchIdSchema,
  "params",
);

export const validateQuarantineStatusChange = validate(
  statusChangeSchema,
  "body",
);

export const validateQuarantineQuery = validate(
  querySchema,
  "query",
);

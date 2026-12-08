
import { z } from "zod";

// --------------------------------------------------
// ID SCHEMA
// --------------------------------------------------

const productIdSchema = z.object({
  id: z.string().uuid("Invalid product ID."),
});

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateInventoryProductId = (req, res, next) => {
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

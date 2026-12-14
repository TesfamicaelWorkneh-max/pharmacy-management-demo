
import { z } from "zod";

// --------------------------------------------------
// SALES ORDER ID
// --------------------------------------------------

const checkoutOrderIdSchema = z.object({
  orderId: z.string().uuid("Invalid sales order ID."),
});

// --------------------------------------------------
// VALIDATION MIDDLEWARE
// --------------------------------------------------

export const validateCheckoutOrderId = (
  req,
  res,
  next
) => {
  const result = checkoutOrderIdSchema.safeParse(
    req.params
  );

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid sales order ID.",
      errors: result.error.flatten(),
    });
  }

  next();
};

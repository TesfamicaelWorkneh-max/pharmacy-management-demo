
import * as checkoutService from "./checkout.service.js";

// --------------------------------------------------
// GET CHECKOUT QUOTATION
// --------------------------------------------------

export const getCheckoutQuote = async (req, res) => {
  const quote = await checkoutService.getCheckoutQuote(
    req.params.orderId,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Checkout quotation generated successfully.",
    data: {
      quote,
    },
  });
};

// --------------------------------------------------
// FINALIZE CHECKOUT
// --------------------------------------------------

export const finalizeCheckout = async (req, res) => {
  const sale = await checkoutService.finalizeCheckout(
    req.params.orderId,
    req.user
  );

  res.status(201).json({
    status: "success",
    message: "Checkout completed successfully.",
    data: {
      sale,
    },
  });
};

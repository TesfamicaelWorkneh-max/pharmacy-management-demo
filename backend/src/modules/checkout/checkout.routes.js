
import { Router } from "express";

import * as checkoutController from "./checkout.controller.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCheckoutOrderId,
} from "./checkout.validation.js";

const router = Router();

// All checkout endpoints require authentication.
router.use(authenticate);

// --------------------------------------------------
// GET CHECKOUT QUOTATION
// --------------------------------------------------

router.get(
  "/orders/:orderId/quote",
  authorize("CASHIER"),
  validateCheckoutOrderId,
  checkoutController.getCheckoutQuote
);

// --------------------------------------------------
// FINALIZE CHECKOUT
// --------------------------------------------------

router.post(
  "/orders/:orderId/finalize",
  authorize("CASHIER"),
  validateCheckoutOrderId,
  checkoutController.finalizeCheckout
);

export default router;

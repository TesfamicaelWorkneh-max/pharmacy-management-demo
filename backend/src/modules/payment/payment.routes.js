
import { Router } from "express";

import * as paymentController from "./payment.controller.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreatePayment,
  validateFailPayment,
  validateVoidPayment,
  validatePaymentId,
  validatePaymentOrderId,
} from "./payment.validation.js";

const router = Router();

// All payment endpoints require authentication.
router.use(authenticate);

// --------------------------------------------------
// GET PAYMENT HISTORY
// --------------------------------------------------

router.get(
  "/orders/:orderId",
  authorize("CASHIER"),
  validatePaymentOrderId,
  paymentController.getPaymentsForOrder
);

// --------------------------------------------------
// CREATE PAYMENT
// --------------------------------------------------

router.post(
  "/orders/:orderId",
  authorize("CASHIER"),
  validatePaymentOrderId,
  validateCreatePayment,
  paymentController.createPayment
);

// --------------------------------------------------
// CONFIRM PAYMENT
// --------------------------------------------------

router.post(
  "/orders/:orderId/:paymentId/confirm",
  authorize("CASHIER"),
  validatePaymentId,
  paymentController.confirmPayment
);

// --------------------------------------------------
// FAIL PAYMENT
// --------------------------------------------------

router.post(
  "/orders/:orderId/:paymentId/fail",
  authorize("CASHIER"),
  validatePaymentId,
  validateFailPayment,
  paymentController.failPayment
);

// --------------------------------------------------
// VOID PAYMENT
// --------------------------------------------------

router.post(
  "/orders/:orderId/:paymentId/void",
  authorize("CASHIER"),
  validatePaymentId,
  validateVoidPayment,
  paymentController.voidPayment
);

export default router;

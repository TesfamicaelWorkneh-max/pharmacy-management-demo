import { Router } from "express";

import * as returnsController from "./returns.controller.js";
import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreateSaleReturn,
  validateApproveSaleReturn,
  validateRejectSaleReturn,
  validateRecordRefund,
  validateSaleId,
  validateReturnId,
} from "./returns.validation.js";

const router = Router();

router.use(authenticate);

// Cashiers and managers can inspect the return register.
router.get(
  "/",
  authorize("CASHIER", "MANAGER"),
  returnsController.getAllReturns
);

router.get(
  "/:returnId",
  authorize("CASHIER", "MANAGER"),
  validateReturnId,
  returnsController.getReturnById
);

// Cashier checks which sold batch allocations still have returnable quantity.
router.get(
  "/sales/:saleId/eligible-items",
  authorize("CASHIER"),
  validateSaleId,
  returnsController.getEligibleSaleItems
);

// Cashier registers a request. It does not change stock or issue money.
router.post(
  "/sales/:saleId",
  authorize("CASHIER"),
  validateSaleId,
  validateCreateSaleReturn,
  returnsController.createReturn
);

// Manager inspects condition and chooses the disposition of each approved line.
router.post(
  "/:returnId/approve",
  authorize("MANAGER"),
  validateReturnId,
  validateApproveSaleReturn,
  returnsController.approveReturn
);

router.post(
  "/:returnId/reject",
  authorize("MANAGER"),
  validateReturnId,
  validateRejectSaleReturn,
  returnsController.rejectReturn
);

// Cashier records actual payout. Multiple partial payouts are supported.
router.post(
  "/:returnId/refunds",
  authorize("CASHIER"),
  validateReturnId,
  validateRecordRefund,
  returnsController.recordRefund
);

export default router;

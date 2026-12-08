
import { Router } from "express";

import * as stockReceiptController from "./stock-receipt.controller.js";
import * as openingBalanceController from "./opening-balance.controller.js";
import {
  validateCreateStockReceipt,
  validateUpdateStockReceipt,
  validateStockReceiptId,
} from "./stock-receipt.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
const router = Router();
// All stock receipt routes require authentication.
router.use(authenticate);
router.post(
  "/opening-balances/initialize",
  authorize("MANAGER"),
  openingBalanceController.initializeOpeningBalances
);
// Create a draft stock receipt - Manager only.
router.post(
  "/",
  authorize("MANAGER"),
  validateCreateStockReceipt,
  stockReceiptController.createStockReceipt
);

// Retrieve all stock receipts - Manager only.
router.get(
  "/",
  authorize("MANAGER"),
  stockReceiptController.getAllStockReceipts
);

// Retrieve one stock receipt - Manager only.
router.get(
  "/:receiptId",
  authorize("MANAGER"),
  validateStockReceiptId,
  stockReceiptController.getStockReceiptById
);

// Update a draft stock receipt - Manager only.
router.patch(
  "/:receiptId",
  authorize("MANAGER"),
  validateStockReceiptId,
  validateUpdateStockReceipt,
  stockReceiptController.updateStockReceipt
);

// Post a draft stock receipt - Manager only.
router.post(
  "/:receiptId/post",
  authorize("MANAGER"),
  validateStockReceiptId,
  stockReceiptController.postStockReceipt
);

export default router;

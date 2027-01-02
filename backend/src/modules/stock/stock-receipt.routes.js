
import { Router } from "express";

import * as stockReceiptController from "./stock-receipt.controller.js";
import * as openingBalanceController from "./opening-balance.controller.js";
import * as stockReceiptImportController from "./import/stock-receipt-import.controller.js";
import {
  uploadStockReceiptDocument,
} from "./import/upload.middleware.js";
import {
  validateCreateStockReceipt,
  validateUpdateStockReceipt,
  validateStockReceiptId,
  validateCreateSupplierPayment,
} from "./stock-receipt.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

router.use(authenticate);

// --------------------------------------------------
// OPENING BALANCES
// --------------------------------------------------

router.post(
  "/opening-balances/initialize",
  authorize("MANAGER"),
  openingBalanceController.initializeOpeningBalances
);

// --------------------------------------------------
// CREATE STOCK RECEIPT
// --------------------------------------------------

router.post(
  "/",
  authorize("MANAGER"),
  validateCreateStockReceipt,
  stockReceiptController.createStockReceipt
);

// --------------------------------------------------
// GET ALL STOCK RECEIPTS
// --------------------------------------------------

router.get(
  "/",
  authorize("MANAGER"),
  stockReceiptController.getAllStockReceipts
);

// --------------------------------------------------
// SUPPLIER PAYMENTS
// --------------------------------------------------

router.post(
  "/:receiptId/payments",
  authorize("MANAGER"),
  validateStockReceiptId,
  validateCreateSupplierPayment,
  stockReceiptController.recordSupplierPayment
);

router.get(
  "/:receiptId/payments",
  authorize("MANAGER"),
  validateStockReceiptId,
  stockReceiptController.getSupplierPayments
);

// --------------------------------------------------
// GET STOCK RECEIPT BY ID
// --------------------------------------------------
// --------------------------------------------------
// BULK STOCK RECEIPT IMPORT PREVIEW
// --------------------------------------------------

router.post(
  "/import/preview",
  authorize("MANAGER"),
  uploadStockReceiptDocument,
  stockReceiptImportController.previewImport
);
router.get(
  "/:receiptId",
  authorize("MANAGER"),
  validateStockReceiptId,
  stockReceiptController.getStockReceiptById
);

// --------------------------------------------------
// UPDATE DRAFT STOCK RECEIPT
// --------------------------------------------------

router.patch(
  "/:receiptId",
  authorize("MANAGER"),
  validateStockReceiptId,
  validateUpdateStockReceipt,
  stockReceiptController.updateStockReceipt
);

// --------------------------------------------------
// DELETE DRAFT STOCK RECEIPT
// --------------------------------------------------

router.delete(
  "/:receiptId",
  authorize("MANAGER"),
  validateStockReceiptId,
  stockReceiptController.deleteStockReceipt
);

// --------------------------------------------------
// POST STOCK RECEIPT
// --------------------------------------------------

router.post(
  "/:receiptId/post",
  authorize("MANAGER"),
  validateStockReceiptId,
  stockReceiptController.postStockReceipt
);

export default router;

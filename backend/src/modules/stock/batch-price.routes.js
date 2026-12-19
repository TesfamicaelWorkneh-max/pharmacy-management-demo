
import { Router } from "express";

import * as batchPriceController from "./batch-price.controller.js";

import {
  validateUpdateBatchPrices,
  validateBatchPriceParams,
} from "./batch-price.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

// --------------------------------------------------
// UPDATE BATCH SELLING PRICES
// PATCH /api/stock/prices/batches/:batchId
// MANAGER ONLY
// --------------------------------------------------

router.patch(
  "/batches/:batchId",
  authenticate,
  authorize("MANAGER"),
  validateUpdateBatchPrices,
  batchPriceController.updateBatchPrices
);

// --------------------------------------------------
// GET CURRENT BATCH SELLING PRICES
// GET /api/stock/prices/batches/:batchId
// MANAGER ONLY
// --------------------------------------------------

router.get(
  "/batches/:batchId",
  authenticate,
  authorize("MANAGER"),
  validateBatchPriceParams,
  batchPriceController.getCurrentBatchPrices
);

// --------------------------------------------------
// GET BATCH PRICE HISTORY
// GET /api/stock/prices/batches/:batchId/history
// MANAGER ONLY
// --------------------------------------------------

router.get(
  "/batches/:batchId/history",
  authenticate,
  authorize("MANAGER"),
  validateBatchPriceParams,
  batchPriceController.getBatchPriceHistory
);

export default router;

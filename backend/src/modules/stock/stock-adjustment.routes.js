
import { Router } from "express";

import * as stockAdjustmentController from "./stock-adjustment.controller.js";

import {
  validateCreateStockAdjustment,
  validateUpdateStockAdjustment,
  validateStockAdjustmentId,
} from "./stock-adjustment.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

// All stock adjustment routes require authentication.
router.use(authenticate);

// Create a draft stock adjustment - Manager only.
router.post(
  "/",
  authorize("MANAGER"),
  validateCreateStockAdjustment,
  stockAdjustmentController.createStockAdjustment
);

// Retrieve all stock adjustments - Manager only.
router.get(
  "/",
  authorize("MANAGER"),
  stockAdjustmentController.getAllStockAdjustments
);

// Retrieve one stock adjustment - Manager only.
router.get(
  "/:adjustmentId",
  authorize("MANAGER"),
  validateStockAdjustmentId,
  stockAdjustmentController.getStockAdjustmentById
);

// Update a draft stock adjustment - Manager only.
router.patch(
  "/:adjustmentId",
  authorize("MANAGER"),
  validateStockAdjustmentId,
  validateUpdateStockAdjustment,
  stockAdjustmentController.updateStockAdjustment
);

// Post a draft stock adjustment - Manager only.
router.post(
  "/:adjustmentId/post",
  authorize("MANAGER"),
  validateStockAdjustmentId,
  stockAdjustmentController.postStockAdjustment
);

export default router;

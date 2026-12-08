
import { Router } from "express";

import * as inventoryController from "./inventory.controller.js";

import {
  validateInventoryProductId,
} from "./inventory.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

// All inventory routes require authentication.
router.use(authenticate);

// Overall inventory summary is restricted to MANAGER.
router.get(
  "/summary",
  authorize("MANAGER"),
  inventoryController.getInventorySummary
);

// Retrieve inventory for all products.
router.get(
  "/",
  inventoryController.getAllInventory
);

// Retrieve inventory batches for one product.
router.get(
  "/:id/batches",
  validateInventoryProductId,
  inventoryController.getInventoryBatchesByProductId
);

// Retrieve inventory for one product.
router.get(
  "/:id",
  validateInventoryProductId,
  inventoryController.getInventoryByProductId
);

export default router;

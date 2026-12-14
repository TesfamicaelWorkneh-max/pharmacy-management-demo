
import { Router } from "express";

import * as inventoryController from "./inventory.controller.js";
import { validateInventoryProductId } from "./inventory.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// Existing inventory
router.get(
  "/summary",
  authorize("MANAGER"),
  inventoryController.getInventorySummary,
);

router.get(
  "/",
  inventoryController.getAllInventory,
);

// Valuation
router.get(
  "/valuation",
  authorize("MANAGER"),
  inventoryController.getInventoryValuation,
);

router.get(
  "/valuation/products",
  authorize("MANAGER"),
  inventoryController.getInventoryValuationByProduct,
);

router.get(
  "/valuation/categories",
  authorize("MANAGER"),
  inventoryController.getInventoryValuationByCategory,
);

router.get(
  "/valuation/batches",
  authorize("MANAGER"),
  inventoryController.getInventoryValuationByBatch,
);

// Operational reports
router.get(
  "/low-stock",
  authorize("MANAGER"),
  inventoryController.getLowStockReport,
);

router.get(
  "/expiry",
  authorize("MANAGER"),
  inventoryController.getExpiryReport,
);

router.get(
  "/quarantined",
  authorize("MANAGER"),
  inventoryController.getQuarantinedStockReport,
);

// Movement reports
router.get(
  "/movements/summary",
  authorize("MANAGER"),
  inventoryController.getStockMovementSummary,
);

router.get(
  "/movements/report",
  authorize("MANAGER"),
  inventoryController.getStockMovementReport,
);

router.get(
  "/movements",
  authorize("MANAGER"),
  inventoryController.getAllStockMovements,
);

// Adjustment and write-off reports
router.get(
  "/adjustments",
  authorize("MANAGER"),
  inventoryController.getStockAdjustmentReport,
);

router.get(
  "/write-offs",
  authorize("MANAGER"),
  inventoryController.getStockWriteOffReport,
);

// Product-specific routes must remain last.
router.get(
  "/:id/batches",
  validateInventoryProductId,
  inventoryController.getInventoryBatchesByProductId,
);

router.get(
  "/:id",
  validateInventoryProductId,
  inventoryController.getInventoryByProductId,
);

export default router;

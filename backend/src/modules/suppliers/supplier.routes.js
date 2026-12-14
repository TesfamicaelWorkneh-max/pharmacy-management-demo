
import { Router } from "express";

import * as supplierController from "./supplier.controller.js";

import {
  validateCreateSupplier,
  validateUpdateSupplier,
  validateSupplierId,
} from "./supplier.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

router.use(authenticate);
router.use(authorize("MANAGER"));

// --------------------------------------------------
// SUPPLIER ROUTES
// --------------------------------------------------

// Create supplier.
router.post(
  "/",
  validateCreateSupplier,
  supplierController.createSupplier
);

// Get all suppliers.
// ?includeInactive=true includes deactivated suppliers.
router.get(
  "/",
  supplierController.getAllSuppliers
);

// Get supplier details.
router.get(
  "/:supplierId",
  validateSupplierId,
  supplierController.getSupplierById
);

// Update supplier details.
router.patch(
  "/:supplierId",
  validateSupplierId,
  validateUpdateSupplier,
  supplierController.updateSupplier
);

// Activate supplier.
router.patch(
  "/:supplierId/activate",
  validateSupplierId,
  supplierController.activateSupplier
);

// Deactivate supplier.
router.patch(
  "/:supplierId/deactivate",
  validateSupplierId,
  supplierController.deactivateSupplier
);

export default router;

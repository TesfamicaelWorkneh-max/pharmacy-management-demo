import { Router } from "express";
import * as productController from "./product.controller.js";
import {
  validateCreateProduct,
  validateUpdateProduct,
  validateProductId,
  validateCreateProductUnit,
  validateUpdateProductUnit,
  validateProductAndUnitId,
} from "./product.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
const router = Router();

// All product routes require authentication.
router.use(authenticate);

// Create product - Manager only.
router.post(
  "/",
  authorize("MANAGER"),
  validateCreateProduct,
  productController.createProduct
);

// Retrieve all products - Authenticated employees.
router.get(
  "/",
  productController.getAllProducts
);

// Retrieve one product - Authenticated employees.
router.get(
  "/:id",
  validateProductId,
  productController.getProductById
);

// Update product - Manager only.
router.patch(
  "/:id",
  authorize("MANAGER"),
  validateProductId,
  validateUpdateProduct,
  productController.updateProduct
);

// Deactivate product - Manager only.
router.delete(
  "/:id",
  authorize("MANAGER"),
  validateProductId,
  productController.deactivateProduct
);
router.post(
  "/:id/units",
  
  authorize("MANAGER"),
  validateProductId,
  validateCreateProductUnit,
  productController.createProductUnit
);

// Update a packaging unit.
router.patch(
  "/:id/units/:unitId",
  
  authorize("MANAGER"),
  validateProductAndUnitId,
  validateUpdateProductUnit,
  productController.updateProductUnit
);

// Deactivate a packaging unit.
router.delete(
  "/:id/units/:unitId/deactivate",
  authorize("MANAGER"),
  validateProductAndUnitId,
  productController.deactivateProductUnit
);

// Reactivate a packaging unit - Manager only.
router.patch(
  "/:id/units/:unitId/activate",
  authorize("MANAGER"),
  validateProductAndUnitId,
  productController.reactivateProductUnit
);
export default router;

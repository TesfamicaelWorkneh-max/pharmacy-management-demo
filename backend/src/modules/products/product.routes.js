
import { Router } from "express";

import * as productController from "./product.controller.js";

import {
  validateCreateProduct,
  validateUpdateProduct,
  validateProductId,
  validateCreateProductUnit,
  validateUpdateProductUnit,
  validateProductAndUnitId,
  validateGetProductsQuery,
} from "./product.validation.js";
import  authenticate  from "../../middlewares/authenticate.middleware.js";
import  authorize  from "../../middlewares/authorize.middleware.js";

const router = Router();

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

router.use(authenticate);

// --------------------------------------------------
// PRODUCT ROUTES
// --------------------------------------------------

// GET ALL PRODUCTS
router
  .route("/")
  .get(validateGetProductsQuery, productController.getAllProducts)
  .post(
    authorize("MANAGER"),
    validateCreateProduct,
    productController.createProduct
  );
  // GET ALL PRODUCTS WITHOUT PAGINATION
router.get(
  "/all",
  productController.getAllProductsWithoutPagination
);
// GET PRODUCT BY ID
router.get(
  "/:id",
  validateProductId,
  productController.getProductById
);

// UPDATE PRODUCT
router.patch(
  "/:id",
  authorize("MANAGER"),
  validateProductId,
  validateUpdateProduct,
  productController.updateProduct
);

// DEACTIVATE PRODUCT
router.delete(
  "/:id",
  authorize("MANAGER"),
  validateProductId,
  productController.deactivateProduct
);
// REACTIVATE PRODUCT
router.patch(
  "/:id/activate",
  authorize("MANAGER"),
  validateProductId,
  productController.reactivateProduct
);
// --------------------------------------------------
// PRODUCT UNIT ROUTES
// --------------------------------------------------

// CREATE PRODUCT UNIT
router.post(
  "/:id/units",
  authorize("MANAGER"),
  validateProductId,
  validateCreateProductUnit,
  productController.createProductUnit
);

// UPDATE PRODUCT UNIT
router.patch(
  "/:id/units/:unitId",
  authorize("MANAGER"),
  validateProductAndUnitId,
  validateUpdateProductUnit,
  productController.updateProductUnit
);

// DEACTIVATE PRODUCT UNIT
router.delete(
  "/:id/units/:unitId/deactivate",
  authorize("MANAGER"),
  validateProductAndUnitId,
  productController.deactivateProductUnit
);

// REACTIVATE PRODUCT UNIT
router.patch(
  "/:id/units/:unitId/activate",
  authorize("MANAGER"),
  validateProductAndUnitId,
  productController.reactivateProductUnit
);

export default router;

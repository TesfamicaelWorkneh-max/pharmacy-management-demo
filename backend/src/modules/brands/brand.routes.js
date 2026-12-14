import { Router } from "express";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreateBrand,
  validateUpdateBrand,
  validateBrandId,
} from "./brand.validation.js";

import {
  createBrand,
  getAllBrands,
  getBrandById,
  updateBrand,
  deleteBrand,
  deactivateBrand,
  activateBrand,

} from "./brand.controller.js";

const router = Router();

// All brand routes require authentication.
router.use(authenticate);

// Brand collection.
router
  .route("/")
  .get(getAllBrands)
  .post(authorize("MANAGER"), validateCreateBrand, createBrand);

// Individual brand.
router
  .route("/:id")
  .get(validateBrandId, getBrandById)
  .patch(
    authorize("MANAGER"),
    validateBrandId,
    validateUpdateBrand,
    updateBrand
  )
  .delete(authorize("MANAGER"), validateBrandId, deleteBrand);

router.patch(
  "/:id/deactivate",
  authorize("MANAGER"),
  validateBrandId,
  deactivateBrand
);

router.patch(
  "/:id/activate",
  authorize("MANAGER"),
  validateBrandId,
  activateBrand
);

export default router;
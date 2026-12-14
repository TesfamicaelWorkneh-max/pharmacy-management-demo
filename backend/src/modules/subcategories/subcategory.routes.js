import { Router } from "express";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreateSubcategory,
  validateUpdateSubcategory,
  validateSubcategoryId,
  validateGetSubcategoriesQuery,
} from "./subcategory.validation.js";

import {
  createSubcategory,
  getAllSubcategories,
  getSubcategoryById,
  updateSubcategory,
  activateSubcategory,
  deactivateSubcategory,
} from "./subcategory.controller.js";

const router = Router();

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

router.use(authenticate);

// --------------------------------------------------
// SUBCATEGORY COLLECTION
// --------------------------------------------------

// GET all subcategories.
// Optional query: ?categoryId=UUID
router.get(
  "/",
  validateGetSubcategoriesQuery,
  getAllSubcategories
);

// Create subcategory: MANAGER only.
router.post(
  "/",
  authorize("MANAGER"),
  validateCreateSubcategory,
  createSubcategory
);

// --------------------------------------------------
// SUBCATEGORY ACTIVATION
// --------------------------------------------------

// Deactivate subcategory: MANAGER only.
router.patch(
  "/:id/deactivate",
  authorize("MANAGER"),
  validateSubcategoryId,
  deactivateSubcategory
);

// Activate subcategory: MANAGER only.
router.patch(
  "/:id/activate",
  authorize("MANAGER"),
  validateSubcategoryId,
  activateSubcategory
);

// --------------------------------------------------
// INDIVIDUAL SUBCATEGORY
// --------------------------------------------------

// GET subcategory by ID.
router.get(
  "/:id",
  validateSubcategoryId,
  getSubcategoryById
);

// Update subcategory: MANAGER only.
router.patch(
  "/:id",
  authorize("MANAGER"),
  validateSubcategoryId,
  validateUpdateSubcategory,
  updateSubcategory
);

export default router;
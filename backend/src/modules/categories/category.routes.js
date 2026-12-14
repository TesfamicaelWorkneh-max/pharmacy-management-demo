import express from "express";

import {
  validateCreateCategory,
  validateCategoryId,
  validateUpdateCategory,
} from "./category.validation.js";

import {
  createCategory,
  updateCategory,
  deactivateCategory,
  activateCategory,
  getCategoryById,
  getAllCategories,
} from "./category.controller.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = express.Router();

// All category routes require authentication.
router.use(authenticate);

// --------------------------------------------------
// CATEGORY COLLECTION
// --------------------------------------------------

// GET all categories: authenticated employees.
router.get("/", getAllCategories);

// POST create category: MANAGER only.
router.post(
  "/",
  authorize("MANAGER"),
  validateCreateCategory,
  createCategory
);

// --------------------------------------------------
// CATEGORY ACTIVATION
// --------------------------------------------------

// PATCH deactivate category: MANAGER only.
router.patch(
  "/:id/deactivate",
  authorize("MANAGER"),
  validateCategoryId,
  deactivateCategory
);

// PATCH activate category: MANAGER only.
router.patch(
  "/:id/activate",
  authorize("MANAGER"),
  validateCategoryId,
  activateCategory
);

// --------------------------------------------------
// INDIVIDUAL CATEGORY
// --------------------------------------------------

// GET category by ID.
router.get(
  "/:id",
  validateCategoryId,
  getCategoryById
);

// PATCH update category: MANAGER only.
router.patch(
  "/:id",
  authorize("MANAGER"),
  validateCategoryId,
  validateUpdateCategory,
  updateCategory
);

export default router;
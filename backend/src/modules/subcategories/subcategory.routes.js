
import { Router } from "express";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreateSubcategory,
  validateUpdateSubcategory,
  validateSubcategoryId,
} from "./subcategory.validation.js";

import {
  createSubcategory,
  getAllSubcategories,
  getSubcategoryById,
  updateSubcategory,
  deleteSubcategory,
} from "./subcategory.controller.js";

const router = Router();

// All subcategory routes require authentication.
router.use(authenticate);

// Create and retrieve subcategories.
router
  .route("/")
  .get(getAllSubcategories)
  .post(
    authorize("MANAGER"),
    validateCreateSubcategory,
    createSubcategory
  );

// Retrieve, update and delete a specific subcategory.
router
  .route("/:id")
  .get(validateSubcategoryId, getSubcategoryById)
  .patch(
    authorize("MANAGER"),
    validateSubcategoryId,
    validateUpdateSubcategory,
    updateSubcategory
  )
  .delete(
    authorize("MANAGER"),
    validateSubcategoryId,
    deleteSubcategory
  );

export default router;

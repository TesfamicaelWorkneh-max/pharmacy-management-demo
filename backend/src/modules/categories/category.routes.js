import express from "express";

import {
  validateCreateCategory,
  validateCategoryId,
  validateUpdateCategory,
} from "./category.validation.js";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryById,
  getAllCategories,
} from "./category.controller.js";
import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = express.Router();

router.use(authenticate);

// Category collection
router
  .route("/")
  .get(getAllCategories)
  .post(authorize("MANAGER"), validateCreateCategory, createCategory);

// Individual category
router
  .route("/:id")
  .get(validateCategoryId, getCategoryById)
  .patch(
    authorize("MANAGER"),
    validateCategoryId,
    validateUpdateCategory,
    updateCategory,
  )
  .delete(authorize("MANAGER"), validateCategoryId, deleteCategory);

export default router;

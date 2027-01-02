import { Router } from "express";

import { expenseCategoryController } from "./expense-category.controller.js";

import {
  validateCreateExpenseCategory,
  validateUpdateExpenseCategory,
  validateExpenseCategoryId,
  validateListExpenseCategories,
} from "./expense-category.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);
router.use(authorize("MANAGER"));

router.get(
  "/",
  validateListExpenseCategories,
  expenseCategoryController.getCategories
);

router.post(
  "/",
  validateCreateExpenseCategory,
  expenseCategoryController.createCategory
);

router.get(
  "/:id",
  validateExpenseCategoryId,
  expenseCategoryController.getCategoryById
);

router.patch(
  "/:id",
  validateUpdateExpenseCategory,
  expenseCategoryController.updateCategory
);

router.patch(
  "/:id/activate",
  validateExpenseCategoryId,
  expenseCategoryController.activateCategory
);

router.patch(
  "/:id/deactivate",
  validateExpenseCategoryId,
  expenseCategoryController.deactivateCategory
);

export default router;
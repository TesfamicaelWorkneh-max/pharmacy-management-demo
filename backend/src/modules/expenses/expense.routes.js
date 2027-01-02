import { Router } from "express";

import * as expenseController from "./expense.controller.js";

import {
  validateCreateExpense,
  validateUpdateExpense,
  validateExpenseId,
  validateVoidExpense,
  validateGetExpensesQuery,
} from "./expense.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

// All expense routes require authentication.
router.use(authenticate);

// Create a draft expense - Manager only.
router.post(
  "/",
  authorize("MANAGER"),
  validateCreateExpense,
  expenseController.createExpense
);

// Retrieve expenses with pagination and filters - Manager only.
router.get(
  "/",
  authorize("MANAGER"),
  validateGetExpensesQuery,
  expenseController.getAllExpenses
);

// Retrieve one expense - Manager only.
router.get(
  "/:expenseId",
  authorize("MANAGER"),
  validateExpenseId,
  expenseController.getExpenseById
);

// Update a draft expense - Manager only.
router.patch(
  "/:expenseId",
  authorize("MANAGER"),
  validateExpenseId,
  validateUpdateExpense,
  expenseController.updateExpense
);

// Post a draft expense - Manager only.
router.post(
  "/:expenseId/post",
  authorize("MANAGER"),
  validateExpenseId,
  expenseController.postExpense
);

// Void a posted expense - Manager only.
router.post(
  "/:expenseId/void",
  authorize("MANAGER"),
  validateExpenseId,
  validateVoidExpense,
  expenseController.voidExpense
);

export default router;
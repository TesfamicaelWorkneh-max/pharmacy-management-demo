
import { randomBytes } from "node:crypto";

import * as expenseRepository from "./expense.repository.js";

import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await expenseRepository.runTransaction(callback);
    } catch (error) {
      const isSerializationConflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.meta?.driverAdapterError?.name ===
          "TransactionWriteConflict" ||
        /could not serialize access due to concurrent update/i.test(
          error.message || ""
        );

      if (!isSerializationConflict || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

const getAddisDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const convertExpenseDate = (dateString) => {
  return new Date(`${dateString}T00:00:00.000Z`);
};

// --------------------------------------------------
// EXPENSE NUMBER
// --------------------------------------------------

const generateExpenseNumber = () => {
  const date = getAddisDateString().replaceAll("-", "");
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `EXP-${date}-${random}`;
};

// --------------------------------------------------
// EXPENSE CATEGORY VALIDATION
// --------------------------------------------------

const validateExpenseCategory = async (
  categoryId,
  tx
) => {
  if (!categoryId) {
    throw new AppError(
      "An expense category is required.",
      400
    );
  }

  const category =
    await expenseRepository.findExpenseCategoryById(
      categoryId,
      tx
    );

  if (!category) {
    throw new AppError(
      "Expense category not found.",
      404
    );
  }

  if (!category.isActive) {
    throw new AppError(
      "This expense category is inactive. Please select an active category.",
      409
    );
  }

  return category;
};

// --------------------------------------------------
// GET EXPENSES
// --------------------------------------------------

export const getAllExpenses = async (query) => {
  return expenseRepository.findAllExpenses(query);
};

// --------------------------------------------------
// GET EXPENSE BY ID
// --------------------------------------------------

export const getExpenseById = async (expenseId) => {
  const expense = await expenseRepository.findExpenseById(
    expenseId
  );

  if (!expense) {
    throw new AppError("Expense not found.", 404);
  }

  return expense;
};

// --------------------------------------------------
// CREATE DRAFT EXPENSE
// --------------------------------------------------

export const createExpense = async (
  expenseData,
  createdById
) => {
  if (!createdById) {
    throw new AppError(
      "An authenticated manager is required to create an expense.",
      401
    );
  }

  await validateExpenseCategory(
    expenseData.categoryId
  );

  const createdExpense =
    await expenseRepository.createExpense({
      ...expenseData,

      expenseDate: convertExpenseDate(
        expenseData.expenseDate
      ),

      expenseNumber: generateExpenseNumber(),

      createdById,
    });

  return expenseRepository.findExpenseById(
    createdExpense.id
  );
};

// --------------------------------------------------
// UPDATE DRAFT EXPENSE
// --------------------------------------------------

export const updateExpense = async (
  expenseId,
  expenseData
) => {
  return runTransactionWithRetry(async (tx) => {
    await expenseRepository.lockExpense(
      expenseId,
      tx
    );

    const existingExpense =
      await expenseRepository.findExpenseById(
        expenseId,
        tx
      );

    if (!existingExpense) {
      throw new AppError("Expense not found.", 404);
    }

    if (existingExpense.status !== "DRAFT") {
      throw new AppError(
        "Only draft expenses can be modified.",
        409
      );
    }

    await validateExpenseCategory(
      expenseData.categoryId,
      tx
    );

    await expenseRepository.updateExpense(
      expenseId,
      {
        ...expenseData,

        expenseDate: convertExpenseDate(
          expenseData.expenseDate
        ),
      },
      tx
    );

    return expenseRepository.findExpenseById(
      expenseId,
      tx
    );
  });
};

// --------------------------------------------------
// POST EXPENSE
// --------------------------------------------------

export const postExpense = async (
  expenseId,
  postedById
) => {
  if (!postedById) {
    throw new AppError(
      "An authenticated manager is required to post an expense.",
      401
    );
  }

  const postedAt = new Date();

  await runTransactionWithRetry(async (tx) => {
    await expenseRepository.lockExpense(
      expenseId,
      tx
    );

    const expense =
      await expenseRepository.findExpenseById(
        expenseId,
        tx
      );

    if (!expense) {
      throw new AppError("Expense not found.", 404);
    }

    if (expense.status !== "DRAFT") {
      throw new AppError(
        "Only draft expenses can be posted.",
        409
      );
    }

    // Ensure the expense still references a valid,
    // active category before posting.
    await validateExpenseCategory(
      expense.categoryId,
      tx
    );

    await expenseRepository.markExpensePosted(
      expenseId,
      postedById,
      postedAt,
      tx
    );
  });

  return expenseRepository.findExpenseById(
    expenseId
  );
};

// --------------------------------------------------
// VOID EXPENSE
// --------------------------------------------------

export const voidExpense = async (
  expenseId,
  voidedById,
  voidReason
) => {
  if (!voidedById) {
    throw new AppError(
      "An authenticated manager is required to void an expense.",
      401
    );
  }

  const voidedAt = new Date();

  await runTransactionWithRetry(async (tx) => {
    await expenseRepository.lockExpense(
      expenseId,
      tx
    );

    const expense =
      await expenseRepository.findExpenseById(
        expenseId,
        tx
      );

    if (!expense) {
      throw new AppError("Expense not found.", 404);
    }

    if (expense.status !== "POSTED") {
      throw new AppError(
        "Only posted expenses can be voided.",
        409
      );
    }

    await expenseRepository.markExpenseVoided(
      expenseId,
      voidedById,
      voidedAt,
      voidReason,
      tx
    );
  });

  return expenseRepository.findExpenseById(
    expenseId
  );
};

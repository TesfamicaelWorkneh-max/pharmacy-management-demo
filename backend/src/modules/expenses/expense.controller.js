import * as expenseService from "./expense.service.js";

// --------------------------------------------------
// GET ALL EXPENSES
// --------------------------------------------------

export const getAllExpenses = async (req, res, next) => {
  try {
    const result = await expenseService.getAllExpenses(
      req.query
    );

    return res.status(200).json({
      status: "success",

      results: result.expenses.length,

      pagination: result.pagination,

      data: {
        expenses: result.expenses,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET EXPENSE BY ID
// --------------------------------------------------

export const getExpenseById = async (req, res, next) => {
  try {
    const expense = await expenseService.getExpenseById(
      req.params.expenseId
    );

    return res.status(200).json({
      status: "success",

      data: {
        expense,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// CREATE EXPENSE
// --------------------------------------------------

export const createExpense = async (req, res, next) => {
  try {
    const expense = await expenseService.createExpense(
      req.body,
      req.user.id
    );

    return res.status(201).json({
      status: "success",
      message: "Expense draft created successfully.",

      data: {
        expense,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE DRAFT EXPENSE
// --------------------------------------------------

export const updateExpense = async (req, res, next) => {
  try {
    const expense = await expenseService.updateExpense(
      req.params.expenseId,
      req.body
    );

    return res.status(200).json({
      status: "success",
      message: "Expense draft updated successfully.",

      data: {
        expense,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// POST EXPENSE
// --------------------------------------------------

export const postExpense = async (req, res, next) => {
  try {
    const expense = await expenseService.postExpense(
      req.params.expenseId,
      req.user.id
    );

    return res.status(200).json({
      status: "success",
      message: "Expense posted successfully.",

      data: {
        expense,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// VOID EXPENSE
// --------------------------------------------------

export const voidExpense = async (req, res, next) => {
  try {
    const expense = await expenseService.voidExpense(
      req.params.expenseId,
      req.user.id,
      req.body.voidReason
    );

    return res.status(200).json({
      status: "success",
      message: "Expense voided successfully.",

      data: {
        expense,
      },
    });
  } catch (error) {
    next(error);
  }
};
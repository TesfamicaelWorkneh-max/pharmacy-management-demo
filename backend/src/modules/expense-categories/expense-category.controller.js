import { expenseCategoryService } from "./expense-category.service.js";

export const expenseCategoryController = {
  async createCategory(req, res, next) {
    try {
      const category = await expenseCategoryService.createCategory(
        req.body
      );

      res.status(201).json({
        success: true,
        message: "Expense category created successfully.",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  async getCategories(req, res, next) {
    try {
      const categories = await expenseCategoryService.getCategories(
        req.query
      );

      res.status(200).json({
        success: true,
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  },

  async getCategoryById(req, res, next) {
    try {
      const category = await expenseCategoryService.getCategoryById(
        req.params.id
      );

      res.status(200).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateCategory(req, res, next) {
    try {
      const category = await expenseCategoryService.updateCategory(
        req.params.id,
        req.body
      );

      res.status(200).json({
        success: true,
        message: "Expense category updated successfully.",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  async activateCategory(req, res, next) {
    try {
      const category = await expenseCategoryService.activateCategory(
        req.params.id
      );

      res.status(200).json({
        success: true,
        message: "Expense category activated successfully.",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  async deactivateCategory(req, res, next) {
    try {
      const category = await expenseCategoryService.deactivateCategory(
        req.params.id
      );

      res.status(200).json({
        success: true,
        message: "Expense category deactivated successfully.",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },
};
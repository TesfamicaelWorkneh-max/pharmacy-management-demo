import { expenseCategoryRepository } from "./expense-category.repository.js";
import AppError from "../../utils/appError.js";

const normalizeName = (name) => name.trim();

export const expenseCategoryService = {
  async createCategory(data) {
    const name = normalizeName(data.name);

    const existingCategory =
      await expenseCategoryRepository.findByName(name);

    if (existingCategory) {
      throw new AppError(
        "An expense category with this name already exists.",
        409
      );
    }

    return expenseCategoryRepository.create({
      name,
      description: data.description?.trim() || null,
    });
  },

  async getCategories(filters = {}) {
    return expenseCategoryRepository.findAll({
      search: filters.search || undefined,
      isActive:
        filters.isActive === undefined
          ? undefined
          : filters.isActive === "true",
    });
  },

  async getCategoryById(id) {
    const category = await expenseCategoryRepository.findById(id);

    if (!category) {
      throw new AppError("Expense category not found.", 404);
    }

    return category;
  },

  async updateCategory(id, data) {
    const category = await expenseCategoryRepository.findById(id);

    if (!category) {
      throw new AppError("Expense category not found.", 404);
    }

    const updateData = {};

    if (data.name !== undefined) {
      const name = normalizeName(data.name);

      const existingCategory =
        await expenseCategoryRepository.findByName(name);

      if (existingCategory && existingCategory.id !== id) {
        throw new AppError(
          "An expense category with this name already exists.",
          409
        );
      }

      updateData.name = name;
    }

    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }

    return expenseCategoryRepository.update(id, updateData);
  },

  async activateCategory(id) {
    const category = await expenseCategoryRepository.findById(id);

    if (!category) {
      throw new AppError("Expense category not found.", 404);
    }

    if (category.isActive) {
      throw new AppError("Expense category is already active.", 400);
    }

    return expenseCategoryRepository.setActiveStatus(id, true);
  },

  async deactivateCategory(id) {
    const category = await expenseCategoryRepository.findById(id);

    if (!category) {
      throw new AppError("Expense category not found.", 404);
    }

    if (!category.isActive) {
      throw new AppError("Expense category is already inactive.", 400);
    }

    return expenseCategoryRepository.setActiveStatus(id, false);
  },
};
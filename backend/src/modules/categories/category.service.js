
import { prisma } from "../../config/database.js";
import * as categoryRepository from "./category.repository.js";
import AppError from "../../utils/appError.js";

// Execute an operation inside a database transaction.
const runTransaction = async (callback) => {
  return prisma.$transaction(async (tx) => callback(tx));
};

// Create a category.
export const createCategory = async (data) => {
  const name = data.name.trim();

  try {
    return await categoryRepository.create({
      name,
      description: data.description?.trim() || null,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError("Category already exists.", 409);
    }

    throw error;
  }
};

// Retrieve all categories.
export const getAllCategories = async () => {
  return categoryRepository.findAll();
};

// Retrieve one category.
export const getCategoryById = async (id) => {
  const category = await categoryRepository.findById(id);

  if (!category) {
    throw new AppError("Category not found.", 404);
  }

  return category;
};

// Update a category.
export const updateCategory = async (id, data) => {
  return runTransaction(async (tx) => {
    await categoryRepository.lockCategory(id, tx);

    const category = await categoryRepository.findById(id, tx);

    if (!category) {
      throw new AppError("Category not found.", 404);
    }

    const updateData = {};

    if (data.name !== undefined) {
      const name = data.name.trim();

      const existingCategory = await categoryRepository.findByName(
        name,
        tx
      );

      if (existingCategory && existingCategory.id !== id) {
        throw new AppError("Category name already exists.", 409);
      }

      updateData.name = name;
    }

    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }

    if (Object.keys(updateData).length === 0) {
      throw new AppError("No valid fields provided for update.", 400);
    }

    try {
      return await categoryRepository.update(id, updateData, tx);
    } catch (error) {
      if (error.code === "P2002") {
        throw new AppError("Category name already exists.", 409);
      }

      throw error;
    }
  });
};

// Deactivate a category without deleting its subcategories or products.
export const deactivateCategory = async (id) => {
  return runTransaction(async (tx) => {
    await categoryRepository.lockCategory(id, tx);

    const category = await categoryRepository.findById(id, tx);

    if (!category) {
      throw new AppError("Category not found.", 404);
    }

    if (!category.isActive) {
      throw new AppError("Category is already inactive.", 409);
    }

    return categoryRepository.update(
      id,
      { isActive: false },
      tx
    );
  });
};

// Reactivate a category.
export const activateCategory = async (id) => {
  return runTransaction(async (tx) => {
    await categoryRepository.lockCategory(id, tx);

    const category = await categoryRepository.findById(id, tx);

    if (!category) {
      throw new AppError("Category not found.", 404);
    }

    if (category.isActive) {
      throw new AppError("Category is already active.", 409);
    }

    return categoryRepository.update(
      id,
      { isActive: true },
      tx
    );
  });
};

// Permanently delete a category only when it has no subcategories.
export const deleteCategory = async (id) => {
  return runTransaction(async (tx) => {
    await categoryRepository.lockCategory(id, tx);

    const category = await categoryRepository.findById(id, tx);

    if (!category) {
      throw new AppError("Category not found.", 404);
    }

    if (category._count.subcategories > 0) {
      throw new AppError(
        "Cannot delete a category that contains subcategories.",
        409
      );
    }

    return categoryRepository.deleteById(id, tx);
  });
};

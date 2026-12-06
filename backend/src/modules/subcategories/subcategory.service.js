
import { prisma } from "../../config/database.js";
import * as subcategoryRepository from "./subcategory.repository.js";
import * as categoryRepository from "../categories/category.repository.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION WITH SERIALIZATION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => callback(tx),
        {
          isolationLevel: "Serializable",
        }
      );
    } catch (error) {
      if (error.code !== "P2034" || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// CATEGORY LOCKING
// --------------------------------------------------

// Lock multiple category rows in a deterministic order.
// This reduces the risk of deadlocks when moving subcategories.
const lockCategoriesInOrder = async (categoryIds, tx) => {
  const uniqueCategoryIds = [...new Set(categoryIds)].sort();

  for (const categoryId of uniqueCategoryIds) {
    await categoryRepository.lockCategory(categoryId, tx);
  }
};

// This helper assumes the category row is already locked.
const validateActiveCategory = async (categoryId, tx) => {
  const category = await subcategoryRepository.findCategoryById(
    categoryId,
    tx
  );

  if (!category) {
    throw new AppError("Category not found.", 404);
  }

  if (!category.isActive) {
    throw new AppError("Cannot use an inactive category.", 409);
  }

  return category;
};

// --------------------------------------------------
// CREATE SUBCATEGORY
// --------------------------------------------------

export const createSubcategory = async ({ name, categoryId }) => {
  return runTransactionWithRetry(async (tx) => {
    const normalizedName = name.trim();

    // Lock the parent category before creating a child.
    await lockCategoriesInOrder([categoryId], tx);

    await validateActiveCategory(categoryId, tx);

    const existingSubcategory =
      await subcategoryRepository.findSubcategoryByName(
        categoryId,
        normalizedName,
        tx
      );

    if (existingSubcategory) {
      throw new AppError(
        "A subcategory with this name already exists in this category.",
        409
      );
    }

    try {
      return await subcategoryRepository.createSubcategory(
        {
          name: normalizedName,
          categoryId,
        },
        tx
      );
    } catch (error) {
      if (error.code === "P2002") {
        throw new AppError(
          "A subcategory with this name already exists in this category.",
          409
        );
      }

      throw error;
    }
  });
};

// --------------------------------------------------
// GET SUBCATEGORIES
// --------------------------------------------------

export const getAllSubcategories = async ({ categoryId } = {}) => {
  if (categoryId) {
    const category = await subcategoryRepository.findCategoryById(
      categoryId
    );

    if (!category) {
      throw new AppError("Category not found.", 404);
    }
  }

  return subcategoryRepository.findAllSubcategories({ categoryId });
};

export const getSubcategoryById = async (subcategoryId) => {
  const subcategory =
    await subcategoryRepository.findSubcategoryById(subcategoryId);

  if (!subcategory) {
    throw new AppError("Subcategory not found.", 404);
  }

  return subcategory;
};

// --------------------------------------------------
// UPDATE SUBCATEGORY
// --------------------------------------------------

export const updateSubcategory = async (subcategoryId, data) => {
  return runTransactionWithRetry(async (tx) => {
    // Initial read tells us which category rows must be locked.
    const initialSubcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!initialSubcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    const targetCategoryId =
      data.categoryId ?? initialSubcategory.categoryId;

    const targetName =
      data.name?.trim() ?? initialSubcategory.name;

    // Lock old and target categories in deterministic order.
    await lockCategoriesInOrder(
      [initialSubcategory.categoryId, targetCategoryId],
      tx
    );

    // Lock the subcategory only after its category rows.
    await subcategoryRepository.lockSubcategory(
      subcategoryId,
      tx
    );

    // Read again after acquiring locks.
    const currentSubcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!currentSubcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    // Do not continue using stale parent information.
    if (
      currentSubcategory.categoryId !==
      initialSubcategory.categoryId
    ) {
      throw new AppError(
        "The subcategory was changed concurrently. Please try again.",
        409
      );
    }

    // The destination category must be active.
    await validateActiveCategory(targetCategoryId, tx);

    const existingSubcategory =
      await subcategoryRepository.findSubcategoryByName(
        targetCategoryId,
        targetName,
        tx
      );

    if (
      existingSubcategory &&
      existingSubcategory.id !== subcategoryId
    ) {
      throw new AppError(
        "A subcategory with this name already exists in this category.",
        409
      );
    }

    const updateData = {};

    if (data.name !== undefined) {
      updateData.name = targetName;
    }

    if (data.categoryId !== undefined) {
      updateData.categoryId = targetCategoryId;
    }

    if (Object.keys(updateData).length === 0) {
      throw new AppError(
        "No valid fields provided for update.",
        400
      );
    }

    try {
      return await subcategoryRepository.updateSubcategory(
        subcategoryId,
        updateData,
        tx
      );
    } catch (error) {
      if (error.code === "P2002") {
        throw new AppError(
          "A subcategory with this name already exists in this category.",
          409
        );
      }

      throw error;
    }
  });
};

// --------------------------------------------------
// DEACTIVATE SUBCATEGORY
// --------------------------------------------------

export const deactivateSubcategory = async (subcategoryId) => {
  return runTransactionWithRetry(async (tx) => {
    await subcategoryRepository.lockSubcategory(
      subcategoryId,
      tx
    );

    const subcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!subcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    if (!subcategory.isActive) {
      throw new AppError(
        "Subcategory is already inactive.",
        409
      );
    }

    return subcategoryRepository.updateSubcategory(
      subcategoryId,
      { isActive: false },
      tx
    );
  });
};

// --------------------------------------------------
// ACTIVATE SUBCATEGORY
// --------------------------------------------------

export const activateSubcategory = async (subcategoryId) => {
  return runTransactionWithRetry(async (tx) => {
    // Read the parent ID before locking.
    const initialSubcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!initialSubcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    // Parent category must be locked before the subcategory.
    await lockCategoriesInOrder(
      [initialSubcategory.categoryId],
      tx
    );

    await subcategoryRepository.lockSubcategory(
      subcategoryId,
      tx
    );

    // Re-read after acquiring locks.
    const subcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!subcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    if (
      subcategory.categoryId !== initialSubcategory.categoryId
    ) {
      throw new AppError(
        "The subcategory was changed concurrently. Please try again.",
        409
      );
    }

    if (subcategory.isActive) {
      throw new AppError(
        "Subcategory is already active.",
        409
      );
    }

    await validateActiveCategory(subcategory.categoryId, tx);

    return subcategoryRepository.updateSubcategory(
      subcategoryId,
      { isActive: true },
      tx
    );
  });
};

// --------------------------------------------------
// DELETE SUBCATEGORY
// --------------------------------------------------

export const deleteSubcategory = async (subcategoryId) => {
  return runTransactionWithRetry(async (tx) => {
    await subcategoryRepository.lockSubcategory(
      subcategoryId,
      tx
    );

    const subcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!subcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    if (subcategory._count.products > 0) {
      throw new AppError(
        "This subcategory cannot be deleted because it contains products.",
        409
      );
    }

    return subcategoryRepository.deleteSubcategory(
      subcategoryId,
      tx
    );
  });
};

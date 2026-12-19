
import { prisma } from "../../config/database.js";
import * as subcategoryRepository from "./subcategory.repository.js";
import * as categoryRepository from "../categories/category.repository.js";
import * as productRepository from "../products/product.repository.js";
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
      const isSerializationConflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.message?.includes("could not serialize access") ||
        error.message?.includes("TransactionWriteConflict");

      if (!isSerializationConflict || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// CATEGORY LOCKING
// --------------------------------------------------

/**
 * Locks category rows in a deterministic order.
 *
 * Locking parent categories before subcategories
 * helps coordinate category and subcategory operations.
 */
const lockCategoriesInOrder = async (categoryIds, tx) => {
  const uniqueCategoryIds = [
    ...new Set(categoryIds.filter(Boolean)),
  ].sort();

  for (const categoryId of uniqueCategoryIds) {
    await categoryRepository.lockCategory(categoryId, tx);
  }
};
const hasPaginationFilters = (filters = {}) => {
  return (
    filters.page !== undefined ||
    filters.limit !== undefined ||
    filters.search !== undefined ||
    filters.status !== undefined
  );
};

const parsePositiveInteger = (value, field, fallback) => {
  if (value === undefined || value === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new AppError(
      `${field} must be a positive integer.`,
      400
    );
  }

  return parsed;
};

const validateSubcategoryStatus = (status) => {
  const normalizedStatus = status?.toUpperCase() || "ALL";

  if (!["ALL", "ACTIVE", "INACTIVE"].includes(normalizedStatus)) {
    throw new AppError(
      "Status must be ALL, ACTIVE, or INACTIVE.",
      400
    );
  }

  return normalizedStatus;
};
// --------------------------------------------------
// VALIDATE ACTIVE CATEGORY
// --------------------------------------------------

/**
 * The category must exist and be active before
 * a subcategory is created, moved or activated.
 *
 * The category should already be locked by the caller.
 */
const validateActiveCategory = async (categoryId, tx) => {
  const category =
    await subcategoryRepository.findCategoryById(
      categoryId,
      tx
    );

  if (!category) {
    throw new AppError("Category not found.", 404);
  }

  if (!category.isActive) {
    throw new AppError(
      "Cannot use an inactive category.",
      409
    );
  }

  return category;
};

// --------------------------------------------------
// CREATE SUBCATEGORY
// --------------------------------------------------

export const createSubcategory = async ({ name, categoryId }) => {
  return runTransactionWithRetry(async (tx) => {
    const normalizedName = name.trim();

    // Lock the parent category first.
    await lockCategoriesInOrder([categoryId], tx);

    // Only active categories can receive subcategories.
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
// GET ALL SUBCATEGORIES
// --------------------------------------------------




// --------------------------------------------------
// GET ALL SUBCATEGORIES
// --------------------------------------------------

export const getAllSubcategories = async (filters = {}) => {
  const { categoryId } = filters;

  // Preserve category existence validation.
  if (categoryId) {
    const category =
      await subcategoryRepository.findCategoryById(categoryId);

    if (!category) {
      throw new AppError("Category not found.", 404);
    }
  }

  // Preserve the original full-array lookup response.
  if (!hasPaginationFilters(filters)) {
    return subcategoryRepository.findAllSubcategories({
      categoryId,
    });
  }

  const page = parsePositiveInteger(
    filters.page,
    "Page",
    1
  );

  const limit = parsePositiveInteger(
    filters.limit,
    "Limit",
    10
  );

  if (limit > 100) {
    throw new AppError(
      "Limit cannot exceed 100.",
      400
    );
  }

  const search = String(filters.search ?? "").trim();
  const status = validateSubcategoryStatus(filters.status);

  const queryFilters = {
    categoryId,
    search,
    status,
  };

  // Get the total before determining the valid page.
  const { totalRecords } =
    await subcategoryRepository.findAllSubcategoriesPaginated({
      ...queryFilters,
      skip: 0,
      take: 1,
    });

  const totalPages = Math.ceil(totalRecords / limit);

  const currentPage = Math.min(
    page,
    Math.max(totalPages, 1)
  );

  const { subcategories } =
    await subcategoryRepository.findAllSubcategoriesPaginated({
      ...queryFilters,
      skip: (currentPage - 1) * limit,
      take: limit,
    });

  return {
    subcategories,
    pagination: {
      page: currentPage,
      limit,
      totalRecords,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
};


// --------------------------------------------------
// GET SUBCATEGORY BY ID
// --------------------------------------------------

export const getSubcategoryById = async (subcategoryId) => {
  const subcategory =
    await subcategoryRepository.findSubcategoryById(
      subcategoryId
    );

  if (!subcategory) {
    throw new AppError("Subcategory not found.", 404);
  }

  return subcategory;
};

// --------------------------------------------------
// UPDATE SUBCATEGORY
// --------------------------------------------------

export const updateSubcategory = async (
  subcategoryId,
  data
) => {
  return runTransactionWithRetry(async (tx) => {
    // Initial read identifies the current parent category.
    const initialSubcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!initialSubcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    const oldCategoryId = initialSubcategory.categoryId;

    const targetCategoryId =
      data.categoryId ?? oldCategoryId;

    const targetName =
      data.name?.trim() ?? initialSubcategory.name;

    // Lock old and target categories in deterministic order.
    await lockCategoriesInOrder(
      [oldCategoryId, targetCategoryId],
      tx
    );

    // Lock the subcategory after its parent categories.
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

    // Prevent using stale parent information.
    if (currentSubcategory.categoryId !== oldCategoryId) {
      throw new AppError(
        "The subcategory was changed concurrently. Please try again.",
        409
      );
    }

    // Destination category must exist and be active.
    const targetCategory =
      await validateActiveCategory(
        targetCategoryId,
        tx
      );

    // ------------------------------------------------
    // PRODUCT PROFILE COMPATIBILITY
    // ------------------------------------------------

    const isMovingToAnotherCategory =
      targetCategoryId !== oldCategoryId;

    const hasProducts =
      currentSubcategory._count.products > 0;

    if (isMovingToAnotherCategory && hasProducts) {
      const sourceCategory = currentSubcategory.category;

      if (
        sourceCategory.productProfile !==
        targetCategory.productProfile
      ) {
        throw new AppError(
          "Cannot move a subcategory containing products to a category with a different product profile.",
          409
        );
      }
    }

    // ------------------------------------------------
    // DUPLICATE NAME CHECK
    // ------------------------------------------------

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

    // ------------------------------------------------
    // MOVE PRODUCTS TO THE NEW CATEGORY
    // ------------------------------------------------

    if (isMovingToAnotherCategory && hasProducts) {
      // Get affected products in deterministic order.
      const productIds =
        await subcategoryRepository.findProductIdsBySubcategoryId(
          subcategoryId,
          tx
        );

      // Lock products after category and subcategory locks.
      for (const productId of productIds) {
        await productRepository.lockProduct(productId, tx);
      }

      // Verify that the affected product set has not changed.
      const productsStillAssigned =
        await subcategoryRepository.findProductIdsBySubcategoryId(
          subcategoryId,
          tx
        );

      const productSetChanged =
        productsStillAssigned.length !== productIds.length ||
        productsStillAssigned.some(
          (productId, index) => productId !== productIds[index]
        );

      if (productSetChanged) {
        throw new AppError(
          "Products assigned to this subcategory changed concurrently. Please try again.",
          409
        );
      }

      // Update every product's direct category relation.
      const updateResult =
        await subcategoryRepository.updateProductsCategoryBySubcategoryId(
          subcategoryId,
          targetCategoryId,
          tx
        );

      if (updateResult.count !== productIds.length) {
        throw new AppError(
          "Not all products could be moved to the target category. Please try again.",
          409
        );
      }
    }

    // ------------------------------------------------
    // BUILD UPDATE DATA
    // ------------------------------------------------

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

    // ------------------------------------------------
    // UPDATE SUBCATEGORY
    // ------------------------------------------------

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
    // Read the parent ID before acquiring locks.
    const initialSubcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!initialSubcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    // Always lock parent category before subcategory.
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
      subcategory.categoryId !==
      initialSubcategory.categoryId
    ) {
      throw new AppError(
        "The subcategory was changed concurrently. Please try again.",
        409
      );
    }

    if (!subcategory.isActive) {
      throw new AppError(
        "Subcategory is already inactive.",
        409
      );
    }

    // Preserve the record and its product relationships.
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
    // Initial read identifies the parent category.
    const initialSubcategory =
      await subcategoryRepository.findSubcategoryById(
        subcategoryId,
        tx
      );

    if (!initialSubcategory) {
      throw new AppError("Subcategory not found.", 404);
    }

    // Parent category must be locked first.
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
      subcategory.categoryId !==
      initialSubcategory.categoryId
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

    // An inactive parent category cannot have an active child.
    await validateActiveCategory(
      subcategory.categoryId,
      tx
    );

    return subcategoryRepository.updateSubcategory(
      subcategoryId,
      { isActive: true },
      tx
    );
  });
};

// --------------------------------------------------
// DELETE SUBCATEGORY — SOFT DELETE
// --------------------------------------------------

/**
 * Subcategories are never permanently deleted through
 * this operation.
 *
 * Deactivation preserves:
 * - Existing product relationships
 * - Inventory references
 * - Historical records
 */
export const deleteSubcategory = async (subcategoryId) => {
  return deactivateSubcategory(subcategoryId);
};


import { prisma } from "../../config/database.js";
import * as categoryRepository from "./category.repository.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// DATABASE TRANSACTION
// --------------------------------------------------

const runTransaction = async (callback) => {
  return prisma.$transaction(async (tx) => callback(tx));
};

// --------------------------------------------------
// PAGINATION HELPERS
// --------------------------------------------------

const parsePositiveInteger = (value, fallback, fieldName) => {
  if (value === undefined || value === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new AppError(
      `${fieldName} must be a positive integer.`,
      400
    );
  }

  return parsed;
};

// --------------------------------------------------
// CREATE CATEGORY
// --------------------------------------------------

export const createCategory = async (data) => {
  const name = data.name.trim();

  try {
    return await categoryRepository.create({
      name,
      description: data.description?.trim() || null,
      productProfile: data.productProfile ?? "GENERAL",
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError("Category already exists.", 409);
    }

    throw error;
  }
};

// --------------------------------------------------
// GET ALL CATEGORIES
// --------------------------------------------------

export const getAllCategories = async (filters = {}) => {
  // Preserve the original lookup response for existing
  // product forms and other callers that don't request pagination.
  const paginationRequested =
    filters.page !== undefined ||
    filters.limit !== undefined ||
    filters.search !== undefined ||
    filters.status !== undefined;

  if (!paginationRequested) {
    return categoryRepository.findAll();
  }

  const page = parsePositiveInteger(filters.page, 1, "Page");

  const limit = parsePositiveInteger(filters.limit, 10, "Limit");

  if (limit > 100) {
    throw new AppError("Limit cannot exceed 100.", 400);
  }

  const search =
    typeof filters.search === "string"
      ? filters.search.trim()
      : "";

  const status = filters.status || "ALL";

  const allowedStatuses = ["ALL", "ACTIVE", "INACTIVE"];

  if (!allowedStatuses.includes(status)) {
    throw new AppError("Invalid category status filter.", 400);
  }

  const result = await categoryRepository.findAllPaginated({
    page,
    limit,
    search,
    status,
  });

  // If records were removed while the user was on a later page,
  // return the last valid page instead of an empty result.
  const validPage = Math.min(
    page,
    Math.max(result.pagination.totalPages, 1)
  );

  if (validPage !== page) {
    return categoryRepository.findAllPaginated({
      page: validPage,
      limit,
      search,
      status,
    });
  }

  return result;
};

// --------------------------------------------------
// GET CATEGORY BY ID
// --------------------------------------------------

export const getCategoryById = async (id) => {
  const category = await categoryRepository.findById(id);

  if (!category) {
    throw new AppError("Category not found.", 404);
  }

  return category;
};

// --------------------------------------------------
// UPDATE CATEGORY
// --------------------------------------------------

export const updateCategory = async (id, data) => {
  return runTransaction(async (tx) => {
    // Lock the category to prevent conflicting updates.
    await categoryRepository.lockCategory(id, tx);

    const category = await categoryRepository.findById(id, tx);

    if (!category) {
      throw new AppError("Category not found.", 404);
    }

    const updateData = {};

    // ----------------------------------------------
    // UPDATE NAME
    // ----------------------------------------------

    if (data.name !== undefined) {
      const name = data.name.trim();

      const existingCategory =
        await categoryRepository.findByName(name, tx);

      if (existingCategory && existingCategory.id !== id) {
        throw new AppError("Category name already exists.", 409);
      }

      updateData.name = name;
    }

    // ----------------------------------------------
    // UPDATE DESCRIPTION
    // ----------------------------------------------

    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }

    // ----------------------------------------------
    // UPDATE PRODUCT PROFILE
    // ----------------------------------------------

    if (data.productProfile !== undefined) {
      if (data.productProfile !== category.productProfile) {
        const productCount =
          await categoryRepository.countProductsByCategory(id, tx);

        if (productCount > 0) {
          throw new AppError(
            "Cannot change the product profile because this category already contains products.",
            409
          );
        }
      }

      updateData.productProfile = data.productProfile;
    }

    // ----------------------------------------------
    // CHECK EMPTY UPDATE
    // ----------------------------------------------

    if (Object.keys(updateData).length === 0) {
      throw new AppError(
        "No valid fields provided for update.",
        400
      );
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

// --------------------------------------------------
// DEACTIVATE CATEGORY
// --------------------------------------------------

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

// --------------------------------------------------
// ACTIVATE CATEGORY
// --------------------------------------------------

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

// --------------------------------------------------
// SOFT DELETE CATEGORY
// --------------------------------------------------
export const deleteCategory = async (id) => {
  return deactivateCategory(id);
};

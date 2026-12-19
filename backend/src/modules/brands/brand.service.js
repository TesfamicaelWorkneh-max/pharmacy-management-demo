
import { prisma } from "../../config/database.js";
import * as brandRepository from "./brand.repository.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION
// --------------------------------------------------

const runTransaction = async (callback) => {
  return prisma.$transaction(async (tx) => callback(tx));
};

// --------------------------------------------------
// PAGINATION HELPERS
// --------------------------------------------------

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

const validateStatus = (status) => {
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
// CREATE BRAND
// --------------------------------------------------

export const createBrand = async ({ name }) => {
  const normalizedName = name.trim();

  try {
    return await brandRepository.createBrand({
      name: normalizedName,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(
        "A brand with this name already exists.",
        409
      );
    }

    throw error;
  }
};

// --------------------------------------------------
// GET ALL BRANDS
// --------------------------------------------------

export const getAllBrands = async (filters = {}) => {
  // Preserve the original response for existing lookups.
  if (!hasPaginationFilters(filters)) {
    return brandRepository.findAllBrands();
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
  const status = validateStatus(filters.status);

  const { totalRecords } =
    await brandRepository.findAllBrandsPaginated({
      skip: 0,
      take: 1,
      search,
      status,
    });

  const totalPages = Math.ceil(totalRecords / limit);

  // Keep the requested page within the available range.
  const currentPage = Math.min(
    page,
    Math.max(totalPages, 1)
  );

  const { brands } =
    await brandRepository.findAllBrandsPaginated({
      skip: (currentPage - 1) * limit,
      take: limit,
      search,
      status,
    });

  return {
    brands,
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
// GET BRAND BY ID
// --------------------------------------------------

export const getBrandById = async (brandId) => {
  const brand = await brandRepository.findBrandById(brandId);

  if (!brand) {
    throw new AppError("Brand not found.", 404);
  }

  return brand;
};

// --------------------------------------------------
// UPDATE BRAND
// --------------------------------------------------

export const updateBrand = async (brandId, data) => {
  return runTransaction(async (tx) => {
    await brandRepository.lockBrand(brandId, tx);

    const existingBrand = await brandRepository.findBrandById(
      brandId,
      tx
    );

    if (!existingBrand) {
      throw new AppError("Brand not found.", 404);
    }

    const updateData = {};

    if (data.name !== undefined) {
      const normalizedName = data.name.trim();

      const duplicate = await brandRepository.findBrandByName(
        normalizedName,
        tx
      );

      if (duplicate && duplicate.id !== brandId) {
        throw new AppError(
          "A brand with this name already exists.",
          409
        );
      }

      updateData.name = normalizedName;
    }

    if (Object.keys(updateData).length === 0) {
      throw new AppError(
        "No valid fields provided for update.",
        400
      );
    }

    try {
      return await brandRepository.updateBrand(
        brandId,
        updateData,
        tx
      );
    } catch (error) {
      if (error.code === "P2002") {
        throw new AppError(
          "A brand with this name already exists.",
          409
        );
      }

      throw error;
    }
  });
};

// --------------------------------------------------
// DEACTIVATE BRAND
// --------------------------------------------------

export const deactivateBrand = async (brandId) => {
  return runTransaction(async (tx) => {
    await brandRepository.lockBrand(brandId, tx);

    const brand = await brandRepository.findBrandById(
      brandId,
      tx
    );

    if (!brand) {
      throw new AppError("Brand not found.", 404);
    }

    if (!brand.isActive) {
      throw new AppError(
        "Brand is already inactive.",
        409
      );
    }

    return brandRepository.updateBrand(
      brandId,
      { isActive: false },
      tx
    );
  });
};

// --------------------------------------------------
// ACTIVATE BRAND
// --------------------------------------------------

export const activateBrand = async (brandId) => {
  return runTransaction(async (tx) => {
    await brandRepository.lockBrand(brandId, tx);

    const brand = await brandRepository.findBrandById(
      brandId,
      tx
    );

    if (!brand) {
      throw new AppError("Brand not found.", 404);
    }

    if (brand.isActive) {
      throw new AppError(
        "Brand is already active.",
        409
      );
    }

    return brandRepository.updateBrand(
      brandId,
      { isActive: true },
      tx
    );
  });
};

// --------------------------------------------------
// DELETE BRAND
// --------------------------------------------------

export const deleteBrand = async (brandId) => {
  return runTransaction(async (tx) => {
    await brandRepository.lockBrand(brandId, tx);

    const brand = await brandRepository.findBrandById(
      brandId,
      tx
    );

    if (!brand) {
      throw new AppError("Brand not found.", 404);
    }

    return brandRepository.deleteBrand(brandId, tx);
  });
};

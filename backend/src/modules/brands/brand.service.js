
import { prisma } from "../../config/database.js";
import * as brandRepository from "./brand.repository.js";
import AppError from "../../utils/appError.js";

// Execute an operation inside a database transaction.
const runTransaction = async (callback) => {
  return prisma.$transaction(async (tx) => callback(tx));
};

// Create a brand.
export const createBrand = async ({ name }) => {
  const normalizedName = name.trim();

  try {
    return await brandRepository.createBrand({
      name: normalizedName,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError("A brand with this name already exists.", 409);
    }

    throw error;
  }
};

// Retrieve all brands.
export const getAllBrands = async () => {
  return brandRepository.findAllBrands();
};

// Retrieve one brand.
export const getBrandById = async (brandId) => {
  const brand = await brandRepository.findBrandById(brandId);

  if (!brand) {
    throw new AppError("Brand not found.", 404);
  }

  return brand;
};

// Update a brand.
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
      throw new AppError("No valid fields provided for update.", 400);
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

// Deactivate a brand without deleting associated products.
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
      throw new AppError("Brand is already inactive.", 409);
    }

    return brandRepository.updateBrand(
      brandId,
      { isActive: false },
      tx
    );
  });
};

// Reactivate a brand.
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
      throw new AppError("Brand is already active.", 409);
    }

    return brandRepository.updateBrand(
      brandId,
      { isActive: true },
      tx
    );
  });
};

// Permanently delete a brand.
// Existing products are preserved because the relation uses SetNull.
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

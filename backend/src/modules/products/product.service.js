
import { prisma } from "../../config/database.js";
import * as productRepository from "./product.repository.js";
import * as categoryRepository from "../categories/category.repository.js";
import * as subcategoryRepository from "../subcategories/subcategory.repository.js";
import * as brandRepository from "../brands/brand.repository.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await productRepository.runTransaction(callback);
    } catch (error) {
      if (error.code !== "P2034" || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// RELATIONSHIP VALIDATION AND LOCKING
// Lock order: Category -> Subcategory -> Brand -> Product
// --------------------------------------------------

const lockAndValidateSubcategory = async (subcategoryId, tx) => {
  // Read the parent category ID so we know which category to lock.
  const initialSubcategory =
    await productRepository.findSubcategoryById(subcategoryId, tx);

  if (!initialSubcategory) {
    throw new AppError("Subcategory not found.", 404);
  }

  // Lock the category first.
  await categoryRepository.lockCategory(
    initialSubcategory.categoryId,
    tx
  );

  // Then lock the subcategory.
  await subcategoryRepository.lockSubcategory(subcategoryId, tx);

  // Read again after acquiring both locks.
  const subcategory =
    await productRepository.findSubcategoryById(subcategoryId, tx);

  if (!subcategory) {
    throw new AppError("Subcategory not found.", 404);
  }

  // Its parent must not have changed while we were acquiring locks.
  if (subcategory.categoryId !== initialSubcategory.categoryId) {
    throw new AppError(
      "The subcategory was changed concurrently. Please try again.",
      409
    );
  }

  if (!subcategory.isActive) {
    throw new AppError(
      "Cannot assign an inactive subcategory to a product.",
      409
    );
  }

  if (!subcategory.category?.isActive) {
    throw new AppError(
      "Cannot assign a subcategory belonging to an inactive category.",
      409
    );
  }

  return subcategory;
};

const lockAndValidateBrand = async (brandId, tx) => {
  if (brandId === undefined || brandId === null) {
    return null;
  }

  await brandRepository.lockBrand(brandId, tx);

  const brand = await productRepository.findBrandById(brandId, tx);

  if (!brand) {
    throw new AppError("Brand not found.", 404);
  }

  if (!brand.isActive) {
    throw new AppError(
      "Cannot assign an inactive brand to a product.",
      409
    );
  }

  return brand;
};

// --------------------------------------------------
// UNIQUE VALUE VALIDATION
// --------------------------------------------------

const validateUniqueSku = async (
  sku,
  currentProductId = null,
  db = prisma
) => {
  if (sku === undefined) return;

  const existingProduct =
    await productRepository.findProductBySku(sku, db);

  if (
    existingProduct &&
    existingProduct.id !== currentProductId
  ) {
    throw new AppError(
      "A product with this SKU already exists.",
      409
    );
  }
};

const validateUniqueUnitBarcodes = async (units, db) => {
  if (!units) return;

  for (const unit of units) {
    if (!unit.barcode) continue;

    const existingUnit =
      await productRepository.findProductUnitByBarcode(
        unit.barcode,
        db
      );

    if (existingUnit) {
      throw new AppError(
        "This barcode is already assigned to another product unit.",
        409
      );
    }
  }
};

// --------------------------------------------------
// PRODUCT OPERATIONS
// --------------------------------------------------

export const createProduct = async (productData) => {
  return runTransactionWithRetry(async (tx) => {
    // Lock and validate all referenced records before creating.
    await lockAndValidateSubcategory(productData.subcategoryId, tx);

    await lockAndValidateBrand(productData.brandId, tx);

    await validateUniqueSku(productData.sku, null, tx);

    await validateUniqueUnitBarcodes(productData.units, tx);

    return productRepository.createProduct(productData, tx);
  });
};

export const getAllProducts = async () => {
  return productRepository.findAllProducts();
};

export const getProductById = async (id) => {
  const product = await productRepository.findProductById(id);

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  return product;
};

export const updateProduct = async (id, productData) => {
  return runTransactionWithRetry(async (tx) => {
    // Validate and lock a new subcategory if one was supplied.
    if (productData.subcategoryId !== undefined) {
      await lockAndValidateSubcategory(productData.subcategoryId, tx);
    }

    // Validate and lock a new brand if one was supplied.
    if (
      productData.brandId !== undefined &&
      productData.brandId !== null
    ) {
      await lockAndValidateBrand(productData.brandId, tx);
    }

    // Lock the product after relationship locks.
    await productRepository.lockProduct(id, tx);

    const existingProduct =
      await productRepository.findProductById(id, tx);

    if (!existingProduct) {
      throw new AppError("Product not found.", 404);
    }

    await validateUniqueSku(productData.sku, id, tx);

    return productRepository.updateProduct(id, productData, tx);
  });
};

// --------------------------------------------------
// DEACTIVATE PRODUCT
// --------------------------------------------------

export const deactivateProduct = async (id) => {
  return runTransactionWithRetry(async (tx) => {
    await productRepository.lockProduct(id, tx);

    const product =
      await productRepository.findProductStatusById(id, tx);

    if (!product) {
      throw new AppError("Product not found.", 404);
    }

    if (!product.isActive) {
      throw new AppError("Product is already inactive.", 409);
    }

    return productRepository.deactivateProduct(id, tx);
  });
};

// --------------------------------------------------
// PRODUCT UNIT HELPERS
// --------------------------------------------------

const getActiveProductForUnitManagement = async (
  productId,
  db
) => {
  const product =
    await productRepository.findProductById(productId, db);

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  if (!product.isActive) {
    throw new AppError(
      "Cannot manage units of an inactive product.",
      409
    );
  }

  return product;
};

const validateUniqueUnitName = (
  product,
  name,
  currentUnitId = null
) => {
  const normalizedName = name.trim().toLowerCase();

  const existingUnit = product.units.find(
    (unit) =>
      unit.id !== currentUnitId &&
      unit.name.trim().toLowerCase() === normalizedName
  );

  if (existingUnit) {
    throw new AppError(
      "A unit with this name already exists for this product.",
      409
    );
  }
};

const validateUnitBarcode = async (
  barcode,
  currentUnitId = null,
  db = prisma
) => {
  if (barcode === undefined || barcode === null) return;

  const existingUnit =
    await productRepository.findProductUnitByBarcode(
      barcode,
      db
    );

  if (
    existingUnit &&
    existingUnit.id !== currentUnitId
  ) {
    throw new AppError(
      "This barcode is already assigned to another product unit.",
      409
    );
  }
};

// --------------------------------------------------
// CREATE PRODUCT UNIT
// --------------------------------------------------

export const createProductUnit = async (
  productId,
  unitData
) => {
  return runTransactionWithRetry(async (tx) => {
    await productRepository.lockProduct(productId, tx);

    const product =
      await getActiveProductForUnitManagement(productId, tx);

    validateUniqueUnitName(product, unitData.name);

    await validateUnitBarcode(unitData.barcode, null, tx);

    return productRepository.createProductUnit(
      productId,
      unitData,
      tx
    );
  });
};

// --------------------------------------------------
// UPDATE PRODUCT UNIT
// --------------------------------------------------

export const updateProductUnit = async (
  productId,
  unitId,
  unitData
) => {
  return runTransactionWithRetry(async (tx) => {
    await productRepository.lockProduct(productId, tx);

    const product =
      await getActiveProductForUnitManagement(productId, tx);

    const unit =
      await productRepository.findProductUnitById(
        productId,
        unitId,
        tx
      );

    if (!unit) {
      throw new AppError("Product unit not found.", 404);
    }

    if (!unit.isActive) {
      throw new AppError(
        "Cannot update an inactive product unit.",
        409
      );
    }

    if (unitData.name !== undefined) {
      validateUniqueUnitName(product, unitData.name, unitId);
    }

    if (unitData.barcode !== undefined) {
      await validateUnitBarcode(
        unitData.barcode,
        unitId,
        tx
      );
    }

    const conversionChanged =
      unitData.conversionToBaseUnit !== undefined &&
      Number(unitData.conversionToBaseUnit) !==
        Number(unit.conversionToBaseUnit);

    if (conversionChanged && unit.isBaseUnit) {
      throw new AppError(
        "The base unit conversion factor cannot be changed.",
        409
      );
    }

    if (conversionChanged) {
      const hasBatches =
        await productRepository.hasProductBatches(
          productId,
          tx
        );

      const hasBatchPrices = unit.batchPrices.length > 0;

      if (hasBatches || hasBatchPrices) {
        throw new AppError(
          "Cannot change the conversion factor after inventory batches or batch prices exist.",
          409
        );
      }
    }

    const updateData = {};

    const allowedFields = [
      "name",
      "abbreviation",
      "barcode",
      "conversionToBaseUnit",
      "isSellable",
      "isPurchasable",
    ];

    for (const field of allowedFields) {
      if (unitData[field] !== undefined) {
        updateData[field] = unitData[field];
      }
    }

    return productRepository.updateProductUnit(
      unitId,
      updateData,
      tx
    );
  });
};

// --------------------------------------------------
// DEACTIVATE PRODUCT UNIT
// --------------------------------------------------

export const deactivateProductUnit = async (
  productId,
  unitId
) => {
  return runTransactionWithRetry(async (tx) => {
    await productRepository.lockProduct(productId, tx);

    await getActiveProductForUnitManagement(productId, tx);

    const unit =
      await productRepository.findProductUnitById(
        productId,
        unitId,
        tx
      );

    if (!unit) {
      throw new AppError("Product unit not found.", 404);
    }

    if (!unit.isActive) {
      throw new AppError(
        "Product unit is already inactive.",
        409
      );
    }

    if (unit.isBaseUnit) {
      throw new AppError(
        "The base unit cannot be deactivated.",
        409
      );
    }

    if (unit.batchPrices.length > 0) {
      throw new AppError(
        "This unit cannot be deactivated because it has existing batch price records.",
        409
      );
    }

    return productRepository.deactivateProductUnit(
      unitId,
      tx
    );
  });
};
// --------------------------------------------------
// REACTIVATE PRODUCT UNIT
// --------------------------------------------------

export const reactivateProductUnit = async (
  productId,
  unitId
) => {
  return runTransactionWithRetry(async (tx) => {
    // Lock the parent product to prevent concurrent unit changes.
    await productRepository.lockProduct(productId, tx);

    // Ensure the parent product exists and is active.
    const product =
      await getActiveProductForUnitManagement(productId, tx);

    // Ensure this unit belongs to the requested product.
    const unit =
      await productRepository.findProductUnitById(
        productId,
        unitId,
        tx
      );

    if (!unit) {
      throw new AppError("Product unit not found.", 404);
    }

    if (unit.isActive) {
      throw new AppError(
        "Product unit is already active.",
        409
      );
    }

    // Prevent duplicate unit names within this product.
    validateUniqueUnitName(product, unit.name, unitId);

    // Ensure the retained barcode is still valid.
    await validateUnitBarcode(unit.barcode, unitId, tx);

    // Reactivate without changing the unit's other properties.
    return productRepository.reactivateProductUnit(
      unitId,
      tx
    );
  });
};
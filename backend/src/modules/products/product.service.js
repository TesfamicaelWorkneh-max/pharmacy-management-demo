
import { prisma } from "../../config/database.js";
import * as productRepository from "./product.repository.js";
import * as categoryRepository from "../categories/category.repository.js";
import * as subcategoryRepository from "../subcategories/subcategory.repository.js";
import * as brandRepository from "../brands/brand.repository.js";
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const isSerializationConflict = (error) => {
  return (
    error.code === "P2034" ||
    error.code === "40001" ||
    error.meta?.code === "40001" ||
    error.message?.includes("could not serialize access") ||
    error.message?.includes("TransactionWriteConflict")
  );
};

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await productRepository.runTransaction(callback);
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// LOCKING HELPERS
// Lock order:
// Category -> Subcategory -> Brand -> Product
// --------------------------------------------------

const lockCategories = async (categoryIds, tx) => {
  const uniqueIds = [...new Set(categoryIds.filter(Boolean))].sort();

  for (const categoryId of uniqueIds) {
    await categoryRepository.lockCategory(categoryId, tx);
  }
};

const lockAndValidateCategory = async (categoryId, tx) => {
  if (!categoryId) {
    throw new AppError("Category is required.", 400);
  }

  await categoryRepository.lockCategory(categoryId, tx);

  const category =
    await productRepository.findCategoryById(categoryId, tx);

  if (!category) {
    throw new AppError("Category not found.", 404);
  }

  if (!category.isActive) {
    throw new AppError(
      "Cannot assign an inactive category to a product.",
      409
    );
  }

  return category;
};

const lockAndValidateSubcategory = async (
  subcategoryId,
  expectedCategoryId,
  tx
) => {
  if (subcategoryId === undefined || subcategoryId === null) {
    return null;
  }

  const initialSubcategory =
    await productRepository.findSubcategoryById(subcategoryId, tx);

  if (!initialSubcategory) {
    throw new AppError("Subcategory not found.", 404);
  }

  if (initialSubcategory.categoryId !== expectedCategoryId) {
    throw new AppError(
      "The selected subcategory does not belong to the selected category.",
      400
    );
  }

  await categoryRepository.lockCategory(
    initialSubcategory.categoryId,
    tx
  );

  await subcategoryRepository.lockSubcategory(
    subcategoryId,
    tx
  );

  const subcategory =
    await productRepository.findSubcategoryById(subcategoryId, tx);

  if (!subcategory) {
    throw new AppError("Subcategory not found.", 404);
  }

  if (subcategory.categoryId !== initialSubcategory.categoryId) {
    throw new AppError(
      "The subcategory was changed concurrently. Please try again.",
      409
    );
  }

  if (subcategory.categoryId !== expectedCategoryId) {
    throw new AppError(
      "The selected subcategory does not belong to the selected category.",
      400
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

  const brand =
    await productRepository.findBrandById(brandId, tx);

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
// PRODUCT PROFILE VALIDATION
// --------------------------------------------------

const validateDetailsForProfile = (
  productProfile,
  medicineDetails,
  cosmeticDetails
) => {
  switch (productProfile) {
    case "MEDICINE": {
      if (cosmeticDetails !== undefined) {
        throw new AppError(
          "Cosmetic details cannot be supplied for a medicine category.",
          400
        );
      }

      if (medicineDetails === undefined) {
        throw new AppError(
          "Medicine details are required for this category.",
          400
        );
      }

      break;
    }

    case "COSMETIC": {
      if (medicineDetails !== undefined) {
        throw new AppError(
          "Medicine details cannot be supplied for a cosmetic category.",
          400
        );
      }

      if (cosmeticDetails === undefined) {
        throw new AppError(
          "Cosmetic details are required for this category.",
          400
        );
      }

      break;
    }

    case "GENERAL": {
      if (
        medicineDetails !== undefined ||
        cosmeticDetails !== undefined
      ) {
        throw new AppError(
          "General products cannot contain medicine or cosmetic details.",
          400
        );
      }

      break;
    }

    default:
      throw new AppError(
        "The selected category has an unsupported product profile.",
        500
      );
  }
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
// CREATE PRODUCT
// --------------------------------------------------

export const createProduct = async (productData) => {
  return runTransactionWithRetry(async (tx) => {
    const category = await lockAndValidateCategory(
      productData.categoryId,
      tx
    );

    if (productData.subcategoryId !== undefined) {
      await lockAndValidateSubcategory(
        productData.subcategoryId,
        category.id,
        tx
      );
    }

    validateDetailsForProfile(
      category.productProfile,
      productData.medicineDetails,
      productData.cosmeticDetails
    );

    await lockAndValidateBrand(productData.brandId, tx);

    await validateUniqueSku(productData.sku, null, tx);

    await validateUniqueUnitBarcodes(
      productData.units,
      tx
    );

    return productRepository.createProduct(productData, tx);
  });
};

// --------------------------------------------------
// GET PRODUCTS - PAGINATED
// PRODUCT MANAGEMENT
// --------------------------------------------------

export const getAllProducts = async (query = {}) => {
  const {
    page = 1,
    limit = 20,
    ...filters
  } = query ?? {};

  const result = await productRepository.findAllProducts({
    ...filters,
    page,
    limit,
  });

  return {
    products: result.products,
    pagination: {
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    },
  };
};

// --------------------------------------------------
// GET ALL PRODUCTS - WITHOUT PAGINATION
// STOCK RECEIVING / DROPDOWNS
// --------------------------------------------------

export const getAllProductsWithoutPagination = async () => {
  return productRepository.findAllProductsWithoutPagination();
};

// --------------------------------------------------
// GET PRODUCT BY ID
// --------------------------------------------------

export const getProductById = async (id) => {
  const product = await productRepository.findProductById(id);

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  return product;
};

// --------------------------------------------------
// UPDATE PRODUCT
// --------------------------------------------------

export const updateProduct = async (id, productData) => {
  return runTransactionWithRetry(async (tx) => {
    const initialProduct =
      await productRepository.findProductById(id, tx);

    if (!initialProduct) {
      throw new AppError("Product not found.", 404);
    }

    const targetCategoryId =
      productData.categoryId ?? initialProduct.categoryId;

    await lockCategories(
      [initialProduct.categoryId, targetCategoryId],
      tx
    );

    const targetCategory =
      await productRepository.findCategoryById(
        targetCategoryId,
        tx
      );

    if (!targetCategory) {
      throw new AppError("Category not found.", 404);
    }

    const categoryChanged =
      targetCategoryId !== initialProduct.categoryId;

    if (categoryChanged && !targetCategory.isActive) {
      throw new AppError(
        "Cannot move a product to an inactive category.",
        409
      );
    }

    if (
      targetCategory.productProfile !==
      initialProduct.category.productProfile
    ) {
      throw new AppError(
        "A product cannot be moved to a category with a different product profile. Create a separate product instead.",
        409
      );
    }

    let targetSubcategoryId;

    if (productData.subcategoryId !== undefined) {
      targetSubcategoryId = productData.subcategoryId;
    } else if (categoryChanged) {
      targetSubcategoryId = null;
    }

    if (
      targetSubcategoryId !== undefined &&
      targetSubcategoryId !== null
    ) {
      await lockAndValidateSubcategory(
        targetSubcategoryId,
        targetCategoryId,
        tx
      );
    }

    if (
      productData.brandId !== undefined &&
      productData.brandId !== null
    ) {
      await lockAndValidateBrand(productData.brandId, tx);
    }

    await productRepository.lockProduct(id, tx);

    const existingProduct =
      await productRepository.findProductById(id, tx);

    if (!existingProduct) {
      throw new AppError("Product not found.", 404);
    }

    if (
      existingProduct.categoryId !==
        initialProduct.categoryId ||
      existingProduct.subcategoryId !==
        initialProduct.subcategoryId
    ) {
      throw new AppError(
        "The product's category or subcategory changed concurrently. Please try again.",
        409
      );
    }

    if (targetCategory.productProfile === "MEDICINE") {
      if (productData.cosmeticDetails !== undefined) {
        throw new AppError(
          "Cosmetic details cannot be supplied for a medicine category.",
          400
        );
      }
    } else if (targetCategory.productProfile === "COSMETIC") {
      if (productData.medicineDetails !== undefined) {
        throw new AppError(
          "Medicine details cannot be supplied for a cosmetic category.",
          400
        );
      }
    } else if (
      productData.medicineDetails !== undefined ||
      productData.cosmeticDetails !== undefined
    ) {
      throw new AppError(
        "General products cannot contain medicine or cosmetic details.",
        400
      );
    }

    await validateUniqueSku(productData.sku, id, tx);

    const updateData = {
      ...productData,
    };

    if (productData.categoryId !== undefined) {
      updateData.categoryId = targetCategoryId;
    }

    if (targetSubcategoryId !== undefined) {
      updateData.subcategoryId = targetSubcategoryId;
    }

    return productRepository.updateProduct(
      id,
      updateData,
      tx
    );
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
      throw new AppError(
        "Product is already inactive.",
        409
      );
    }

    return productRepository.deactivateProduct(id, tx);
  });
};

// --------------------------------------------------
// REACTIVATE PRODUCT
// --------------------------------------------------

export const reactivateProduct = async (id) => {
  return runTransactionWithRetry(async (tx) => {
    const initialProduct =
      await productRepository.findProductById(id, tx);

    if (!initialProduct) {
      throw new AppError("Product not found.", 404);
    }

    await lockAndValidateCategory(
      initialProduct.categoryId,
      tx
    );

    if (initialProduct.subcategoryId) {
      await lockAndValidateSubcategory(
        initialProduct.subcategoryId,
        initialProduct.categoryId,
        tx
      );
    }

    if (initialProduct.brandId) {
      await lockAndValidateBrand(
        initialProduct.brandId,
        tx
      );
    }

    await productRepository.lockProduct(id, tx);

    const product =
      await productRepository.findProductById(id, tx);

    if (!product) {
      throw new AppError("Product not found.", 404);
    }

    if (
      product.categoryId !== initialProduct.categoryId ||
      product.subcategoryId !== initialProduct.subcategoryId ||
      product.brandId !== initialProduct.brandId
    ) {
      throw new AppError(
        "The product's relationships changed concurrently. Please try again.",
        409
      );
    }

    if (product.isActive) {
      throw new AppError(
        "Product is already active.",
        409
      );
    }

    return productRepository.reactivateProduct(id, tx);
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

    if (unit.isActive) {
      throw new AppError(
        "Product unit is already active.",
        409
      );
    }

    validateUniqueUnitName(product, unit.name, unitId);

    await validateUnitBarcode(unit.barcode, unitId, tx);

    return productRepository.reactivateProductUnit(
      unitId,
      tx
    );
  });
};

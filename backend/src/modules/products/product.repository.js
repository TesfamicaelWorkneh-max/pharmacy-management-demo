
import { prisma } from "../../config/database.js";

// Execute multiple operations in one database transaction.
export const runTransaction = async (callback) => {
  return prisma.$transaction(
    async (tx) => callback(tx),
    {
      isolationLevel: "Serializable",
    }
  );
};

// Lock the parent product row inside a transaction.
export const lockProduct = async (productId, db) => {
  await db.$queryRaw`
    SELECT id
    FROM "Product"
    WHERE id = ${productId}
    FOR UPDATE
  `;
};

// Retrieve only the fields needed for product lifecycle checks.
export const findProductStatusById = async (id, db = prisma) => {
  return db.product.findUnique({
    where: { id },
    select: {
      id: true,
      isActive: true,
    },
  });
};

// Create product with its initial units.
export const createProduct = async (productData, db = prisma) => {
  return db.product.create({
    data: {
      name: productData.name,
      genericName: productData.genericName,
      strength: productData.strength,
      dosageForm: productData.dosageForm,
      requiresPrescription: productData.requiresPrescription,
      sku: productData.sku,
      description: productData.description,
      imageUrl: productData.imageUrl,
      imageFileId: productData.imageFileId,
      reorderLevel: productData.reorderLevel,
      subcategoryId: productData.subcategoryId,
      brandId: productData.brandId,
      units: {
        create: productData.units,
      },
    },
    include: {
      subcategory: {
        select: {
          id: true,
          name: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      brand: {
        select: {
          id: true,
          name: true,
        },
      },
      units: true,
    },
  });
};

export const findAllProducts = async (db = prisma) => {
  return db.product.findMany({
    include: {
      subcategory: {
        select: {
          id: true,
          name: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      brand: {
        select: {
          id: true,
          name: true,
        },
      },
      units: {
        orderBy: {
          createdAt: "asc",
        },
      },
      batches: {
        orderBy: {
          receivedAt: "desc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

export const findProductById = async (id, db = prisma) => {
  return db.product.findUnique({
    where: { id },
    include: {
      subcategory: {
        select: {
          id: true,
          name: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      brand: {
        select: {
          id: true,
          name: true,
        },
      },
      units: {
        orderBy: {
          createdAt: "asc",
        },
      },
      batches: {
        include: {
          unitPrices: true,
        },
        orderBy: {
          receivedAt: "desc",
        },
      },
    },
  });
};

export const findProductBySku = async (sku, db = prisma) => {
  return db.product.findUnique({
    where: { sku },
  });
};

export const findProductUnitByBarcode = async (
  barcode,
  db = prisma
) => {
  return db.productUnit.findUnique({
    where: { barcode },
    include: {
      product: true,
    },
  });
};

export const updateProduct = async (id, productData, db = prisma) => {
  return db.product.update({
    where: { id },
    data: productData,
    include: {
      subcategory: {
        select: {
          id: true,
          name: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      brand: {
        select: {
          id: true,
          name: true,
        },
      },
      units: true,
    },
  });
};

export const deactivateProduct = async (id, db = prisma) => {
  return db.product.update({
    where: { id },
    data: {
      isActive: false,
    },
  });
};

export const findSubcategoryById = async (
  id,
  db = prisma
) => {
  return db.subcategory.findUnique({
    where: { id },
    include: {
      category: {
        select: {
          id: true,
          isActive: true,
        },
      },
    },
  });
};

export const findBrandById = async (id, db = prisma) => {
  return db.brand.findUnique({
    where: { id },
  });
};

export const findProductUnitById = async (
  productId,
  unitId,
  db = prisma
) => {
  return db.productUnit.findFirst({
    where: {
      id: unitId,
      productId,
    },
    include: {
      batchPrices: true,
    },
  });
};

export const createProductUnit = async (
  productId,
  unitData,
  db = prisma
) => {
  return db.productUnit.create({
    data: {
      productId,
      name: unitData.name,
      abbreviation: unitData.abbreviation,
      barcode: unitData.barcode,
      conversionToBaseUnit: unitData.conversionToBaseUnit,
      isBaseUnit: false,
      isSellable: unitData.isSellable,
      isPurchasable: unitData.isPurchasable,
    },
  });
};

export const updateProductUnit = async (
  unitId,
  unitData,
  db = prisma
) => {
  return db.productUnit.update({
    where: { id: unitId },
    data: unitData,
  });
};

export const deactivateProductUnit = async (
  unitId,
  db = prisma
) => {
  return db.productUnit.update({
    where: { id: unitId },
    data: {
      isActive: false,
    },
  });
};
// Reactivate a previously deactivated product unit.
export const reactivateProductUnit = async (
  unitId,
  db = prisma
) => {
  return db.productUnit.update({
    where: { id: unitId },
    data: {
      isActive: true,
    },
  });
};
export const hasProductBatches = async (
  productId,
  db = prisma
) => {
  const count = await db.productBatch.count({
    where: { productId },
  });

  return count > 0;
};


import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTIONS
// --------------------------------------------------

export const runTransaction = async (callback) => {
  return prisma.$transaction(
    async (tx) => callback(tx),
    {
      isolationLevel: "Serializable",
       maxWait: 10000,
       timeout: 30000,
    }
  );
};

const buildProductListWhere = ({
  search,
  categoryId,
  subcategoryId,
  brandId,
  productProfile,
  status,
}) => {
  const where = {};

  // Search across product and related records.
  if (search) {
    where.OR = [
      {
        name: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        sku: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        medicineDetails: {
          is: {
            OR: [
              {
                genericName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                strength: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                dosageForm: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          },
        },
      },
      {
        brand: {
          is: {
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      },
      {
        units: {
          some: {
            barcode: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      },
    ];
  }

  // Exact relationship filters.
  if (categoryId) where.categoryId = categoryId;
  if (subcategoryId) where.subcategoryId = subcategoryId;
  if (brandId) where.brandId = brandId;

  // Product profile belongs to Category.
  if (productProfile) {
    where.category = {
      is: {
        productProfile,
      },
    };
  }

  // Product activation status.
  if (status === "ACTIVE") {
    where.isActive = true;
  } else if (status === "INACTIVE") {
    where.isActive = false;
  }

  return where;
};

// --------------------------------------------------
// GET ALL PRODUCTS (FILTERED + PAGINATED)
// --------------------------------------------------



// --------------------------------------------------
// ROW LOCKING
// --------------------------------------------------

export const lockProduct = async (productId, db) => {
  await db.$queryRaw`
    SELECT id
    FROM "Product"
    WHERE id = ${productId}
    FOR UPDATE
  `;
};

// --------------------------------------------------
// PRODUCT LOOKUP HELPERS
// --------------------------------------------------

export const findProductStatusById = async (
  id,
  db = prisma
) => {
  return db.product.findUnique({
    where: { id },
    select: {
      id: true,
      isActive: true,
    },
  });
};

export const findProductBySku = async (
  sku,
  db = prisma
) => {
  return db.product.findUnique({
    where: { sku },
  });
};

// --------------------------------------------------
// CATEGORY AND SUBCATEGORY LOOKUPS
// --------------------------------------------------

export const findCategoryById = async (
  id,
  db = prisma
) => {
  return db.category.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      productProfile: true,
      isActive: true,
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
          name: true,
          productProfile: true,
          isActive: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// BRAND LOOKUP
// --------------------------------------------------

export const findBrandById = async (
  id,
  db = prisma
) => {
  return db.brand.findUnique({
    where: { id },
  });
};

// --------------------------------------------------
// PRODUCT RELATION INCLUDES
// --------------------------------------------------

const productRelations = {
  category: {
    select: {
      id: true,
      name: true,
      productProfile: true,
      isActive: true,
    },
  },

  subcategory: {
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  },

  brand: {
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  },

  medicineDetails: true,

  cosmeticDetails: true,

  units: {
    orderBy: {
      createdAt: "asc",
    },
  },
};

// --------------------------------------------------
// CREATE PRODUCT
// --------------------------------------------------

export const createProduct = async (
  productData,
  db = prisma
) => {
  const {
    medicineDetails,
    cosmeticDetails,
    units,
    ...sharedFields
  } = productData;

  return db.product.create({
    data: {
      ...sharedFields,

      ...(medicineDetails !== undefined && {
        medicineDetails: {
          create: medicineDetails,
        },
      }),

      ...(cosmeticDetails !== undefined && {
        cosmeticDetails: {
          create: cosmeticDetails,
        },
      }),

      units: {
        create: units,
      },
    },

    include: productRelations,
  });
};

// --------------------------------------------------
// GET ALL PRODUCTS
// --------------------------------------------------

export const findAllProducts = async (
  {
    search,
    categoryId,
    subcategoryId,
    brandId,
    productProfile,
    status,
    page,
    limit,
    sortBy,
    sortOrder,
  },
  db = prisma
) => {
  const where = buildProductListWhere({
    search,
    categoryId,
    subcategoryId,
    brandId,
    productProfile,
    status,
  });

  const skip = (page - 1) * limit;

  const orderBy = [
    {
      [sortBy]: sortOrder,
    },
    {
      id: "asc",
    },
  ];

  const executeQuery = async (tx) => {
    const [products, total] = await Promise.all([
      tx.product.findMany({
        where,
        include: {
          ...productRelations,
        },
        orderBy,
        skip,
        take: limit,
      }),

      tx.product.count({
        where,
      }),
    ]);

    return {
      products,
      total,
    };
  };

  // Use one consistent database snapshot for both queries.
  if (db === prisma) {
    return prisma.$transaction(executeQuery, {
      isolationLevel: "RepeatableRead",
    });
  }

  // Supports an existing transaction client in tests or callers.
  return executeQuery(db);
};

// --------------------------------------------------
// GET PRODUCT BY ID
// --------------------------------------------------
// --------------------------------------------------
// GET ALL PRODUCTS - NO PAGINATION
// --------------------------------------------------

export const findAllProductsWithoutPagination = async (
  filters = {},
  db = prisma
) => {
  const where = buildProductListWhere(filters);

  return db.product.findMany({
    where,
    include: productRelations,
    orderBy: [
      {
        name: "asc",
      },
      {
        id: "asc",
      },
    ],
  });
};
export const findProductById = async (
  id,
  db = prisma
) => {
  return db.product.findUnique({
    where: { id },

    include: {
      ...productRelations,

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

// --------------------------------------------------
// UPDATE PRODUCT
// --------------------------------------------------

export const updateProduct = async (
  id,
  productData,
  db = prisma
) => {
  const {
    medicineDetails,
    cosmeticDetails,
    ...sharedFields
  } = productData;

  const data = {
    ...sharedFields,
  };

  if (medicineDetails !== undefined) {
    data.medicineDetails = {
      upsert: {
        create: medicineDetails,
        update: medicineDetails,
      },
    };
  }

  if (cosmeticDetails !== undefined) {
    data.cosmeticDetails = {
      upsert: {
        create: cosmeticDetails,
        update: cosmeticDetails,
      },
    };
  }

  return db.product.update({
    where: { id },
    data,
    include: productRelations,
  });
};

// --------------------------------------------------
// DEACTIVATE PRODUCT
// --------------------------------------------------

export const deactivateProduct = async (
  id,
  db = prisma
) => {
  return db.product.update({
    where: { id },

    data: {
      isActive: false,
    },
  });
};

// --------------------------------------------------
// PRODUCT UNIT LOOKUPS
// --------------------------------------------------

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

// --------------------------------------------------
// CREATE PRODUCT UNIT
// --------------------------------------------------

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

      conversionToBaseUnit:
        unitData.conversionToBaseUnit,

      isBaseUnit: false,

      isSellable: unitData.isSellable,

      isPurchasable: unitData.isPurchasable,
    },
  });
};

// --------------------------------------------------
// UPDATE PRODUCT UNIT
// --------------------------------------------------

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

// --------------------------------------------------
// DEACTIVATE PRODUCT UNIT
// --------------------------------------------------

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

// --------------------------------------------------
// REACTIVATE PRODUCT UNIT
// --------------------------------------------------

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

// --------------------------------------------------
// INVENTORY CHECKS
// --------------------------------------------------

export const hasProductBatches = async (
  productId,
  db = prisma
) => {
  const count = await db.productBatch.count({
    where: { productId },
  });

  return count > 0;
};
// --------------------------------------------------
// REACTIVATE PRODUCT
// --------------------------------------------------

export const reactivateProduct = async (
  id,
  db = prisma
) => {
  return db.product.update({
    where: { id },

    data: {
      isActive: true,
    },

    include: productRelations,
  });
};
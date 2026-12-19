
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// SHARED PRODUCT INVENTORY SELECT
// --------------------------------------------------

const inventoryProductSelect = {
  id: true,
  name: true,
  sku: true,
  reorderLevel: true,
  isActive: true,

  medicineDetails: {
    select: {
      genericName: true,
      strength: true,
      dosageForm: true,
      requiresPrescription: true,
    },
  },

  cosmeticDetails: {
    select: {
      productType: true,
      skinType: true,
      hairType: true,
      ingredients: true,
      shade: true,
      netContent: true,
      netContentUnit: true,
    },
  },

  category: {
    select: {
      id: true,
      name: true,
      productProfile: true,
    },
  },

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
      conversionToBaseUnit: "asc",
    },
    select: {
      id: true,
      name: true,
      abbreviation: true,
      conversionToBaseUnit: true,
      isBaseUnit: true,
      isSellable: true,
      isPurchasable: true,
      isActive: true,
    },
  },

  batches: {
    orderBy: [
      { expiryDate: "asc" },
      { receivedAt: "asc" },
    ],
    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      purchasePrice: true,
      sellingPrice: true,
      quantityReceived: true,
      remainingQuantity: true,
      expiryDate: true,
      receivedAt: true,
      unitPrices: {
        select: {
          id: true,
          productUnitId: true,
          sellingPrice: true,
        },
      },
    },
  },
};

// --------------------------------------------------
// PRODUCT INVENTORY
// --------------------------------------------------

export const findAllInventoryProducts = async (db = prisma) => {
  return db.product.findMany({
    orderBy: { name: "asc" },
    select: inventoryProductSelect,
  });
};
// --------------------------------------------------
// PAGINATED INVENTORY VALUATION QUERIES
// --------------------------------------------------

export const findInventoryValuationProducts = async (
  { where, skip, take },
  db = prisma,
) => {
  const [products, total] = await Promise.all([
    db.product.findMany({
      where,
      skip,
      take,
      orderBy: [
        { name: "asc" },
        { id: "asc" },
      ],
      select: inventoryProductSelect,
    }),

    db.product.count({ where }),
  ]);

  return { products, total };
};

export const findInventoryValuationBatches = async (
  { where, skip, take },
  db = prisma,
) => {
  const [batches, total] = await Promise.all([
    db.productBatch.findMany({
      where,
      skip,
      take,
      orderBy: [
        { product: { name: "asc" } },
        { expiryDate: "asc" },
        { receivedAt: "asc" },
        { id: "asc" },
      ],
      select: {
        id: true,
        productId: true,
        batchNumber: true,
        status: true,
        expiryDate: true,
        remainingQuantity: true,
        purchasePrice: true,

        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            isActive: true,

            units: {
              select: {
                isActive: true,
                isSellable: true,
              },
            },
          },
        },
      },
    }),

    db.productBatch.count({ where }),
  ]);

  return { batches, total };
};
export const findInventoryProductById = async (
  productId,
  db = prisma,
) => {
  return db.product.findUnique({
    where: { id: productId },
    select: inventoryProductSelect,
  });
};

export const findInventoryBatchesByProductId = async (
  productId,
  db = prisma,
) => {
  return db.productBatch.findMany({
    where: { productId },
    orderBy: [
      { expiryDate: "asc" },
      { receivedAt: "asc" },
    ],
    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      purchasePrice: true,
      sellingPrice: true,
      quantityReceived: true,
      remainingQuantity: true,
      expiryDate: true,
      receivedAt: true,
      unitPrices: {
        select: {
          id: true,
          productUnitId: true,
          sellingPrice: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// STOCK MOVEMENTS
// --------------------------------------------------

const movementInclude = {
  product: {
    select: {
      id: true,
      name: true,
      sku: true,
    },
  },

  productBatch: {
    select: {
      id: true,
      batchNumber: true,
      status: true,
      expiryDate: true,
    },
  },

  createdBy: {
    select: {
      id: true,
      username: true,
    },
  },
};

export const findAllStockMovements = async (db = prisma) => {
  return db.stockMovement.findMany({
    orderBy: [
      { occurredAt: "desc" },
      { createdAt: "desc" },
    ],
    include: movementInclude,
  });
};

export const findStockMovements = async (
  { where, skip, take },
  db = prisma,
) => {
  const [movements, total] = await Promise.all([
    db.stockMovement.findMany({
      where,
      skip,
      take,
      orderBy: [
        { occurredAt: "desc" },
        { createdAt: "desc" },
      ],
      include: movementInclude,
    }),

    db.stockMovement.count({ where }),
  ]);

  return { movements, total };
};
export const getStockMovementDirectionCounts = async (
  where = {},
  db = prisma,
) => {
  const [positiveMovements, negativeMovements] =
    await Promise.all([
      db.stockMovement.count({
        where: {
          ...where,
          quantityDelta: {
            gt: 0,
          },
        },
      }),

      db.stockMovement.count({
        where: {
          ...where,
          quantityDelta: {
            lt: 0,
          },
        },
      }),
    ]);

  return {
    positiveMovements,
    negativeMovements,
  };
};
export const groupStockMovementsByType = async (
  where = {},
  db = prisma,
) => {
  return db.stockMovement.groupBy({
    by: ["movementType"],
    where,
    _count: { _all: true },
    _sum: {
      quantityDelta: true,
    },
  });
};

// --------------------------------------------------
// STOCK ADJUSTMENTS
// --------------------------------------------------

export const findStockAdjustments = async (
  { where, skip, take },
  db = prisma,
) => {
  const [adjustments, total] = await Promise.all([
    db.stockAdjustment.findMany({
      where,
      skip,
      take,
      orderBy: [
        { createdAt: "desc" },
        { updatedAt: "desc" },
      ],
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
          },
        },
        postedBy: {
          select: {
            id: true,
            username: true,
          },
        },
        items: {
          orderBy: { createdAt: "asc" },
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
            productBatch: {
              select: {
                id: true,
                batchNumber: true,
                status: true,
                purchasePrice: true,
                expiryDate: true,
              },
            },
          },
        },
      },
    }),

    db.stockAdjustment.count({ where }),
  ]);

  return { adjustments, total };
};

// --------------------------------------------------
// STOCK WRITE-OFFS
// --------------------------------------------------

export const findStockWriteOffs = async (
  { where, skip, take },
  db = prisma,
) => {
  const [writeOffs, total] = await Promise.all([
    db.stockWriteOff.findMany({
      where,
      skip,
      take,
      orderBy: [
        { createdAt: "desc" },
        { updatedAt: "desc" },
      ],
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
          },
        },
        postedBy: {
          select: {
            id: true,
            username: true,
          },
        },
        items: {
          orderBy: { createdAt: "asc" },
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
            productBatch: {
              select: {
                id: true,
                batchNumber: true,
                status: true,
                purchasePrice: true,
                expiryDate: true,
              },
            },
          },
        },
      },
    }),

    db.stockWriteOff.count({ where }),
  ]);

  return { writeOffs, total };
};
// --------------------------------------------------
// INVENTORY CATEGORIES
// --------------------------------------------------

export const findAllInventoryCategories = async (db = prisma) => {
  return db.category.findMany({
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      isActive: true,
      productProfile: true,
    },
  });
};
// --------------------------------------------------
// EXPIRY NOTIFICATION DATA
// --------------------------------------------------

export const findExpiryNotificationBatches = async (db = prisma) => {
  return db.productBatch.findMany({
    where: {
      status: {
        in: ["ACTIVE", "EXPIRED"],
      },
      remainingQuantity: {
        gt: 0,
      },
      expiryDate: {
        not: null,
      },
    },
    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      expiryDate: true,
      remainingQuantity: true,
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
        },
      },
    },
  });
};

export const findActiveManagers = async (db = prisma) => {
  return db.user.findMany({
    where: {
      role: "MANAGER",
      isActive: true,
    },
    select: {
      id: true,
    },
  });
};
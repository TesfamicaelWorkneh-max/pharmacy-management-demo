
import { prisma } from "../../config/database.js";

/**
 * Returns inventory data for all products.
 *
 * Includes:
 * - Product information
 * - Reorder level
 * - Product units
 * - Inventory batches
 *
 * Business calculations are handled by the service layer.
 */
export const findAllInventoryProducts = async (db = prisma) => {
  return db.product.findMany({
    orderBy: {
      name: "asc",
    },

    select: {
      id: true,
      name: true,
      genericName: true,
      strength: true,
      dosageForm: true,
      sku: true,
      reorderLevel: true,
      isActive: true,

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
          {
            expiryDate: "asc",
          },
          {
            receivedAt: "asc",
          },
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
    },
  });
};

/**
 * Returns one product with its inventory batches.
 *
 * Returns null when the product does not exist.
 */
export const findInventoryProductById = async (
  productId,
  db = prisma,
) => {
  return db.product.findUnique({
    where: {
      id: productId,
    },

    select: {
      id: true,
      name: true,
      genericName: true,
      strength: true,
      dosageForm: true,
      sku: true,
      reorderLevel: true,
      isActive: true,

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
          {
            expiryDate: "asc",
          },
          {
            receivedAt: "asc",
          },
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
    },
  });
};

/**
 * Returns batches for one product.
 *
 * Useful when only batch records are needed.
 */
export const findInventoryBatchesByProductId = async (
  productId,
  db = prisma,
) => {
  return db.productBatch.findMany({
    where: {
      productId,
    },

    orderBy: [
      {
        expiryDate: "asc",
      },
      {
        receivedAt: "asc",
      },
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

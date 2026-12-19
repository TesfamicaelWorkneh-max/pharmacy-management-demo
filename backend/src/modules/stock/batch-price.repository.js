
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTION
// --------------------------------------------------


export const runTransaction = async (callback) => {
  const maxAttempts = 5;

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
        (
          error.code === "P2010" &&
          error.meta?.code === "40001"
        ) ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.message?.includes(
          "could not serialize access"
        );

      if (!isSerializationConflict || attempt === maxAttempts) {
        throw error;
      }

      console.warn(
        `Transaction serialization conflict. Retrying attempt ${attempt + 1}/${maxAttempts}...`
      );

      // Small increasing delay before retrying.
      await new Promise((resolve) =>
        setTimeout(resolve, 25 * attempt)
      );
    }
  }
};


// --------------------------------------------------
// LOCK PRODUCT BATCH
// --------------------------------------------------

export const lockProductBatch = async (batchId, db) => {
  const rows = await db.$queryRaw`
    SELECT id
    FROM "ProductBatch"
    WHERE id = ${batchId}
    FOR UPDATE
  `;

  return rows.length > 0;
};

// --------------------------------------------------
// FIND BATCH
// --------------------------------------------------

export const findBatchForPriceUpdate = async (
  batchId,
  db
) => {
  return db.productBatch.findUnique({
    where: {
      id: batchId,
    },

    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      sellingPrice: true,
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

// --------------------------------------------------
// FIND SELLING UNITS
// --------------------------------------------------

export const findProductUnitsForPriceUpdate = async (
  { productId, productUnitIds },
  db
) => {
  return db.productUnit.findMany({
    where: {
      id: {
        in: productUnitIds,
      },

      productId,

      isActive: true,
      isSellable: true,
    },

    select: {
      id: true,
      productId: true,
      name: true,
      abbreviation: true,
      isBaseUnit: true,
      isSellable: true,
      isActive: true,
    },
  });
};

// --------------------------------------------------
// FIND EXISTING BATCH UNIT PRICES
// --------------------------------------------------

export const findBatchUnitPrices = async (
  { productBatchId, productUnitIds },
  db
) => {
  return db.batchUnitPrice.findMany({
    where: {
      productBatchId,

      productUnitId: {
        in: productUnitIds,
      },
    },

    select: {
      id: true,
      productBatchId: true,
      productUnitId: true,
      productId: true,
      sellingPrice: true,
    },
  });
};

// --------------------------------------------------
// UPDATE CURRENT BATCH UNIT PRICE
// --------------------------------------------------

export const updateBatchUnitPrice = async (
  {
    productBatchId,
    productUnitId,
    sellingPrice,
  },
  db
) => {
  return db.batchUnitPrice.update({
    where: {
      productBatchId_productUnitId: {
        productBatchId,
        productUnitId,
      },
    },

    data: {
      sellingPrice,
    },

    select: {
      id: true,
      productBatchId: true,
      productUnitId: true,
      productId: true,
      sellingPrice: true,
    },
  });
};

// --------------------------------------------------
// SYNCHRONIZE BASE-UNIT PRICE
// --------------------------------------------------

export const updateBatchBaseSellingPrice = async (
  { batchId, sellingPrice },
  db
) => {
  return db.productBatch.update({
    where: {
      id: batchId,
    },

    data: {
      sellingPrice,
    },

    select: {
      id: true,
      sellingPrice: true,
    },
  });
};

// --------------------------------------------------
// CREATE PRICE CHANGE AUDIT
// --------------------------------------------------

export const createBatchPriceChange = async (
  {
    productBatchId,
    productUnitId,
    productId,
    oldSellingPrice,
    newSellingPrice,
    reason,
    changedById,
  },
  db
) => {
  return db.batchUnitPriceChange.create({
    data: {
      productBatchId,
      productUnitId,
      productId,

      oldSellingPrice,
      newSellingPrice,

      reason,
      changedById,
    },

    select: {
      id: true,
      productBatchId: true,
      productUnitId: true,
      productId: true,

      oldSellingPrice: true,
      newSellingPrice: true,

      reason: true,
      changedById: true,
      createdAt: true,

      changedBy: {
        select: {
          id: true,
          username: true,
          role: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// PRICE HISTORY
// --------------------------------------------------

export const findBatchPriceHistory = async (
  { batchId, skip = 0, take = 20 },
  db = prisma
) => {
  return db.batchUnitPriceChange.findMany({
    where: {
      productBatchId: batchId,
    },

    skip,
    take,

    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],

    select: {
      id: true,
      productBatchId: true,
      productUnitId: true,
      productId: true,

      oldSellingPrice: true,
      newSellingPrice: true,

      reason: true,
      createdAt: true,

      productUnit: {
        select: {
          id: true,
          name: true,
          abbreviation: true,
        },
      },

      changedBy: {
        select: {
          id: true,
          username: true,
          role: true,
        },
      },
    },
  });
};
export const findBatchById = async (batchId, db = prisma) => {
  return db.productBatch.findUnique({
    where: { id: batchId },
    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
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
// --------------------------------------------------
// PRICE HISTORY COUNT
// --------------------------------------------------

export const countBatchPriceHistory = async (
  batchId,
  db = prisma
) => {
  return db.batchUnitPriceChange.count({
    where: {
      productBatchId: batchId,
    },
  });
};
// --------------------------------------------------
// FIND CURRENT BATCH SELLING PRICES
// --------------------------------------------------

export const findBatchCurrentPrices = async (batchId, db = prisma) => {
  return db.productBatch.findUnique({
    where: {
      id: batchId,
    },

    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      sellingPrice: true,

      product: {
        select: {
          id: true,
          name: true,
          sku: true,
        },
      },

      unitPrices: {
        orderBy: {
          productUnit: {
            isBaseUnit: "desc",
          },
        },

        select: {
          id: true,
          productUnitId: true,
          sellingPrice: true,

          productUnit: {
            select: {
              id: true,
              name: true,
              abbreviation: true,
              isBaseUnit: true,
              isSellable: true,
              isActive: true,
            },
          },
        },
      },
    },
  });
};
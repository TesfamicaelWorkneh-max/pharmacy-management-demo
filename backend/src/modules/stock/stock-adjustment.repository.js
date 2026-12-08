
import * as stockReceiptRepository from "./stock-receipt.repository.js";
import { prisma } from "../../config/database.js";
// --------------------------------------------------
// TRANSACTION
// --------------------------------------------------

export const runTransaction = stockReceiptRepository.runTransaction;

// --------------------------------------------------
// LOCK ADJUSTMENT
// --------------------------------------------------

export const lockStockAdjustment = async (adjustmentId, db) => {
  await db.$queryRaw`
    SELECT id
    FROM "StockAdjustment"
    WHERE id = ${adjustmentId}
    FOR UPDATE
  `;
};

// --------------------------------------------------
// LOCK PRODUCT BATCHES
// --------------------------------------------------

export const lockProductBatches = async (batchIds, db) => {
  const sortedBatchIds = [...new Set(batchIds)].sort();

  for (const batchId of sortedBatchIds) {
    await db.$queryRaw`
      SELECT id
      FROM "ProductBatch"
      WHERE id = ${batchId}
      FOR UPDATE
    `;
  }
};
// --------------------------------------------------
// FIND BATCHES
// --------------------------------------------------

export const findProductBatchesByIds = async (batchIds, db) => {
  return db.productBatch.findMany({
    where: {
      id: {
        in: batchIds,
      },
    },
    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      purchasePrice: true,
      remainingQuantity: true,
      expiryDate: true,
    },
    orderBy: {
      id: "asc",
    },
  });
};

// --------------------------------------------------
// CREATE ADJUSTMENT
// --------------------------------------------------

export const createStockAdjustment = async (data, db) => {
  return db.stockAdjustment.create({
    data: {
      adjustmentNumber: data.adjustmentNumber,
      reason: data.reason,
      notes: data.notes ?? null,
      createdById: data.createdById,

      items: {
        create: data.items.map((item) => ({
          productId: item.productId,
          productBatchId: item.productBatchId,
          countedQuantity: item.countedQuantity,
          notes: item.notes ?? null,
        })),
      },
    },
    select: {
      id: true,
      adjustmentNumber: true,
      status: true,
      reason: true,
      notes: true,
      createdById: true,
      createdAt: true,
      items: {
        select: {
          id: true,
          productId: true,
          productBatchId: true,
          countedQuantity: true,
          notes: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// FIND ADJUSTMENT
// --------------------------------------------------

export const findStockAdjustmentById = async (adjustmentId,   db = prisma) => {
  return db.stockAdjustment.findUnique({
    where: {
      id: adjustmentId,
    },
    include: {
      items: {
        orderBy: {
          createdAt: "asc",
        },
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
              remainingQuantity: true,
              expiryDate: true,
            },
          },
        },
      },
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
    },
  });
};

// --------------------------------------------------
// FIND ALL ADJUSTMENTS
// --------------------------------------------------

export const findAllStockAdjustments = async (db = prisma) => {
  return db.stockAdjustment.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      adjustmentNumber: true,
      status: true,
      reason: true,
      createdAt: true,
      postedAt: true,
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
      _count: {
        select: {
          items: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// UPDATE DRAFT
// --------------------------------------------------

export const updateStockAdjustment = async (
  adjustmentId,
  data,
  db
) => {
  return db.stockAdjustment.update({
    where: {
      id: adjustmentId,
    },
    data: {
      reason: data.reason,
      notes: data.notes ?? null,

      items: {
        deleteMany: {},
        create: data.items.map((item) => ({
          productId: item.productId,
          productBatchId: item.productBatchId,
          countedQuantity: item.countedQuantity,
          notes: item.notes ?? null,
        })),
      },
    },
    select: {
      id: true,
      adjustmentNumber: true,
      status: true,
      reason: true,
      notes: true,
      items: true,
    },
  });
};

// --------------------------------------------------
// UPDATE BATCH QUANTITY
// --------------------------------------------------

export const updateBatchQuantity = async (
  productBatchId,
  remainingQuantity,
  db
) => {
  return db.productBatch.update({
    where: {
      id: productBatchId,
    },
    data: {
      remainingQuantity,
    },
  });
};

// --------------------------------------------------
// CREATE STOCK MOVEMENT
// --------------------------------------------------

export const createStockMovement = async (data, db) => {
  return db.stockMovement.create({
    data: {
      productId: data.productId,
      productBatchId: data.productBatchId,

      movementType: data.movementType,

      quantityDelta: data.quantityDelta,
      quantityBefore: data.quantityBefore,
      quantityAfter: data.quantityAfter,

      unitCostSnapshot: data.unitCostSnapshot,

      referenceType: "STOCK_ADJUSTMENT",
      referenceId: data.referenceId,

      reason: data.reason,
      notes: data.notes ?? null,

      createdById: data.createdById,
      occurredAt: data.occurredAt,
    },
  });
};

// --------------------------------------------------
// POST ADJUSTMENT
// --------------------------------------------------

export const markStockAdjustmentPosted = async (
  adjustmentId,
  postedById,
  postedAt,
  db
) => {
  return db.stockAdjustment.update({
    where: {
      id: adjustmentId,
    },
    data: {
      status: "POSTED",
      postedById,
      postedAt,
    },
  });
};
// --------------------------------------------------
// SAVE ADJUSTMENT ITEM POSTING SNAPSHOT
// --------------------------------------------------

export const updateStockAdjustmentItemPostingData = async (
  itemId,
  data,
  db
) => {
  return db.stockAdjustmentItem.update({
    where: {
      id: itemId,
    },
    data: {
      quantityBefore: data.quantityBefore,
      quantityDelta: data.quantityDelta,
    },
  });
};
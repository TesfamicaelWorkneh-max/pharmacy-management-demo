
import * as stockReceiptRepository from "./stock-receipt.repository.js";
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTION
// --------------------------------------------------

export const runTransaction = stockReceiptRepository.runTransaction;

// --------------------------------------------------
// LOCK WRITE-OFF
// --------------------------------------------------

export const lockStockWriteOff = async (writeOffId, db) => {
  await db.$queryRaw`
    SELECT id
    FROM "StockWriteOff"
    WHERE id = ${writeOffId}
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
// CREATE WRITE-OFF
// --------------------------------------------------

export const createStockWriteOff = async (data, db) => {
  return db.stockWriteOff.create({
    data: {
      writeOffNumber: data.writeOffNumber,
      reason: data.reason,
      notes: data.notes ?? null,
      createdById: data.createdById,

      items: {
        create: data.items.map((item) => ({
          productId: item.productId,
          productBatchId: item.productBatchId,
          writeOffQuantity: item.writeOffQuantity,
          notes: item.notes ?? null,
        })),
      },
    },
    select: {
      id: true,
      writeOffNumber: true,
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
          writeOffQuantity: true,
          notes: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// FIND WRITE-OFF
// --------------------------------------------------

// --------------------------------------------------
// FIND WRITE-OFF
// --------------------------------------------------

export const findStockWriteOffById = async (
  writeOffId,
  db = prisma
) => {
  return db.stockWriteOff.findUnique({
    where: {
      id: writeOffId,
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
              purchasePrice: true, // FIX: Return batch purchase price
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
// FIND ALL WRITE-OFFS
// --------------------------------------------------

export const findAllStockWriteOffs = async (db = prisma) => {
  return db.stockWriteOff.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      writeOffNumber: true,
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

export const updateStockWriteOff = async (
  writeOffId,
  data,
  db
) => {
  return db.stockWriteOff.update({
    where: {
      id: writeOffId,
    },
    data: {
      reason: data.reason,
      notes: data.notes ?? null,

      items: {
        deleteMany: {},
        create: data.items.map((item) => ({
          productId: item.productId,
          productBatchId: item.productBatchId,
          writeOffQuantity: item.writeOffQuantity,
          notes: item.notes ?? null,
        })),
      },
    },
    select: {
      id: true,
      writeOffNumber: true,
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

      movementType: "WRITE_OFF",

      quantityDelta: data.quantityDelta,
      quantityBefore: data.quantityBefore,
      quantityAfter: data.quantityAfter,

      unitCostSnapshot: data.unitCostSnapshot,

      referenceType: "STOCK_WRITE_OFF",
      referenceId: data.referenceId,

      reason: data.reason,
      notes: data.notes ?? null,

      createdById: data.createdById,
      occurredAt: data.occurredAt,
    },
  });
};

// --------------------------------------------------
// POST WRITE-OFF
// --------------------------------------------------

export const markStockWriteOffPosted = async (
  writeOffId,
  postedById,
  postedAt,
  db
) => {
  return db.stockWriteOff.update({
    where: {
      id: writeOffId,
    },
    data: {
      status: "POSTED",
      postedById,
      postedAt,
    },
  });
};

// --------------------------------------------------
// SAVE WRITE-OFF ITEM POSTING SNAPSHOT
// --------------------------------------------------

export const updateStockWriteOffItemPostingData = async (
  itemId,
  data,
  db
) => {
  return db.stockWriteOffItem.update({
    where: {
      id: itemId,
    },
    data: {
      quantityBefore: data.quantityBefore,
      quantityAfter: data.quantityAfter,
    },
  });
};

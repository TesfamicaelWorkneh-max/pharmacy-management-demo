
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTIONS AND LOCKS
// --------------------------------------------------

export const runTransaction = async (callback) => {
  return prisma.$transaction(
    async (tx) => callback(tx),
    { isolationLevel: "Serializable" },
  );
};

export const lockProductBatch = async (batchId, db) => {
  const rows = await db.$queryRaw`
    SELECT id FROM "ProductBatch" WHERE id = ${batchId} FOR UPDATE
  `;

  return rows.length > 0;
};

// --------------------------------------------------
// QUARANTINE BATCH QUERIES
// --------------------------------------------------

const batchInclude = {
  product: {
    select: {
      id: true,
      name: true,
      sku: true,
      isActive: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },

  unitPrices: {
    select: {
      id: true,
      productUnitId: true,
      sellingPrice: true,
      productUnit: {
        select: {
          name: true,
          abbreviation: true,
        },
      },
    },
  },
};

export const findQuarantinedBatches = async (
  { where, skip, take },
  db = prisma,
) => {
  const [batches, total] = await Promise.all([
    db.productBatch.findMany({
      where,
      skip,
      take,
      orderBy: [
        { updatedAt: "desc" },
        { receivedAt: "desc" },
      ],
      include: {
        ...batchInclude,
        statusHistory: {
          take: 1,
          orderBy: { performedAt: "desc" },
          include: {
            performedBy: {
              select: {
                id: true,
                username: true,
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

export const findBatchById = async (batchId, db = prisma) => {
  return db.productBatch.findUnique({
    where: { id: batchId },
    include: {
      ...batchInclude,
      statusHistory: {
        orderBy: { performedAt: "desc" },
        include: {
          performedBy: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      },
    },
  });
};

export const updateBatchStatus = async (
  batchId,
  status,
  db,
) => {
  return db.productBatch.update({
    where: { id: batchId },
    data: { status },
  });
};

export const createBatchStatusHistory = async (
  data,
  db,
) => {
  return db.batchStatusHistory.create({
    data: {
      productBatchId: data.productBatchId,
      action: data.action,
      previousStatus: data.previousStatus,
      newStatus: data.newStatus,
      reason: data.reason,
      notes: data.notes ?? null,
      performedById: data.performedById,
    },
  });
};

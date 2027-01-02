import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTIONS AND LOCKS
// --------------------------------------------------

// --------------------------------------------------
// TRANSACTION
// --------------------------------------------------

export const runTransaction = (callback) => {
  return prisma.$transaction(callback, {
    isolationLevel: "Serializable",
    maxWait: 10000,
    timeout: 15000,
  });
};

export const lockSale = async (saleId, db) => {
  const rows = await db.$queryRaw`
    SELECT id FROM "Sale" WHERE id = ${saleId} FOR UPDATE
  `;
  return rows.length > 0;
};

export const lockSaleReturn = async (returnId, db) => {
  const rows = await db.$queryRaw`
    SELECT id FROM "SaleReturn" WHERE id = ${returnId} FOR UPDATE
  `;
  return rows.length > 0;
};

export const lockProductBatches = async (batchIds, db) => {
  const sortedIds = [...new Set(batchIds)].sort();
  for (const batchId of sortedIds) {
    await db.$queryRaw`
      SELECT id FROM "ProductBatch" WHERE id = ${batchId} FOR UPDATE
    `;
  }
};

// --------------------------------------------------
// SALE / ALLOCATION QUERIES
// --------------------------------------------------

export const findSaleWithAllocations = async (saleId, db = prisma) => {
  return db.sale.findUnique({
    where: { id: saleId },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          batchAllocations: {
            orderBy: { createdAt: "asc" },
            include: {
              productBatch: {
                select: {
                  id: true,
                  batchNumber: true,
                  status: true,
                  expiryDate: true,
                  remainingQuantity: true,
                  purchasePrice: true,
                  sellingPrice: true,
                  unitPrices: {
                    select: {
                      productUnitId: true,
                      sellingPrice: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
};

export const findReturnItemsForAllocations = async (
  allocationIds,
  db = prisma
) => {
  return db.saleReturnItem.findMany({
    where: {
      allocationId: { in: allocationIds },
      saleReturn: {
        is: { status: { in: ["PENDING", "APPROVED"] } },
      },
    },
    select: {
      allocationId: true,
      requestedBaseQuantity: true,
      approvedBaseQuantity: true,
      saleReturn: { select: { status: true } },
    },
  });
};

export const findApprovedReturnItemsForAllocation = async (
  allocationId,
  db
) => {
  return db.saleReturnItem.findMany({
    where: {
      allocationId,
      saleReturn: { is: { status: "APPROVED" } },
    },
    select: {
      approvedBaseQuantity: true,
      refundAmount: true,
    },
  });
};
export const findApprovedReturnsForSale = async (saleId, db) => {
  return db.saleReturn.findMany({
    where: { saleId, status: "APPROVED" },
    select: { refundAmount: true },
  });
};

// --------------------------------------------------
// CREATE / READ RETURN
// --------------------------------------------------

export const createSaleReturn = async (data, db) => {
  return db.saleReturn.create({
    data: {
      returnNumber: data.returnNumber,
      saleId: data.saleId,
      reason: data.reason,
      notes: data.notes ?? null,
      requestedById: data.requestedById,
      items: {
        create: data.items.map((item) => ({
          saleItemId: item.saleItemId,
          allocationId: item.allocationId,
          productId: item.productId,
          productBatchId: item.productBatchId,
          requestedBaseQuantity: item.requestedBaseQuantity,
          itemCondition: item.itemCondition,
        })),
      },
    },
    select: { id: true, returnNumber: true },
  });
};

const returnInclude = {
  sale: {
    select: {
      id: true,
      saleNumber: true,
      totalAmount: true,
      soldAt: true,
    },
  },
  requestedBy: { select: { id: true, username: true } },
  reviewedBy: { select: { id: true, username: true } },
  items: {
    orderBy: { createdAt: "asc" },
    include: {
      saleItem: {
        select: {
          id: true,
          productNameSnapshot: true,
          skuSnapshot: true,
          unitNameSnapshot: true,
          unitAbbreviationSnapshot: true,
          unitConversionSnapshot: true,
        },
      },
      allocation: {
        select: {
          id: true,
          allocatedBaseQuantity: true,
          sellingPricePerSaleUnit: true,
          unitCostSnapshot: true,
          lineAmount: true,
          costAmount: true,
        },
      },
      originalBatch: {
        select: {
          id: true,
          batchNumber: true,
          status: true,
          expiryDate: true,
        },
      },
      returnBatch: {
        select: {
          id: true,
          batchNumber: true,
          status: true,
        },
      },
    },
  },
  refunds: {
    orderBy: { paidAt: "asc" },
    include: {
      paidBy: { select: { id: true, username: true } },
    },
  },
};

export const findSaleReturnById = async (returnId, db = prisma) => {
  return db.saleReturn.findUnique({
    where: { id: returnId },
    include: returnInclude,
  });
};

export const findAllSaleReturns = async (
  {
    page = 1,
    limit = 10,
    search = "",
    status = "ALL",
    refundStatus = "ALL",
  } = {},
  db = prisma
) => {
  const where = {};

  if (status !== "ALL") {
    where.status = status;
  }

  if (refundStatus !== "ALL") {
    where.refundStatus = refundStatus;
  }

  const normalizedSearch = search.trim();

  if (normalizedSearch) {
    where.OR = [
      {
        returnNumber: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        saleId: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        sale: {
          is: {
            saleNumber: {
              contains: normalizedSearch,
              mode: "insensitive",
            },
          },
        },
      },
    ];
  }

  const skip = (page - 1) * limit;

  const [returns, totalRecords] = await Promise.all([
    db.saleReturn.findMany({
      where,
      include: {
        sale: {
          select: {
            id: true,
            saleNumber: true,
            soldAt: true,
          },
        },
        requestedBy: {
          select: {
            id: true,
            username: true,
          },
        },
        reviewedBy: {
          select: {
            id: true,
            username: true,
          },
        },
        _count: {
          select: {
            items: true,
            refunds: true,
          },
        },
      },
      orderBy: [
        { createdAt: "desc" },
        { id: "desc" },
      ],
      skip,
      take: limit,
    }),

    db.saleReturn.count({ where }),
  ]);

  return {
    returns,
    pagination: {
      page,
      limit,
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
      hasNextPage: page * limit < totalRecords,
      hasPreviousPage: page > 1,
    },
  };
};
// --------------------------------------------------
// APPROVAL / REJECTION
// --------------------------------------------------

export const updateSaleReturnItemApproval = async (
  itemId,
  data,
  db
) => {
  return db.saleReturnItem.update({
    where: { id: itemId },
    data: {
      approvedBaseQuantity: data.approvedBaseQuantity,
      disposition: data.disposition,
      refundAmount: data.refundAmount,
      costAmount: data.costAmount,
      quantityBefore: data.quantityBefore ?? null,
      quantityAfter: data.quantityAfter ?? null,
      returnBatchId: data.returnBatchId ?? null,
    },
  });
};

export const updateSaleReturnStatus = async (
  returnId,
  data,
  db
) => {
  return db.saleReturn.update({
    where: { id: returnId },
    data,
  });
};

// --------------------------------------------------
// INVENTORY RESTOCK / QUARANTINE
// --------------------------------------------------

export const updateBatchQuantity = async (
  batchId,
  remainingQuantity,
  db
) => {
  return db.productBatch.update({
    where: { id: batchId },
    data: { remainingQuantity },
  });
};

export const createQuarantineBatch = async (data, db) => {
  return db.productBatch.create({
    data: {
      productId: data.productId,
      batchNumber: data.batchNumber,
      status: "QUARANTINED",
      purchasePrice: data.purchasePrice,
      sellingPrice: data.sellingPrice,
      quantityReceived: data.quantity,
      remainingQuantity: data.quantity,
      expiryDate: data.expiryDate,
      receivedAt: data.receivedAt,
      unitPrices: {
        create: data.unitPrices.map((price) => ({
          sellingPrice: price.sellingPrice,
          productUnit: {
            connect: {
              id_productId: {
                id: price.productUnitId,
                productId: data.productId,
              },
            },
          },
        })),
      },
    },
    select: { id: true, batchNumber: true, status: true },
  });
};

export const createStockMovement = async (data, db) => {
  return db.stockMovement.create({
    data: {
      productId: data.productId,
      productBatchId: data.productBatchId,
      movementType: "SALE_RETURN",
      quantityDelta: data.quantityDelta,
      quantityBefore: data.quantityBefore,
      quantityAfter: data.quantityAfter,
      unitCostSnapshot: data.unitCostSnapshot,
      referenceType: "SALE_RETURN_ITEM",
      referenceId: data.referenceId,
      reason: data.reason,
      notes: data.notes ?? null,
      createdById: data.createdById,
      occurredAt: data.occurredAt,
    },
  });
};

// --------------------------------------------------
// REFUND PAYOUTS
// --------------------------------------------------

export const findRefundsForReturn = async (returnId, db) => {
  return db.returnRefund.findMany({
    where: { returnId },
    select: { amount: true },
  });
};

export const createReturnRefund = async (data, db) => {
  return db.returnRefund.create({
    data: {
      returnId: data.returnId,
      method: data.method,
      amount: data.amount,
      referenceNumber: data.referenceNumber ?? null,
      notes: data.notes ?? null,
      paidById: data.paidById,
      paidAt: data.paidAt,
    },
    include: {
      paidBy: { select: { id: true, username: true } },
    },
  });
};

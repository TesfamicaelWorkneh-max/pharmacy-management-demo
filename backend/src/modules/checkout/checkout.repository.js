
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTIONS
// --------------------------------------------------

export const runTransaction = async (callback) => {
  return prisma.$transaction(async (tx) => callback(tx), {
    isolationLevel: "Serializable",
  });
};

// --------------------------------------------------
// ROW LOCKING
// --------------------------------------------------

export const lockSalesOrder = async (orderId, db) => {
  const rows = await db.$queryRaw`
    SELECT id
    FROM "SalesOrder"
    WHERE id = ${orderId}
    FOR UPDATE
  `;

  return rows.length > 0;
};

export const lockProduct = async (productId, db) => {
  const rows = await db.$queryRaw`
    SELECT id
    FROM "Product"
    WHERE id = ${productId}
    FOR UPDATE
  `;

  return rows.length > 0;
};

// Lock products in a deterministic order to reduce deadlocks.

export const lockProducts = async (productIds, db) => {
  const uniqueIds = [...new Set(productIds)].sort();

  for (const productId of uniqueIds) {
    const locked = await lockProduct(productId, db);

    if (!locked) {
      return false;
    }
  }

  return true;
};

// Lock eligible batches for a product.
// We lock all active, unexpired batches with positive stock,
// including batches that may not yet have a price for the
// requested selling unit.

export const lockProductBatches = async (productId, asOfDate, db) => {
  const rows = await db.$queryRaw`
    SELECT id
    FROM "ProductBatch"
    WHERE "productId" = ${productId}
      AND status = 'ACTIVE'
      AND "remainingQuantity" > 0
      AND (
        "expiryDate" IS NULL
        OR "expiryDate" >= ${asOfDate}
      )
    ORDER BY id ASC
    FOR UPDATE
  `;

  return rows.map((row) => row.id);
};

// --------------------------------------------------
// CHECKOUT SALES ORDER
// --------------------------------------------------
export const findSalesOrderForCheckout = async (
  orderId,
  db = prisma,
) => {
  return db.salesOrder.findUnique({
    where: {
      id: orderId,
    },

    include: {
      seller: {
        select: {
          id: true,
          username: true,
          role: true,
          isActive: true,
        },
      },

      cashier: {
        select: {
          id: true,
          username: true,
          role: true,
          isActive: true,
        },
      },

      items: {
        include: {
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

          productUnit: {
            select: {
              id: true,
              productId: true,
              name: true,
              abbreviation: true,
              conversionToBaseUnit: true,
              isBaseUnit: true,
              isSellable: true,
              isActive: true,
            },
          },
        },

        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });
};

// --------------------------------------------------
// CHECKOUT PRODUCT BATCHES
// --------------------------------------------------

export const findCheckoutBatchesForProduct = async (
  productId,
  productUnitId,
  asOfDate,
  db = prisma,
) => {
  return db.productBatch.findMany({
    where: {
      productId,

      status: "ACTIVE",

      remainingQuantity: {
        gt: 0,
      },

      OR: [
        {
          expiryDate: null,
        },
        {
          expiryDate: {
            gte: asOfDate,
          },
        },
      ],
    },

    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,

      purchasePrice: true,
      remainingQuantity: true,

      expiryDate: true,
      receivedAt: true,

      unitPrices: {
        where: {
          productUnitId,
        },

        select: {
          productUnitId: true,
          sellingPrice: true,
        },
      },
    },

    orderBy: [
      {
        expiryDate: {
          sort: "asc",
          nulls: "last",
        },
      },
      {
        receivedAt: "asc",
      },
      {
        id: "asc",
      },
    ],
  });
};

// --------------------------------------------------
// CHECKOUT PAYMENT QUERIES
// --------------------------------------------------

export const findActivePaymentsForCheckout = async (
  orderId,
  db,
) => {
  return db.payment.findMany({
    where: {
      salesOrderId: orderId,

      status: {
        in: ["PENDING", "CONFIRMED"],
      },
    },

    select: {
      id: true,
      salesOrderId: true,
      saleId: true,
      status: true,
      amount: true,
      quoteFingerprint: true,
      method: true,
    },

    orderBy: [
      {
        createdAt: "asc",
      },
      {
        id: "asc",
      },
    ],
  });
};

// --------------------------------------------------
// BATCH INVENTORY
// --------------------------------------------------

// Read the current batch quantity.
// The service must lock eligible batches before calling this.

export const findBatchInventory = async (
  productBatchId,
  productId,
  db,
) => {
  return db.productBatch.findFirst({
    where: {
      id: productBatchId,
      productId,
    },

    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      remainingQuantity: true,
      purchasePrice: true,
      expiryDate: true,
    },
  });
};

// Conditional inventory deduction.
// The update succeeds only if the batch:
// - Belongs to the expected product.
// - Is ACTIVE.
// - Has sufficient remaining quantity.
// - Has not expired as of the checkout business date.

export const decrementBatchInventory = async (
  { productBatchId, productId, quantity, asOfDate },
  db,
) => {
  return db.productBatch.updateMany({
    where: {
      id: productBatchId,
      productId,
      status: "ACTIVE",

      remainingQuantity: {
        gte: quantity,
      },

      OR: [
        {
          expiryDate: null,
        },
        {
          expiryDate: {
            gte: asOfDate,
          },
        },
      ],
    },

    data: {
      remainingQuantity: {
        decrement: quantity,
      },
    },
  });
};

// --------------------------------------------------
// CREATE SALE
// --------------------------------------------------

export const createSale = async (saleData, db) => {
  return db.sale.create({
    data: {
      saleNumber: saleData.saleNumber,
      salesOrderId: saleData.salesOrderId,

      sellerId: saleData.sellerId,
      cashierId: saleData.cashierId,

      totalAmount: saleData.totalAmount,
      totalCost: saleData.totalCost,
      grossProfit: saleData.grossProfit,

      ...(saleData.soldAt && {
        soldAt: saleData.soldAt,
      }),
    },
  });
};

// --------------------------------------------------
// CREATE SALE ITEM
// --------------------------------------------------

export const createSaleItem = async (itemData, db) => {
  return db.saleItem.create({
    data: {
      saleId: itemData.saleId,

      productId: itemData.productId,
      productUnitId: itemData.productUnitId,

      quantity: itemData.quantity,

      productNameSnapshot: itemData.productNameSnapshot,
      skuSnapshot: itemData.skuSnapshot,

      categoryIdSnapshot: itemData.categoryIdSnapshot,
      categoryNameSnapshot: itemData.categoryNameSnapshot,

      unitNameSnapshot: itemData.unitNameSnapshot,
      unitAbbreviationSnapshot: itemData.unitAbbreviationSnapshot,

      unitConversionSnapshot: itemData.unitConversionSnapshot,

      lineTotal: itemData.lineTotal,
      costOfGoodsSold: itemData.costOfGoodsSold,
    },
  });
};
// --------------------------------------------------
// CREATE BATCH ALLOCATION
// --------------------------------------------------

export const createBatchAllocation = async (
  allocationData,
  db,
) => {
  return db.saleItemBatchAllocation.create({
    data: {
      saleItemId: allocationData.saleItemId,

      productBatchId: allocationData.productBatchId,
      productId: allocationData.productId,

      allocatedBaseQuantity: allocationData.allocatedBaseQuantity,

      sellingPricePerSaleUnit:
        allocationData.sellingPricePerSaleUnit,

      unitCostSnapshot: allocationData.unitCostSnapshot,

      lineAmount: allocationData.lineAmount,
      costAmount: allocationData.costAmount,
    },
  });
};

// --------------------------------------------------
// STOCK MOVEMENT LEDGER
// --------------------------------------------------

export const createStockMovement = async (
  movementData,
  db,
) => {
  return db.stockMovement.create({
    data: {
      productId: movementData.productId,
      productBatchId: movementData.productBatchId,

      movementType: "SALE",

      quantityDelta: movementData.quantityDelta,

      quantityBefore: movementData.quantityBefore,
      quantityAfter: movementData.quantityAfter,

      unitCostSnapshot: movementData.unitCostSnapshot,

      referenceType: "SALE_ITEM_BATCH_ALLOCATION",
      referenceId: movementData.referenceId,

      reason: "Stock deducted for completed sale.",
      notes: movementData.notes ?? null,

      createdById: movementData.createdById,
    },
  });
};

// --------------------------------------------------
// LINK CONFIRMED PAYMENTS TO SALE
// --------------------------------------------------

export const linkConfirmedPaymentsToSale = async (
  { salesOrderId, saleId, quoteFingerprint },
  db,
) => {
  return db.payment.updateMany({
    where: {
      salesOrderId,
      quoteFingerprint,
      status: "CONFIRMED",
      saleId: null,
    },

    data: {
      saleId,
    },
  });
};

// --------------------------------------------------
// CONVERT SALES ORDER
// --------------------------------------------------

export const convertSalesOrderToSale = async (
  { orderId, cashierId, convertedAt },
  db,
) => {
  return db.salesOrder.updateMany({
    where: {
      id: orderId,
      status: "IN_REVIEW",
      cashierId,
    },

    data: {
      status: "CONVERTED_TO_SALE",
      convertedAt,
    },
  });
};

// --------------------------------------------------
// SALES ORDER EVENT
// --------------------------------------------------

export const createSalesOrderEvent = async (
  eventData,
  db,
) => {
  return db.salesOrderEvent.create({
    data: {
      orderId: eventData.orderId,
      actorId: eventData.actorId,

      eventType: "CONVERTED_TO_SALE",

      fromStatus: "IN_REVIEW",
      toStatus: "CONVERTED_TO_SALE",

      notes: eventData.notes ?? null,
    },
  });
};

// --------------------------------------------------
// COMPLETED SALE QUERY
// --------------------------------------------------

export const findCompletedSaleById = async (
  saleId,
  db = prisma,
) => {
  return db.sale.findUnique({
    where: {
      id: saleId,
    },

    include: {
      seller: {
        select: {
          id: true,
          username: true,
        },
      },

      cashier: {
        select: {
          id: true,
          username: true,
        },
      },

      salesOrder: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          convertedAt: true,
        },
      },

      items: {
        include: {
          batchAllocations: {
            include: {
              productBatch: {
                select: {
                  id: true,
                  batchNumber: true,
                  expiryDate: true,
                },
              },
            },

            orderBy: {
              createdAt: "asc",
            },
          },
        },

        orderBy: {
          createdAt: "asc",
        },
      },

      payments: {
        orderBy: [
          {
            createdAt: "asc",
          },
          {
            id: "asc",
          },
        ],
      },
    },
  });
};

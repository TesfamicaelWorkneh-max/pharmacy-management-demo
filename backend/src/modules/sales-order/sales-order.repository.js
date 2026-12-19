
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTIONS
// --------------------------------------------------

export const runTransaction = async (callback) => {
  return prisma.$transaction(
    async (tx) => callback(tx),
    {
      isolationLevel: "Serializable",
    }
  );
};

// --------------------------------------------------
// ROW LOCKING
// --------------------------------------------------

export const lockSalesOrder = async (orderId, db) => {
  await db.$queryRaw`
    SELECT id
    FROM "SalesOrder"
    WHERE id = ${orderId}
    FOR UPDATE
  `;
};

export const lockProduct = async (productId, db) => {
  await db.$queryRaw`
    SELECT id
    FROM "Product"
    WHERE id = ${productId}
    FOR UPDATE
  `;
};

// --------------------------------------------------
// SALES ORDER QUERIES
// --------------------------------------------------

export const findSalesOrderById = async (
  orderId,
  db = prisma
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
        },
      },

      cashier: {
        select: {
          id: true,
          username: true,
          role: true,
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
            },
          },

          productUnit: {
            select: {
              id: true,
              name: true,
              abbreviation: true,
              conversionToBaseUnit: true,
              isActive: true,
              isSellable: true,
            },
          },
        },

        orderBy: {
          createdAt: "asc",
        },
      },

      events: {
        include: {
          actor: {
            select: {
              id: true,
              username: true,
              role: true,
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

export const findSalesOrderForUpdate = async (
  orderId,
  db = prisma
) => {
  return db.salesOrder.findUnique({
    where: {
      id: orderId,
    },

    select: {
      id: true,
      orderNumber: true,
      status: true,
      sellerId: true,
      cashierId: true,
      submittedAt: true,
      claimedAt: true,
      returnedAt: true,
      cancelledAt: true,
      convertedAt: true,
    },
  });
};

export const findSalesOrderByNumber = async (
  orderNumber,
  db = prisma
) => {
  return db.salesOrder.findUnique({
    where: {
      orderNumber,
    },
  });
};

// --------------------------------------------------
// SALES ORDER LIST
// --------------------------------------------------

export const findAllSalesOrders = async (options = {}) => {
  const {
    skip = 0,
    take = 20,
    where = {},
    orderBy = {
      createdAt: "desc",
    },
  } = options;

  return prisma.salesOrder.findMany({
    where,
    skip,
    take,
    orderBy,

    include: {
  _count: {
    select: {
      items: true,
      events: true,
    },
  },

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

  sale: {
    select: {
      id: true,
      saleNumber: true,
      soldAt: true,
      totalAmount: true,
    },
  },
},
  });
};

export const countSalesOrders = async (where = {}) => {
  return prisma.salesOrder.count({
    where,
  });
};

// --------------------------------------------------
// CREATE SALES ORDER
// --------------------------------------------------


export const createSalesOrder = async (orderData, db) => {
  const {
    orderNumber,
    sellerId,
    sellerNotes,
    items,
  } = orderData;

  return db.salesOrder.create({
    data: {
      orderNumber,

      seller: {
        connect: {
          id: sellerId,
        },
      },

      sellerNotes,

      items: {
        create: items.map((item) => ({
          product: {
            connect: {
              id: item.productId,
            },
          },

          productUnit: {
            connect: {
              id_productId: {
                id: item.productUnitId,
                productId: item.productId,
              },
            },
          },

          quantity: item.quantity,

          productNameSnapshot: item.productNameSnapshot,
          skuSnapshot: item.skuSnapshot,
          unitNameSnapshot: item.unitNameSnapshot,
          unitAbbreviationSnapshot:
            item.unitAbbreviationSnapshot,
          unitConversionSnapshot:
            item.unitConversionSnapshot,
        })),
      },
    },
  });
};

// --------------------------------------------------
// UPDATE SALES ORDER FIELDS
// --------------------------------------------------

export const updateSalesOrder = async (
  orderId,
  updateData,
  db
) => {
  const {
    sellerNotes,
    cashierNotes,
    status,
    cashierId,
    submittedAt,
    claimedAt,
    returnedAt,
    cancelledAt,
    convertedAt,
  } = updateData;

  return db.salesOrder.update({
    where: {
      id: orderId,
    },

    data: {
      ...(sellerNotes !== undefined && {
        sellerNotes,
      }),

      ...(cashierNotes !== undefined && {
        cashierNotes,
      }),

      ...(status !== undefined && {
        status,
      }),

      ...(cashierId !== undefined && {
        cashierId,
      }),

      ...(submittedAt !== undefined && {
        submittedAt,
      }),

      ...(claimedAt !== undefined && {
        claimedAt,
      }),

      ...(returnedAt !== undefined && {
        returnedAt,
      }),

      ...(cancelledAt !== undefined && {
        cancelledAt,
      }),

      ...(convertedAt !== undefined && {
        convertedAt,
      }),
    },
  });
};

// --------------------------------------------------
// SALES ORDER ITEM QUERIES
// --------------------------------------------------

export const findSalesOrderItemById = async (
  itemId,
  db = prisma
) => {
  return db.salesOrderItem.findUnique({
    where: {
      id: itemId,
    },

    include: {
      product: true,
      productUnit: true,
    },
  });
};

export const findSalesOrderItemByOrderAndProduct = async (
  orderId,
  productId,
  db = prisma
) => {
  return db.salesOrderItem.findUnique({
    where: {
      orderId_productId: {
        orderId,
        productId,
      },
    },
  });
};

export const findSalesOrderItemForOrder = async (
  orderId,
  itemId,
  db = prisma
) => {
  return db.salesOrderItem.findFirst({
    where: {
      id: itemId,
      orderId,
    },
  });
};

// --------------------------------------------------
// CREATE SALES ORDER ITEM
// --------------------------------------------------


export const createSalesOrderItem = async (
  orderId,
  itemData,
  db
) => {
  return db.salesOrderItem.create({
    data: {
      order: {
        connect: {
          id: orderId,
        },
      },

      product: {
        connect: {
          id: itemData.productId,
        },
      },

      productUnit: {
        connect: {
          id_productId: {
            id: itemData.productUnitId,
            productId: itemData.productId,
          },
        },
      },

      quantity: itemData.quantity,

      productNameSnapshot: itemData.productNameSnapshot,
      skuSnapshot: itemData.skuSnapshot,
      unitNameSnapshot: itemData.unitNameSnapshot,
      unitAbbreviationSnapshot:
        itemData.unitAbbreviationSnapshot,
      unitConversionSnapshot:
        itemData.unitConversionSnapshot,
    },
  });
};

// --------------------------------------------------
// UPDATE SALES ORDER ITEM
// --------------------------------------------------

export const updateSalesOrderItem = async (
  itemId,
  quantity,
  db
) => {
  return db.salesOrderItem.update({
    where: {
      id: itemId,
    },

    data: {
      quantity,
    },
  });
};

// --------------------------------------------------
// DELETE SALES ORDER ITEM
// --------------------------------------------------

export const deleteSalesOrderItem = async (
  itemId,
  db
) => {
  return db.salesOrderItem.delete({
    where: {
      id: itemId,
    },
  });
};

// --------------------------------------------------
// SALES ORDER EVENTS
// --------------------------------------------------

export const createSalesOrderEvent = async (
  eventData,
  db
) => {
  return db.salesOrderEvent.create({
    data: {
      orderId: eventData.orderId,
      actorId: eventData.actorId,
      eventType: eventData.eventType,
      fromStatus: eventData.fromStatus,
      toStatus: eventData.toStatus,
      notes: eventData.notes,
    },
  });
};

export const findSalesOrderEvents = async (
  orderId,
  db = prisma
) => {
  return db.salesOrderEvent.findMany({
    where: {
      orderId,
    },

    include: {
      actor: {
        select: {
          id: true,
          username: true,
          role: true,
        },
      },
    },

    orderBy: {
      createdAt: "asc",
    },
  });
};

// --------------------------------------------------
// PRODUCT QUERIES
// --------------------------------------------------

export const findProductForSalesOrder = async (
  productId,
  db = prisma
) => {
  return db.product.findUnique({
    where: {
      id: productId,
    },

    select: {
      id: true,
      name: true,
      sku: true,
      isActive: true,
    },
  });
};

export const findProductUnitForSalesOrder = async (
  productUnitId,
  db = prisma
) => {
  return db.productUnit.findUnique({
    where: {
      id: productUnitId,
    },

    select: {
      id: true,
      productId: true,
      name: true,
      abbreviation: true,
      conversionToBaseUnit: true,
      isBaseUnit: true,
      isSellable: true,
      isPurchasable: true,
      isActive: true,
    },
  });
};

// --------------------------------------------------
// SALES ORDER STATUS TRANSITIONS
// --------------------------------------------------

export const submitSalesOrder = async (
  orderId,
  submittedAt,
  db
) => {
  return db.salesOrder.update({
    where: {
      id: orderId,
    },

    data: {
      status: "SUBMITTED",
      submittedAt,
    },
  });
};

export const claimSalesOrder = async (
  orderId,
  cashierId,
  claimedAt,
  db
) => {
  return db.salesOrder.update({
    where: {
      id: orderId,
    },

    data: {
      status: "IN_REVIEW",
      cashierId,
      claimedAt,
    },
  });
};

export const returnSalesOrderToSeller = async (
  orderId,
  returnedAt,
  db
) => {
  return db.salesOrder.update({
    where: {
      id: orderId,
    },

    data: {
      status: "RETURNED_TO_SELLER",
      cashierId: null,
      returnedAt,
    },
  });
};

export const cancelSalesOrder = async (
  orderId,
  cancelledAt,
  db
) => {
  return db.salesOrder.update({
    where: {
      id: orderId,
    },

    data: {
      status: "CANCELLED",
      cancelledAt,
    },
  });
};

export const convertSalesOrderToSale = async (
  orderId,
  convertedAt,
  db
) => {
  return db.salesOrder.update({
    where: {
      id: orderId,
    },

    data: {
      status: "CONVERTED_TO_SALE",
      convertedAt,
    },
  });
};

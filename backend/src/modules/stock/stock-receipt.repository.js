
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

export const lockStockReceipt = async (receiptId, db) => {
  await db.$queryRaw`
    SELECT id
    FROM "StockReceipt"
    WHERE id = ${receiptId}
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
// SUPPLIER QUERIES
// --------------------------------------------------

export const findSupplierById = async (supplierId, db = prisma) => {
  return db.supplier.findUnique({
    where: {
      id: supplierId,
    },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  });
};

// --------------------------------------------------
// STOCK RECEIPT QUERIES
// --------------------------------------------------

export const findStockReceiptById = async (
  receiptId,
  db = prisma
) => {
  return db.stockReceipt.findUnique({
    where: {
      id: receiptId,
    },
    include: {
      supplier: true,

      payments: {
        include: {
          recordedBy: {
            select: {
              id: true,
              username: true,
            },
          },
        },
        orderBy: {
          paidAt: "desc",
        },
      },

      items: {
        include: {
          purchaseUnit: true,
          unitPrices: {
            include: {
              productUnit: true,
            },
          },
          productBatch: true,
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

export const findStockReceiptForUpdate = async (
  receiptId,
  db = prisma
) => {
  return db.stockReceipt.findUnique({
    where: {
      id: receiptId,
    },
    select: {
      id: true,
      status: true,
      receivedAt: true,

      supplierId: true,
      supplierName: true,
       receiptNumber: true,
      productPurchaseTotal: true,
      vatAmount: true,
      transportationCost: true,
      otherCharges: true,
      discountAmount: true,
      invoiceTotal: true,
    },
  });
};

export const findStockReceiptItemExpiryDates = async (
  receiptId,
  db = prisma
) => {
  return db.stockReceiptItem.findMany({
    where: {
      receiptId,
    },
    select: {
      expiryDate: true,
    },
  });
};

export const findStockReceiptItemsForPosting = async (
  receiptId,
  db = prisma
) => {
  return db.stockReceiptItem.findMany({
    where: {
      receiptId,
    },
    select: {
      id: true,
      productId: true,
      batchNumber: true,
      purchaseUnitId: true,
      receivedQuantity: true,
      purchaseUnitConversion: true,
      purchasePricePerPurchaseUnit: true,
      expiryDate: true,
      notes: true,
    },
  });
};

export const findStockReceiptItemUnitPrices = async (
  receiptItemIds,
  db = prisma
) => {
  return db.stockReceiptItemUnitPrice.findMany({
    where: {
      receiptItemId: {
        in: receiptItemIds,
      },
    },
    select: {
      receiptItemId: true,
      productUnitId: true,
      sellingPrice: true,
    },
  });
};

export const findStockReceiptByNumber = async (
  receiptNumber,
  db = prisma
) => {
  return db.stockReceipt.findUnique({
    where: {
      receiptNumber,
    },
  });
};

export const findAllStockReceipts = async (options = {}) => {
  const {
    skip = 0,
    take = 20,
    where = {},
    orderBy = {
      createdAt: "desc",
    },
  } = options;

  return prisma.stockReceipt.findMany({
    where,
    skip,
    take,
    orderBy,
    include: {
      supplier: true,

      payments: {
        select: {
          id: true,
          amount: true,
          method: true,
          paidAt: true,
        },
        orderBy: {
          paidAt: "desc",
        },
      },

      _count: {
        select: {
          items: true,
          payments: true,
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
// CREATE STOCK RECEIPT
// --------------------------------------------------

export const createStockReceipt = async (receiptData, db) => {
  const {
    receiptNumber,
    supplierId,
    supplierName,
    supplierInvoiceNumber,
    receivedAt,
    createdById,
    productPurchaseTotal,
    vatAmount,
    transportationCost,
    otherCharges,
    discountAmount,
    invoiceTotal,
    items,
  } = receiptData;

  return db.stockReceipt.create({
    data: {
      receiptNumber,

      supplierId,
      supplierName,

      supplierInvoiceNumber,
      receivedAt,
      createdById,

      productPurchaseTotal,
      vatAmount,
      transportationCost,
      otherCharges,
      discountAmount,
      invoiceTotal,

      items: {
        create: items.map((item) => ({
          productId: item.productId,
          batchNumber: item.batchNumber,
          purchaseUnitId: item.purchaseUnitId,
          receivedQuantity: item.receivedQuantity,
          purchaseUnitConversion: item.purchaseUnitConversion,
          purchasePricePerPurchaseUnit:
            item.purchasePricePerPurchaseUnit,
          expiryDate: item.expiryDate,
          notes: item.notes,

          unitPrices: {
            create: item.unitPrices.map((unitPrice) => ({
              sellingPrice: unitPrice.sellingPrice,

              productUnit: {
                connect: {
                  id_productId: {
                    id: unitPrice.productUnitId,
                    productId: item.productId,
                  },
                },
              },
            })),
          },
        })),
      },
    },
  });
};

// --------------------------------------------------
// UPDATE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const updateDraftStockReceipt = async (
  receiptId,
  receiptData,
  db
) => {
  const {
    supplierId,
    supplierName,
    supplierInvoiceNumber,
    receivedAt,
    productPurchaseTotal,
    vatAmount,
    transportationCost,
    otherCharges,
    discountAmount,
    invoiceTotal,
    items,
  } = receiptData;

  if (items !== undefined) {
    await db.stockReceiptItemUnitPrice.deleteMany({
      where: {
        receiptItem: {
          is: {
            receiptId,
          },
        },
      },
    });

    await db.stockReceiptItem.deleteMany({
      where: {
        receiptId,
      },
    });
  }

  return db.stockReceipt.update({
    where: {
      id: receiptId,
    },

    data: {
      ...(supplierId !== undefined && {
        supplierId,
      }),

      ...(supplierName !== undefined && {
        supplierName,
      }),

      ...(supplierInvoiceNumber !== undefined && {
        supplierInvoiceNumber,
      }),

      ...(receivedAt !== undefined && {
        receivedAt,
      }),

      productPurchaseTotal,
      vatAmount,
      transportationCost,
      otherCharges,
      discountAmount,
      invoiceTotal,

      ...(items !== undefined && {
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            batchNumber: item.batchNumber,
            purchaseUnitId: item.purchaseUnitId,
            receivedQuantity: item.receivedQuantity,
            purchaseUnitConversion: item.purchaseUnitConversion,
            purchasePricePerPurchaseUnit:
              item.purchasePricePerPurchaseUnit,
            expiryDate: item.expiryDate,
            notes: item.notes,

            unitPrices: {
              create: item.unitPrices.map((unitPrice) => ({
                sellingPrice: unitPrice.sellingPrice,

                productUnit: {
                  connect: {
                    id_productId: {
                      id: unitPrice.productUnitId,
                      productId: item.productId,
                    },
                  },
                },
              })),
            },
          })),
        },
      }),
    },
  });
};

// --------------------------------------------------
// STOCK RECEIPT ITEM QUERIES
// --------------------------------------------------

export const findStockReceiptItemById = async (
  itemId,
  db = prisma
) => {
  return db.stockReceiptItem.findUnique({
    where: {
      id: itemId,
    },
    include: {
      purchaseUnit: true,
      unitPrices: {
        include: {
          productUnit: true,
        },
      },
      productBatch: true,
    },
  });
};

// --------------------------------------------------
// PRODUCT QUERIES
// --------------------------------------------------

export const findProductStatusById = async (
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
      isActive: true,
    },
  });
};

export const findProductUnitById = async (
  unitId,
  db = prisma
) => {
  return db.productUnit.findUnique({
    where: {
      id: unitId,
    },
  });
};

export const findProductUnits = async (
  productId,
  db = prisma
) => {
  return db.productUnit.findMany({
    where: {
      productId,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
};

export const findBaseProductUnit = async (
  productId,
  db = prisma
) => {
  return db.productUnit.findFirst({
    where: {
      productId,
      isBaseUnit: true,
    },
  });
};

 // --------------------------------------------------
 // SUPPLIER PAYMENTS
 // --------------------------------------------------

export const createSupplierPayment = async (
  paymentData,
  db
) => {
  return db.supplierPayment.create({
    data: {
      receiptId: paymentData.receiptId,
      amount: paymentData.amount,
      method: paymentData.method,
      referenceNumber: paymentData.referenceNumber,
      notes: paymentData.notes,
      paidAt: paymentData.paidAt,
      recordedById: paymentData.recordedById,
    },
    include: {
      recordedBy: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });
};

export const findSupplierPaymentsByReceiptId = async (
  receiptId,
  db = prisma
) => {
  return db.supplierPayment.findMany({
    where: {
      receiptId,
    },
    include: {
      recordedBy: {
        select: {
          id: true,
          username: true,
        },
      },
    },
    orderBy: [
      {
        paidAt: "desc",
      },
      {
        createdAt: "desc",
      },
    ],
  });
};

export const getSupplierPaymentTotals = async (
  receiptId,
  db = prisma
) => {
  const result = await db.supplierPayment.aggregate({
    where: {
      receiptId,
    },
    _sum: {
      amount: true,
    },
    _count: {
      _all: true,
    },
  });

  return {
    paidAmount: result._sum.amount ?? 0,
    paymentCount: result._count._all,
  };
};

// --------------------------------------------------
// POST RECEIPT
// --------------------------------------------------

export const markStockReceiptAsPosted = async (
  receiptId,
  postedById,
  postedAt,
  db
) => {
  return db.stockReceipt.update({
    where: {
      id: receiptId,
    },

    data: {
      status: "POSTED",
      postedById,
      postedAt,
    },
  });
};

// --------------------------------------------------
// PRODUCT BATCH CREATION
// --------------------------------------------------

export const createProductBatch = async (batchData, db) => {
  return db.productBatch.create({
    data: {
      productId: batchData.productId,
      stockReceiptItemId: batchData.stockReceiptItemId,
      batchNumber: batchData.batchNumber,
      purchasePrice: batchData.purchasePrice,
      sellingPrice: batchData.sellingPrice,
      quantityReceived: batchData.quantityReceived,
      remainingQuantity: batchData.remainingQuantity,
      expiryDate: batchData.expiryDate,
      receivedAt: batchData.receivedAt,
      status: batchData.status,

      unitPrices: {
        create: batchData.unitPrices.map((unitPrice) => ({
          sellingPrice: unitPrice.sellingPrice,

          productUnit: {
            connect: {
              id_productId: {
                id: unitPrice.productUnitId,
                productId: batchData.productId,
              },
            },
          },
        })),
      },
    },
  });
};

// --------------------------------------------------
// STOCK MOVEMENT LEDGER
// --------------------------------------------------

export const createStockMovement = async (
  movementData,
  db
) => {
  return db.stockMovement.create({
    data: {
      productId: movementData.productId,
      productBatchId: movementData.productBatchId,
      movementType: movementData.movementType,
      quantityDelta: movementData.quantityDelta,
      quantityBefore: movementData.quantityBefore,
      quantityAfter: movementData.quantityAfter,
      unitCostSnapshot: movementData.unitCostSnapshot,
      referenceType: movementData.referenceType,
      referenceId: movementData.referenceId,
      reason: movementData.reason,
      notes: movementData.notes,
      createdById: movementData.createdById,
      occurredAt: movementData.occurredAt,
    },
  });
};

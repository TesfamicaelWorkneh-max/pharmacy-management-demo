
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// SALES
// --------------------------------------------------

export const findSalesForPeriod = async (
  { startDate, endDate },
  db = prisma
) => {
  return db.sale.findMany({
    where: {
      soldAt: {
        gte: startDate,
        lt: endDate,
      },
    },
    select: {
      id: true,
      saleNumber: true,
      soldAt: true,
      totalAmount: true,
      totalCost: true,
      grossProfit: true,
      items: {
        select: {
          id: true,
          productId: true,
          productNameSnapshot: true,
          skuSnapshot: true,
          categoryIdSnapshot: true,
          categoryNameSnapshot: true,
          productUnitId: true,
          unitNameSnapshot: true,
          unitAbbreviationSnapshot: true,
          quantity: true,
          lineTotal: true,
          costOfGoodsSold: true,
          returnItems: {
            select: {
              id: true,
              returnId: true,
              refundAmount: true,
              costAmount: true,
              approvedBaseQuantity: true,
              disposition: true,
              saleReturn: {
                select: {
                  status: true,
                  reviewedAt: true,
                },
              },
            },
          },
        },
      },
      payments: {
        where: {
          status: "CONFIRMED",
        },
        select: {
          id: true,
          status: true,
          method: true,
          amount: true,
          confirmedAt: true,
        },
      },
    },
    orderBy: [
      { soldAt: "asc" },
      { id: "asc" },
    ],
  });
};

// --------------------------------------------------
// APPROVED RETURNS
// --------------------------------------------------

export const findApprovedReturnsForPeriod = async (
  { startDate, endDate },
  db = prisma
) => {
  return db.saleReturn.findMany({
    where: {
      status: "APPROVED",
      reviewedAt: {
        gte: startDate,
        lt: endDate,
      },
    },
    select: {
      id: true,
      returnNumber: true,
      saleId: true,
      status: true,
      reviewedAt: true,
      refundAmount: true,
      refundStatus: true,
      sale: {
        select: {
          id: true,
          saleNumber: true,
          soldAt: true,
        },
      },
      items: {
        select: {
          id: true,
          saleItemId: true,
          productId: true,
          requestedBaseQuantity: true,
          approvedBaseQuantity: true,
          refundAmount: true,
          costAmount: true,
          disposition: true,
          saleItem: {
            select: {
              productNameSnapshot: true,
              skuSnapshot: true,
              categoryIdSnapshot: true,
              categoryNameSnapshot: true,
            },
          },
        },
      },
    },
    orderBy: [
      { reviewedAt: "asc" },
      { id: "asc" },
    ],
  });
};

// --------------------------------------------------
// ACTUAL REFUND PAYOUTS
// --------------------------------------------------

export const findRefundPayoutsForPeriod = async (
  { startDate, endDate },
  db = prisma
) => {
  return db.returnRefund.findMany({
    where: {
      paidAt: {
        gte: startDate,
        lt: endDate,
      },
    },
    select: {
      id: true,
      returnId: true,
      method: true,
      amount: true,
      paidAt: true,
      saleReturn: {
        select: {
          id: true,
          returnNumber: true,
          saleId: true,
          status: true,
          refundAmount: true,
          sale: {
            select: {
              saleNumber: true,
              soldAt: true,
            },
          },
        },
      },
    },
    orderBy: [
      { paidAt: "asc" },
      { id: "asc" },
    ],
  });
};

// --------------------------------------------------
// SALES COUNT
// --------------------------------------------------

export const getSalesCount = async (
  { startDate, endDate },
  db = prisma
) => {
  return db.sale.count({
    where: {
      soldAt: {
        gte: startDate,
        lt: endDate,
      },
    },
  });
};

// --------------------------------------------------
// CONFIRMED PAYMENT TOTALS
// Grouped by actual confirmation date
// --------------------------------------------------

export const getConfirmedPaymentTotals = async (
  { startDate, endDate },
  db = prisma
) => {
  return db.payment.groupBy({
    by: ["method"],
    where: {
      status: "CONFIRMED",
      confirmedAt: {
        gte: startDate,
        lt: endDate,
      },
      saleId: {
        not: null,
      },
    },
    _sum: {
      amount: true,
    },
    _count: {
      _all: true,
    },
    orderBy: {
      method: "asc",
    },
  });
};

// --------------------------------------------------
// PRODUCT PROFITABILITY
// --------------------------------------------------

export const findSaleItemsForProductReport = async (
  { startDate, endDate, productId },
  db = prisma
) => {
  return db.saleItem.findMany({
    where: {
      sale: {
        soldAt: {
          gte: startDate,
          lt: endDate,
        },
      },
      ...(productId ? { productId } : {}),
    },
    select: {
      id: true,
      saleId: true,
      productId: true,
      productNameSnapshot: true,
      skuSnapshot: true,
      categoryIdSnapshot: true,
      categoryNameSnapshot: true,
      quantity: true,
      lineTotal: true,
      costOfGoodsSold: true,
      returnItems: {
        where: {
          saleReturn: {
            status: "APPROVED",
          },
        },
        select: {
          id: true,
          approvedBaseQuantity: true,
          refundAmount: true,
          costAmount: true,
          disposition: true,
          saleReturn: {
            select: {
              reviewedAt: true,
            },
          },
        },
      },
    },
    orderBy: [
      { productNameSnapshot: "asc" },
      { id: "asc" },
    ],
  });
};

// --------------------------------------------------
// CATEGORY PROFITABILITY
// --------------------------------------------------

export const findSaleItemsForCategoryReport = async (
  { startDate, endDate, categoryId },
  db = prisma
) => {
  return db.saleItem.findMany({
    where: {
      sale: {
        soldAt: {
          gte: startDate,
          lt: endDate,
        },
      },
      ...(categoryId ? { categoryIdSnapshot: categoryId } : {}),
    },
    select: {
      id: true,
      saleId: true,
      productId: true,
      productNameSnapshot: true,
      skuSnapshot: true,
      categoryIdSnapshot: true,
      categoryNameSnapshot: true,
      quantity: true,
      lineTotal: true,
      costOfGoodsSold: true,
      returnItems: {
        where: {
          saleReturn: {
            status: "APPROVED",
          },
        },
        select: {
          id: true,
          approvedBaseQuantity: true,
          refundAmount: true,
          costAmount: true,
          disposition: true,
          saleReturn: {
            select: {
              reviewedAt: true,
            },
          },
        },
      },
    },
    orderBy: [
      { categoryNameSnapshot: "asc" },
      { productNameSnapshot: "asc" },
      { id: "asc" },
    ],
  });
};
// --------------------------------------------------
// POSTED EXPENSES FOR REPORT PERIOD
// --------------------------------------------------

export const findPostedExpensesForPeriod = async (
  { startDate, endDate },
  db = prisma
) => {
  return db.expense.findMany({
    where: {
      status: "POSTED",

      expenseDate: {
        gte: startDate,
        lte: endDate,
      },
    },

    select: {
      id: true,
      expenseNumber: true,
      title: true,
      amount: true,
      expenseDate: true,
      paymentMethod: true,
      categoryId: true,

      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },

    orderBy: [
      {
        expenseDate: "desc",
      },
      {
        createdAt: "desc",
      },
    ],
  });
};

 // --------------------------------------------------
 // CURRENT INVENTORY FOR REPORT EXPORT
 // --------------------------------------------------

export const findInventoryProductsForExport = async (db = prisma) => {
  return db.product.findMany({
    orderBy: [
      { name: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
      name: true,
      sku: true,
      isActive: true,
      reorderLevel: true,

      category: {
        select: {
          id: true,
          name: true,
          productProfile: true,
        },
      },

      units: {
        select: {
          isActive: true,
          isSellable: true,
        },
      },

      batches: {
        orderBy: [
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
          receivedAt: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// POSTED STOCK WRITE-OFFS FOR REPORT PERIOD
// --------------------------------------------------

export const findPostedWriteOffsForPeriod = async (
  { startDate, endDate },
  db = prisma,
) => {
  return db.stockWriteOff.findMany({
    where: {
      status: "POSTED",
      postedAt: {
        gte: startDate,
        lt: endDate,
      },
    },
    orderBy: [
      { postedAt: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
      writeOffNumber: true,
      reason: true,
      notes: true,
      postedAt: true,
      items: {
        select: {
          id: true,
          productId: true,
          productBatchId: true,
          writeOffQuantity: true,
          notes: true,
          product: {
            select: {
              name: true,
              sku: true,
            },
          },
          productBatch: {
            select: {
              batchNumber: true,
              purchasePrice: true,
            },
          },
        },
      },
    },
  });
};

// --------------------------------------------------
// APPROVED RETURN DISPOSITIONS FOR LOSS REPORT
// --------------------------------------------------

export const findReturnLossItemsForPeriod = async (
  { startDate, endDate },
  db = prisma,
) => {
  return db.saleReturnItem.findMany({
    where: {
      saleReturn: {
        status: "APPROVED",
        reviewedAt: {
          gte: startDate,
          lt: endDate,
        },
      },
      disposition: {
        in: ["QUARANTINE", "WRITE_OFF"],
      },
    },
    orderBy: [
      { saleReturn: { reviewedAt: "asc" } },
      { id: "asc" },
    ],
    select: {
      id: true,
      productId: true,
      approvedBaseQuantity: true,
      costAmount: true,
      disposition: true,

      saleItem: {
        select: {
          productNameSnapshot: true,
          skuSnapshot: true,
          categoryNameSnapshot: true,
        },
      },

      saleReturn: {
        select: {
          id: true,
          returnNumber: true,
          reviewedAt: true,
          sale: {
            select: {
              saleNumber: true,
            },
          },
        },
      },
    },
  });
};

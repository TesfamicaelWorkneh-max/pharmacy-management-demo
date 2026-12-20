
import { prisma } from "../../config/database.js";
import AppError from "../../utils/appError.js";

import * as reportsRepository from "./reports.repository.js";

import {
  calculateSalesSummary,
  calculateRefundPayoutTotals,
  groupSalesByPeriod,
  sumMoney,
  sumCosts,
  addMoney,
  addCosts,
  subtractMoney,
  subtractCosts,
  moneyToCost,
} from "./reports.calculations.js";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

const validateDateRange = ({ startDate, endDate }) => {
  if (
    !(startDate instanceof Date) ||
    Number.isNaN(startDate.getTime())
  ) {
    throw new AppError("A valid start date is required.", 400);
  }

  if (
    !(endDate instanceof Date) ||
    Number.isNaN(endDate.getTime())
  ) {
    throw new AppError("A valid end date is required.", 400);
  }

  if (startDate >= endDate) {
    throw new AppError(
      "Start date must be earlier than end date.",
      400
    );
  }

  return { startDate, endDate };
};

const normalizePagination = ({ page, limit }) => {
  const normalizedPage = Number(page ?? DEFAULT_PAGE);
  const normalizedLimit = Number(limit ?? DEFAULT_LIMIT);

  if (
    !Number.isInteger(normalizedPage) ||
    normalizedPage < 1
  ) {
    throw new AppError("Page must be a positive integer.", 400);
  }

  if (
    !Number.isInteger(normalizedLimit) ||
    normalizedLimit < 1 ||
    normalizedLimit > MAX_LIMIT
  ) {
    throw new AppError(
      `Limit must be between 1 and ${MAX_LIMIT}.`,
      400
    );
  }

  return {
    page: normalizedPage,
    limit: normalizedLimit,
    skip: (normalizedPage - 1) * normalizedLimit,
  };
};

const buildPagination = (total, page, limit) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

const paginateArray = (items, pagination) => {
  const { skip, limit } = pagination;

  return items.slice(skip, skip + limit);
};

const getPeriod = (period) => {
  const allowedPeriods = ["day", "week", "month", "year"];

  if (!allowedPeriods.includes(period)) {
    throw new AppError(
      "Period must be day, week, month, or year.",
      400
    );
  }

  return period;
};

// --------------------------------------------------
// EXACT COST COMPARISON
// --------------------------------------------------

// Costs use six decimal places.
// BigInt avoids floating-point sorting errors.

const toScaledCost = (value) => {
  const stringValue = String(value);

  const match = stringValue.match(
    /^(-?)(\d+)(?:\.(\d{1,6}))?$/
  );

  if (!match) {
    throw new Error(
      `Invalid six-decimal cost value: ${stringValue}`
    );
  }

  const [, sign, whole, fraction = ""] = match;

  const scaledValue =
    BigInt(whole) * 1_000_000n +
    BigInt(fraction.padEnd(6, "0"));

  return sign === "-"
    ? -scaledValue
    : scaledValue;
};

const compareCosts = (a, b) => {
  const left = toScaledCost(a);
  const right = toScaledCost(b);

  if (left < right) return -1;
  if (left > right) return 1;

  return 0;
};

// --------------------------------------------------
// DATABASE SNAPSHOT
// --------------------------------------------------

// All queries in one report use a consistent
// PostgreSQL RepeatableRead database snapshot.

const withReportSnapshot = async (callback) => {
  return prisma.$transaction(
    async (tx) => callback(tx),
    {
      isolationLevel: "RepeatableRead",
    }
  );
};

// --------------------------------------------------
// RETURN ACTIVITY SUMMARY
// --------------------------------------------------

const calculateReturnActivity = (returns) => {
  const allItems = returns.flatMap(
    (saleReturn) => saleReturn.items ?? []
  );

  const restockedItems = allItems.filter(
    (item) => item.disposition === "RESTOCK"
  );

  const quarantinedItems = allItems.filter(
    (item) => item.disposition === "QUARANTINE"
  );

  const writtenOffItems = allItems.filter(
    (item) => item.disposition === "WRITE_OFF"
  );

  const pendingRefunds = returns.filter(
    (saleReturn) => saleReturn.refundStatus === "PENDING"
  );

  const paidRefunds = returns.filter(
    (saleReturn) => saleReturn.refundStatus === "PAID"
  );

  return {
    returnCount: returns.length,

    returnedItemCount: allItems.length,

    approvedRefundAmount: sumMoney(
      allItems.map((item) => item.refundAmount ?? "0")
    ),

    restockedItemCount: restockedItems.length,

    restockedCostRecovery: sumCosts(
      restockedItems.map((item) => item.costAmount ?? "0")
    ),

    quarantinedItemCount: quarantinedItems.length,

    quarantinedCost: sumCosts(
      quarantinedItems.map((item) => item.costAmount ?? "0")
    ),

    writtenOffItemCount: writtenOffItems.length,

    writtenOffCost: sumCosts(
      writtenOffItems.map((item) => item.costAmount ?? "0")
    ),

    pendingRefundAmount: sumMoney(
      pendingRefunds.map(
        (saleReturn) => saleReturn.refundAmount ?? "0"
      )
    ),

    paidRefundAmount: sumMoney(
      paidRefunds.map(
        (saleReturn) => saleReturn.refundAmount ?? "0"
      )
    ),
  };
};

// --------------------------------------------------
// PAYMENT GROUP NORMALIZATION
// --------------------------------------------------

// Repository groupBy results are grouped by payment method.
// These totals represent confirmed payment activity during
// the selected confirmation-date period.

const normalizeConfirmedPaymentGroups = (groups) => {
  return Object.fromEntries(
    groups.map((group) => [
      group.method,
      {
        count: group._count._all,
        amount: group._sum.amount?.toString() ?? "0.00",
      },
    ])
  );
};

// --------------------------------------------------
// OVERVIEW
// --------------------------------------------------

export const getOverview = async (filters) => {
  const dateRange = validateDateRange(filters);

  return withReportSnapshot(async (tx) => {
    const [
      sales,
      approvedReturns,
      refundPayouts,
      confirmedPaymentGroups,
    ] = await Promise.all([
      reportsRepository.findSalesForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findApprovedReturnsForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findRefundPayoutsForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.getConfirmedPaymentTotals(
        dateRange,
        tx
      ),
    ]);

    const salesFinancials = calculateSalesSummary(sales);

    const paymentTotals =
      normalizeConfirmedPaymentGroups(
        confirmedPaymentGroups
      );

    const returnActivity = calculateReturnActivity(
      approvedReturns
    );

    const refundTotals = calculateRefundPayoutTotals(
      refundPayouts
    );

    return {
      period: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        timeZone: BUSINESS_TIME_ZONE,
      },

      sales: {
        saleCount: salesFinancials.saleCount,
        grossSales: salesFinancials.grossSales,
        netRevenue: salesFinancials.netRevenue,
        originalCost: salesFinancials.originalCost,
        adjustedCost: salesFinancials.adjustedCost,
        adjustedGrossProfit:
          salesFinancials.adjustedGrossProfit,
        approvedReturns:
          salesFinancials.approvedReturns,
        restockedCostRecovery:
          salesFinancials.restockedCostRecovery,
      },

      returnActivity,

      payments: {
        byMethod: paymentTotals,
      },

      refundPayouts: {
        byMethod: refundTotals,

        totalAmount: sumMoney(
          refundPayouts.map((refund) => refund.amount)
        ),

        payoutCount: refundPayouts.length,
      },
    };
  });
};

// --------------------------------------------------
// PROFIT TREND
// --------------------------------------------------

export const getProfitTrend = async (filters) => {
  const dateRange = validateDateRange(filters);

  const period = getPeriod(filters.period ?? "day");

  return withReportSnapshot(async (tx) => {
    const sales = await reportsRepository.findSalesForPeriod(
      dateRange,
      tx
    );

    return {
      period,
      timeZone: BUSINESS_TIME_ZONE,
      results: groupSalesByPeriod(sales, period),
    };
  });
};

// --------------------------------------------------
// PRODUCT PROFITABILITY
// --------------------------------------------------

const buildProductProfitability = (saleItems) => {
  const groups = new Map();

  for (const item of saleItems) {
    // Preserve different historical product names and SKUs.
    const key = [
      item.productId,
      item.productNameSnapshot,
      item.skuSnapshot,
    ].join("::");

    if (!groups.has(key)) {
      groups.set(key, {
        productId: item.productId,
        productName: item.productNameSnapshot,
        sku: item.skuSnapshot,

        categoryId: item.categoryIdSnapshot,
        categoryName: item.categoryNameSnapshot,

        grossSales: "0.00",
        originalCost: "0.000000",
        approvedReturns: "0.00",
        restockedCostRecovery: "0.000000",
        quarantinedCost: "0.000000",
        writtenOffCost: "0.000000",

        saleItemCount: 0,
      });
    }

    const group = groups.get(key);

    const approvedReturns = item.returnItems ?? [];

    const approvedReturnAmount = sumMoney(
      approvedReturns.map(
        (returnItem) => returnItem.refundAmount ?? "0"
      )
    );

    const restockedCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "RESTOCK"
        )
        .map((returnItem) => returnItem.costAmount ?? "0")
    );

    const quarantinedCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "QUARANTINE"
        )
        .map((returnItem) => returnItem.costAmount ?? "0")
    );

    const writtenOffCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "WRITE_OFF"
        )
        .map((returnItem) => returnItem.costAmount ?? "0")
    );

    group.grossSales = addMoney(
      group.grossSales,
      item.lineTotal
    );

    group.originalCost = addCosts(
      group.originalCost,
      item.costOfGoodsSold
    );

    group.approvedReturns = addMoney(
      group.approvedReturns,
      approvedReturnAmount
    );

    group.restockedCostRecovery = addCosts(
      group.restockedCostRecovery,
      restockedCost
    );

    group.quarantinedCost = addCosts(
      group.quarantinedCost,
      quarantinedCost
    );

    group.writtenOffCost = addCosts(
      group.writtenOffCost,
      writtenOffCost
    );

    group.saleItemCount += 1;
  }

  return [...groups.values()].map((group) => {
    const netRevenue = subtractMoney(
      group.grossSales,
      group.approvedReturns
    );

    const adjustedCost = subtractCosts(
      group.originalCost,
      group.restockedCostRecovery
    );

    const adjustedGrossProfit = subtractCosts(
      moneyToCost(netRevenue),
      adjustedCost
    );

    return {
      ...group,
      netRevenue,
      adjustedCost,
      adjustedGrossProfit,
    };
  });
};

export const getProductProfitability = async (filters) => {
  const dateRange = validateDateRange(filters);

  const pagination = normalizePagination(filters);

  return withReportSnapshot(async (tx) => {
    const saleItems =
      await reportsRepository.findSaleItemsForProductReport(
        {
          ...dateRange,
          productId: filters.productId,
        },
        tx
      );

    const results = buildProductProfitability(saleItems);

    results.sort((a, b) => {
      const profitComparison = compareCosts(
        b.adjustedGrossProfit,
        a.adjustedGrossProfit
      );

      return profitComparison === 0
        ? a.productName.localeCompare(b.productName)
        : profitComparison;
    });

    return {
      results: paginateArray(results, pagination),

      pagination: buildPagination(
        results.length,
        pagination.page,
        pagination.limit
      ),
    };
  });
};

// --------------------------------------------------
// CATEGORY PROFITABILITY
// --------------------------------------------------

const buildCategoryProfitability = (saleItems) => {
  const groups = new Map();

  for (const item of saleItems) {
    const key = [
      item.categoryIdSnapshot,
      item.categoryNameSnapshot,
    ].join("::");

    if (!groups.has(key)) {
      groups.set(key, {
        categoryId: item.categoryIdSnapshot,
        categoryName: item.categoryNameSnapshot,

        productCount: new Set(),

        grossSales: "0.00",
        originalCost: "0.000000",
        approvedReturns: "0.00",
        restockedCostRecovery: "0.000000",
        quarantinedCost: "0.000000",
        writtenOffCost: "0.000000",

        saleItemCount: 0,
      });
    }

    const group = groups.get(key);

    const approvedReturns = item.returnItems ?? [];

    const approvedReturnAmount = sumMoney(
      approvedReturns.map(
        (returnItem) => returnItem.refundAmount ?? "0"
      )
    );

    const restockedCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "RESTOCK"
        )
        .map((returnItem) => returnItem.costAmount ?? "0")
    );

    const quarantinedCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "QUARANTINE"
        )
        .map((returnItem) => returnItem.costAmount ?? "0")
    );

    const writtenOffCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "WRITE_OFF"
        )
        .map((returnItem) => returnItem.costAmount ?? "0")
    );

    group.productCount.add(item.productId);

    group.grossSales = addMoney(
      group.grossSales,
      item.lineTotal
    );

    group.originalCost = addCosts(
      group.originalCost,
      item.costOfGoodsSold
    );

    group.approvedReturns = addMoney(
      group.approvedReturns,
      approvedReturnAmount
    );

    group.restockedCostRecovery = addCosts(
      group.restockedCostRecovery,
      restockedCost
    );

    group.quarantinedCost = addCosts(
      group.quarantinedCost,
      quarantinedCost
    );

    group.writtenOffCost = addCosts(
      group.writtenOffCost,
      writtenOffCost
    );

    group.saleItemCount += 1;
  }

  return [...groups.values()].map((group) => {
    const netRevenue = subtractMoney(
      group.grossSales,
      group.approvedReturns
    );

    const adjustedCost = subtractCosts(
      group.originalCost,
      group.restockedCostRecovery
    );

    const adjustedGrossProfit = subtractCosts(
      moneyToCost(netRevenue),
      adjustedCost
    );

    return {
      ...group,
      productCount: group.productCount.size,
      netRevenue,
      adjustedCost,
      adjustedGrossProfit,
    };
  });
};

export const getCategoryProfitability = async (filters) => {
  const dateRange = validateDateRange(filters);

  const pagination = normalizePagination(filters);

  return withReportSnapshot(async (tx) => {
    const saleItems =
      await reportsRepository.findSaleItemsForCategoryReport(
        {
          ...dateRange,
          categoryId: filters.categoryId,
        },
        tx
      );

    const results = buildCategoryProfitability(saleItems);

    results.sort((a, b) => {
      const profitComparison = compareCosts(
        b.adjustedGrossProfit,
        a.adjustedGrossProfit
      );

      return profitComparison === 0
        ? a.categoryName.localeCompare(b.categoryName)
        : profitComparison;
    });

    return {
      results: paginateArray(results, pagination),

      pagination: buildPagination(
        results.length,
        pagination.page,
        pagination.limit
      ),
    };
  });
};

// --------------------------------------------------
// SALES REPORT
// --------------------------------------------------

export const getSalesReport = async (filters) => {
  const dateRange = validateDateRange(filters);

  const pagination = normalizePagination(filters);

  return withReportSnapshot(async (tx) => {
    const sales = await reportsRepository.findSalesForPeriod(
      dateRange,
      tx
    );

    const sortedSales = [...sales].sort((a, b) => {
      return new Date(b.soldAt) - new Date(a.soldAt);
    });

    const results = sortedSales.map((sale) => {
      const financials = calculateSalesSummary([sale]);

      return {
        id: sale.id,
        saleNumber: sale.saleNumber,
        soldAt: sale.soldAt,

        totalAmount: sale.totalAmount,
        totalCost: sale.totalCost,

        grossProfit: sale.grossProfit,

        approvedReturns: financials.approvedReturns,
        netRevenue: financials.netRevenue,

        adjustedCost: financials.adjustedCost,
        adjustedGrossProfit:
          financials.adjustedGrossProfit,

        itemCount: sale.items.length,
      };
    });

    return {
      results: paginateArray(results, pagination),

      pagination: buildPagination(
        results.length,
        pagination.page,
        pagination.limit
      ),
    };
  });
};

// --------------------------------------------------
// RETURNS REPORT
// --------------------------------------------------

export const getReturnsReport = async (filters) => {
  const dateRange = validateDateRange(filters);

  const pagination = normalizePagination(filters);

  return withReportSnapshot(async (tx) => {
    const [
      returns,
      refundPayouts,
    ] = await Promise.all([
      reportsRepository.findApprovedReturnsForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findRefundPayoutsForPeriod(
        dateRange,
        tx
      ),
    ]);

    const sortedReturns = [...returns].sort((a, b) => {
      return new Date(b.reviewedAt) - new Date(a.reviewedAt);
    });

    const results = paginateArray(
      sortedReturns,
      pagination
    );

    return {
      summary: calculateReturnActivity(returns),

      results,

      pagination: buildPagination(
        sortedReturns.length,
        pagination.page,
        pagination.limit
      ),

      refundPayouts: {
        totalAmount: sumMoney(
          refundPayouts.map((refund) => refund.amount)
        ),

        count: refundPayouts.length,

        byMethod: calculateRefundPayoutTotals(
          refundPayouts
        ),
      },
    };
  });
};

// --------------------------------------------------
// PERIOD COMPARISON
// --------------------------------------------------

export const getComparison = async (filters) => {
  const dateRange = validateDateRange(filters);

  const duration =
    dateRange.endDate.getTime() -
    dateRange.startDate.getTime();

  const previousRange = {
    startDate: new Date(
      dateRange.startDate.getTime() - duration
    ),

    endDate: new Date(
      dateRange.startDate.getTime()
    ),
  };

  return withReportSnapshot(async (tx) => {
    const [
      currentSales,
      previousSales,
    ] = await Promise.all([
      reportsRepository.findSalesForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findSalesForPeriod(
        previousRange,
        tx
      ),
    ]);

    const current = calculateSalesSummary(currentSales);

    const previous = calculateSalesSummary(previousSales);

    const calculateChange = (currentValue, previousValue) => {
      const currentAmount = Number(currentValue);
      const previousAmount = Number(previousValue);

      if (previousAmount === 0) {
        return null;
      }

      return Number(
        (
          ((currentAmount - previousAmount) /
            Math.abs(previousAmount)) *
          100
        ).toFixed(2)
      );
    };

    return {
      current: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        ...current,
      },

      previous: {
        startDate: previousRange.startDate,
        endDate: previousRange.endDate,
        ...previous,
      },

      changes: {
        grossSalesPercentage: calculateChange(
          current.grossSales,
          previous.grossSales
        ),

        netRevenuePercentage: calculateChange(
          current.netRevenue,
          previous.netRevenue
        ),

        adjustedGrossProfitPercentage: calculateChange(
          current.adjustedGrossProfit,
          previous.adjustedGrossProfit
        ),

        saleCountPercentage: calculateChange(
          String(current.saleCount),
          String(previous.saleCount)
        ),
      },
    };
  });
};

// --------------------------------------------------
// COMPLETE REPORT EXPORT
// --------------------------------------------------


export const getReportExport = async (filters) => {
  const dateRange = validateDateRange(filters);
  const period = getPeriod(filters.period ?? "day");

  return withReportSnapshot(async (tx) => {
    // ----------------------------------------------
    // FETCH ALL REQUIRED DATA
    // ----------------------------------------------

    const [
      sales,
      approvedReturns,
      refundPayouts,
      confirmedPaymentGroups,
      productSaleItems,
      categorySaleItems,
    ] = await Promise.all([
      reportsRepository.findSalesForPeriod(dateRange, tx),

      reportsRepository.findApprovedReturnsForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findRefundPayoutsForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.getConfirmedPaymentTotals(
        dateRange,
        tx
      ),

      reportsRepository.findSaleItemsForProductReport(
        dateRange,
        tx
      ),

      reportsRepository.findSaleItemsForCategoryReport(
        dateRange,
        tx
      ),
    ]);

    // ----------------------------------------------
    // OVERVIEW
    // ----------------------------------------------

    const salesFinancials = calculateSalesSummary(sales);

    const overview = {
      period: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        timeZone: BUSINESS_TIME_ZONE,
      },

      sales: {
        saleCount: salesFinancials.saleCount,
        grossSales: salesFinancials.grossSales,
        netRevenue: salesFinancials.netRevenue,
        originalCost: salesFinancials.originalCost,
        adjustedCost: salesFinancials.adjustedCost,
        adjustedGrossProfit:
          salesFinancials.adjustedGrossProfit,
        approvedReturns:
          salesFinancials.approvedReturns,
        restockedCostRecovery:
          salesFinancials.restockedCostRecovery,
      },

      returnActivity: calculateReturnActivity(
        approvedReturns
      ),

      payments: {
        byMethod: normalizeConfirmedPaymentGroups(
          confirmedPaymentGroups
        ),
      },

      refundPayouts: {
        byMethod: calculateRefundPayoutTotals(
          refundPayouts
        ),

        totalAmount: sumMoney(
          refundPayouts.map((refund) => refund.amount)
        ),

        payoutCount: refundPayouts.length,
      },
    };

    // ----------------------------------------------
    // PROFIT TREND
    // ----------------------------------------------

    const profitTrend = {
      period,
      timeZone: BUSINESS_TIME_ZONE,
      results: groupSalesByPeriod(sales, period),
    };

    // ----------------------------------------------
    // PROFITABILITY SORT HELPER
    // ----------------------------------------------

    const compareProfitability = (a, b) => {
      const profitA = moneyToCost(a.adjustedGrossProfit);
      const profitB = moneyToCost(b.adjustedGrossProfit);

      if (profitA === profitB) {
        return 0;
      }

      return profitA > profitB ? -1 : 1;
    };

    // ----------------------------------------------
    // PRODUCT PROFITABILITY
    // ----------------------------------------------

    const productResults = buildProductProfitability(
      productSaleItems
    );

    productResults.sort((a, b) => {
      return (
        compareProfitability(a, b) ||
        a.productName.localeCompare(b.productName)
      );
    });

    // ----------------------------------------------
    // CATEGORY PROFITABILITY
    // ----------------------------------------------

    const categoryResults = buildCategoryProfitability(
      categorySaleItems
    );

    categoryResults.sort((a, b) => {
      return (
        compareProfitability(a, b) ||
        a.categoryName.localeCompare(b.categoryName)
      );
    });

    // ----------------------------------------------
    // SALES REPORT
    // ----------------------------------------------

    const sortedSales = [...sales].sort(
      (a, b) => new Date(b.soldAt) - new Date(a.soldAt)
    );

    const salesResults = sortedSales.map((sale) => {
      const financials = calculateSalesSummary([sale]);

      return {
        id: sale.id,
        saleNumber: sale.saleNumber,
        soldAt: sale.soldAt,

        totalAmount: sale.totalAmount,
        totalCost: sale.totalCost,
        grossProfit: sale.grossProfit,

        approvedReturns: financials.approvedReturns,
        netRevenue: financials.netRevenue,

        adjustedCost: financials.adjustedCost,
        adjustedGrossProfit:
          financials.adjustedGrossProfit,

        itemCount: sale.items.length,
      };
    });

    // ----------------------------------------------
    // RETURNS REPORT
    // ----------------------------------------------

    const sortedReturns = [...approvedReturns].sort(
      (a, b) =>
        new Date(b.reviewedAt) - new Date(a.reviewedAt)
    );

    const returnsReport = {
      summary: calculateReturnActivity(approvedReturns),

      results: sortedReturns,

      pagination: {
        page: 1,
        limit: sortedReturns.length,
        total: sortedReturns.length,
        totalPages: sortedReturns.length > 0 ? 1 : 0,
      },

      refundPayouts: {
        totalAmount: sumMoney(
          refundPayouts.map((refund) => refund.amount)
        ),

        count: refundPayouts.length,

        byMethod: calculateRefundPayoutTotals(
          refundPayouts
        ),
      },
    };

    // ----------------------------------------------
    // PERIOD COMPARISON
    // ----------------------------------------------

    const duration =
      dateRange.endDate.getTime() -
      dateRange.startDate.getTime();

    const previousRange = {
      startDate: new Date(
        dateRange.startDate.getTime() - duration
      ),

      endDate: new Date(dateRange.startDate.getTime()),
    };

    const previousSales =
      await reportsRepository.findSalesForPeriod(
        previousRange,
        tx
      );

    const current = calculateSalesSummary(sales);
    const previous = calculateSalesSummary(previousSales);

    const calculateChange = (currentValue, previousValue) => {
      const currentAmount = Number(currentValue);
      const previousAmount = Number(previousValue);

      if (previousAmount === 0) {
        return null;
      }

      return Number(
        (
          ((currentAmount - previousAmount) /
            Math.abs(previousAmount)) *
          100
        ).toFixed(2)
      );
    };

    const comparison = {
      current: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        ...current,
      },

      previous: {
        startDate: previousRange.startDate,
        endDate: previousRange.endDate,
        ...previous,
      },

      changes: {
        grossSalesPercentage: calculateChange(
          current.grossSales,
          previous.grossSales
        ),

        netRevenuePercentage: calculateChange(
          current.netRevenue,
          previous.netRevenue
        ),

        adjustedGrossProfitPercentage: calculateChange(
          current.adjustedGrossProfit,
          previous.adjustedGrossProfit
        ),

        saleCountPercentage: calculateChange(
          String(current.saleCount),
          String(previous.saleCount)
        ),
      },
    };

    // ----------------------------------------------
    // COMPLETE EXPORT RESPONSE
    // ----------------------------------------------

    return {
      period: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        timeZone: BUSINESS_TIME_ZONE,
      },

      overview,

      profitTrend,

      comparison,

      productProfitability: {
        results: productResults,
        total: productResults.length,
      },

      categoryProfitability: {
        results: categoryResults,
        total: categoryResults.length,
      },

      salesReport: {
        results: salesResults,
        total: salesResults.length,
      },

      returnsReport,
    };
  });
};

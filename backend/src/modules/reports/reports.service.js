import { prisma } from "../../config/database.js";
import AppError from "../../utils/appError.js";

import * as reportsRepository from "./reports.repository.js";

import {
  calculateSalesSummary,
  calculateRefundPayoutTotals,
  groupSalesByPeriod,
  getBusinessDateKey,
  getBusinessWeekKey,
  getBusinessMonthKey,
  getBusinessYearKey,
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

const EXPIRY_WINDOW_MONTHS = 3;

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
// EXACT COST MULTIPLICATION
// --------------------------------------------------

// Cost is stored in six decimal places.
// Quantity is converted to an integer for exact multiplication.

const multiplyCostByQuantity = (unitCost, quantity) => {
  const scaledCost = toScaledCost(unitCost);
  const normalizedQuantity = Number(quantity);

  if (
    !Number.isFinite(normalizedQuantity) ||
    normalizedQuantity < 0
  ) {
    throw new Error("Invalid inventory quantity.");
  }

  const quantityScaled = BigInt(
    Math.round(normalizedQuantity)
  );

  const result = scaledCost * quantityScaled;

  const sign = result < 0n ? "-" : "";
  const absolute = result < 0n ? -result : result;

  const whole = absolute / 1_000_000n;
  const fraction = absolute % 1_000_000n;

  return (
    sign +
    whole.toString() +
    "." +
    fraction.toString().padStart(6, "0")
  );
};

// --------------------------------------------------
// DATABASE SNAPSHOT
// --------------------------------------------------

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
// EXPENSE SUMMARY
// --------------------------------------------------

const calculateExpenseSummary = (expenses) => {
  const totalExpenses = sumMoney(
    expenses.map((expense) => expense.amount)
  );

  const byCategory = new Map();

  for (const expense of expenses) {
    const categoryId = expense.categoryId;
    const categoryName =
      expense.category?.name ?? "Uncategorized";

    if (!byCategory.has(categoryId)) {
      byCategory.set(categoryId, {
        categoryId,
        categoryName,
        expenseCount: 0,
        totalAmount: "0.00",
      });
    }

    const group = byCategory.get(categoryId);

    group.expenseCount += 1;

    group.totalAmount = addMoney(
      group.totalAmount,
      expense.amount
    );
  }

  return {
    expenseCount: expenses.length,
    totalExpenses,

    byCategory: [...byCategory.values()].sort(
      (a, b) =>
        compareCosts(
          moneyToCost(b.totalAmount),
          moneyToCost(a.totalAmount)
        )
    ),
  };
};

// --------------------------------------------------
// NET PROFIT
// --------------------------------------------------

const calculateNetProfit = (
  adjustedGrossProfit,
  totalExpenses
) => {
  return subtractCosts(
    adjustedGrossProfit,
    moneyToCost(totalExpenses)
  );
};

// --------------------------------------------------
// PROFIT + EXPENSE SUMMARY
// --------------------------------------------------

const calculateProfitSummary = (
  salesFinancials,
  expenses
) => {
  const expenseSummary = calculateExpenseSummary(expenses);

  const netProfit = calculateNetProfit(
    salesFinancials.adjustedGrossProfit,
    expenseSummary.totalExpenses
  );

  return {
    grossProfit: salesFinancials.adjustedGrossProfit,

    operatingExpenses: expenseSummary.totalExpenses,

    netProfit,

    expenseCount: expenseSummary.expenseCount,
  };
};

// --------------------------------------------------
// EXPENSE PERIOD GROUPING
// --------------------------------------------------

const getExpensePeriodKey = (expenseDate, period) => {
  switch (period) {
    case "day":
      return getBusinessDateKey(expenseDate);

    case "week":
      return getBusinessWeekKey(expenseDate);

    case "month":
      return getBusinessMonthKey(expenseDate);

    case "year":
      return getBusinessYearKey(expenseDate);

    default:
      throw new AppError(
        "Period must be day, week, month, or year.",
        400
      );
  }
};

const groupExpensesByPeriod = (expenses, period) => {
  const groups = new Map();

  for (const expense of expenses) {
    const key = getExpensePeriodKey(
      expense.expenseDate,
      period
    );

    if (!groups.has(key)) {
      groups.set(key, {
        period: key,
        expenseCount: 0,
        operatingExpenses: "0.00",
      });
    }

    const group = groups.get(key);

    group.expenseCount += 1;

    group.operatingExpenses = addMoney(
      group.operatingExpenses,
      expense.amount
    );
  }

  return [...groups.values()];
};

// --------------------------------------------------
// NET PROFIT TREND
// --------------------------------------------------

const buildNetProfitTrend = (
  sales,
  expenses,
  period
) => {
  const salesGroups = groupSalesByPeriod(
    sales,
    period
  );

  const expenseGroups = groupExpensesByPeriod(
    expenses,
    period
  );

  const groups = new Map();

  for (const salesGroup of salesGroups) {
    groups.set(salesGroup.period, {
      ...salesGroup,
      expenseCount: 0,
      operatingExpenses: "0.00",
      netProfit: "0.000000",
    });
  }

  for (const expenseGroup of expenseGroups) {
    if (!groups.has(expenseGroup.period)) {
      groups.set(expenseGroup.period, {
        period: expenseGroup.period,

        saleCount: 0,
        grossSales: "0.00",
        originalCost: "0.000000",
        approvedReturns: "0.00",
        restockedCostRecovery: "0.000000",
        quarantinedCost: "0.000000",
        writtenOffCost: "0.000000",

        netRevenue: "0.00",
        adjustedCost: "0.000000",
        adjustedGrossProfit: "0.000000",

        expenseCount: 0,
        operatingExpenses: "0.00",
        netProfit: "0.000000",
      });
    }

    const group = groups.get(expenseGroup.period);

    group.expenseCount = expenseGroup.expenseCount;

    group.operatingExpenses =
      expenseGroup.operatingExpenses;
  }

  for (const group of groups.values()) {
    group.netProfit = calculateNetProfit(
      group.adjustedGrossProfit,
      group.operatingExpenses
    );
  }

  return [...groups.values()].sort(
    (a, b) => a.period.localeCompare(b.period)
  );
};

// --------------------------------------------------
// PAYMENT GROUP NORMALIZATION
// --------------------------------------------------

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
      expenses,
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

      reportsRepository.findPostedExpensesForPeriod(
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

    const profitSummary = calculateProfitSummary(
      salesFinancials,
      expenses
    );

    const expenseSummary = calculateExpenseSummary(
      expenses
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

      profit: {
        grossProfit: profitSummary.grossProfit,
        operatingExpenses:
          profitSummary.operatingExpenses,
        netProfit: profitSummary.netProfit,
        expenseCount: profitSummary.expenseCount,
      },

      expenses: expenseSummary,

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
    const [sales, expenses] = await Promise.all([
      reportsRepository.findSalesForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findPostedExpensesForPeriod(
        dateRange,
        tx
      ),
    ]);

    return {
      period,
      timeZone: BUSINESS_TIME_ZONE,

      results: buildNetProfitTrend(
        sales,
        expenses,
        period
      ),
    };
  });
};

// --------------------------------------------------
// PRODUCT PROFITABILITY
// --------------------------------------------------

const buildProductProfitability = (saleItems) => {
  const groups = new Map();

  for (const item of saleItems) {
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
        .map(
          (returnItem) =>
            returnItem.costAmount ?? "0"
        )
    );

    const quarantinedCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "QUARANTINE"
        )
        .map(
          (returnItem) =>
            returnItem.costAmount ?? "0"
        )
    );

    const writtenOffCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "WRITE_OFF"
        )
        .map(
          (returnItem) =>
            returnItem.costAmount ?? "0"
        )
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
        .map(
          (returnItem) =>
            returnItem.costAmount ?? "0"
        )
    );

    const quarantinedCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "QUARANTINE"
        )
        .map(
          (returnItem) =>
            returnItem.costAmount ?? "0"
        )
    );

    const writtenOffCost = sumCosts(
      approvedReturns
        .filter(
          (returnItem) =>
            returnItem.disposition === "WRITE_OFF"
        )
        .map(
          (returnItem) =>
            returnItem.costAmount ?? "0"
        )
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

const calculatePercentageChange = (
  currentValue,
  previousValue
) => {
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

const buildProfitComparison = (
  dateRange,
  previousRange,
  currentSales,
  previousSales,
  currentExpenses,
  previousExpenses
) => {
  const currentSalesFinancials =
    calculateSalesSummary(currentSales);

  const previousSalesFinancials =
    calculateSalesSummary(previousSales);

  const currentProfit = calculateProfitSummary(
    currentSalesFinancials,
    currentExpenses
  );

  const previousProfit = calculateProfitSummary(
    previousSalesFinancials,
    previousExpenses
  );

  const current = {
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,

    ...currentSalesFinancials,

    ...currentProfit,
  };

  const previous = {
    startDate: previousRange.startDate,
    endDate: previousRange.endDate,

    ...previousSalesFinancials,

    ...previousProfit,
  };

  return {
    current,
    previous,

    changes: {
      grossSalesPercentage: calculatePercentageChange(
        current.grossSales,
        previous.grossSales
      ),

      netRevenuePercentage: calculatePercentageChange(
        current.netRevenue,
        previous.netRevenue
      ),

      adjustedGrossProfitPercentage:
        calculatePercentageChange(
          current.adjustedGrossProfit,
          previous.adjustedGrossProfit
        ),

      operatingExpensesPercentage:
        calculatePercentageChange(
          current.operatingExpenses,
          previous.operatingExpenses
        ),

      netProfitPercentage: calculatePercentageChange(
        current.netProfit,
        previous.netProfit
      ),

      saleCountPercentage: calculatePercentageChange(
        String(current.saleCount),
        String(previous.saleCount)
      ),

      expenseCountPercentage: calculatePercentageChange(
        String(current.expenseCount),
        String(previous.expenseCount)
      ),
    },
  };
};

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
      currentExpenses,
      previousExpenses,
    ] = await Promise.all([
      reportsRepository.findSalesForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findSalesForPeriod(
        previousRange,
        tx
      ),

      reportsRepository.findPostedExpensesForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findPostedExpensesForPeriod(
        previousRange,
        tx
      ),
    ]);

    return buildProfitComparison(
      dateRange,
      previousRange,
      currentSales,
      previousSales,
      currentExpenses,
      previousExpenses
    );
  });
};

// --------------------------------------------------
// INVENTORY REPORT HELPERS
// --------------------------------------------------

const toNumber = (value) => {
  const result = Number(value ?? 0);

  return Number.isFinite(result)
    ? result
    : 0;
};

const getBusinessToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return new Date(
    `${values.year}-${values.month}-${values.day}T00:00:00.000Z`
  );
};

const addCalendarMonths = (date, months) => {
  const result = new Date(date);

  const originalDay = result.getUTCDate();

  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);

  const lastDayOfTargetMonth = new Date(
    Date.UTC(
      result.getUTCFullYear(),
      result.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  result.setUTCDate(
    Math.min(originalDay, lastDayOfTargetMonth)
  );

  return result;
};

const getExpiryWindowEnd = () => {
  const today = getBusinessToday();

  return addCalendarMonths(
    today,
    EXPIRY_WINDOW_MONTHS
  );
};

const isDateBefore = (date, comparisonDate) => {
  if (!date) {
    return false;
  }

  return new Date(date).getTime() <
    new Date(comparisonDate).getTime();
};

const isDateOnOrBefore = (date, comparisonDate) => {
  if (!date) {
    return false;
  }

  return new Date(date).getTime() <=
    new Date(comparisonDate).getTime();
};

const getBatchAvailability = (batch, today) => {
  const quantity = toNumber(batch.remainingQuantity);

  if (quantity <= 0) {
    return "OUT_OF_STOCK";
  }

  if (batch.status === "QUARANTINED") {
    return "QUARANTINED";
  }

  if (batch.status === "RECALLED") {
    return "RECALLED";
  }

  if (
    batch.status === "EXPIRED" ||
    isDateBefore(batch.expiryDate, today)
  ) {
    return "EXPIRED";
  }

  if (batch.status !== "ACTIVE") {
    return "OTHER_UNAVAILABLE";
  }

  return "SELLABLE";
};

const calculateBatchValue = (batch) => {
  return multiplyCostByQuantity(
    batch.purchasePrice,
    batch.remainingQuantity
  );
};

const calculateInventoryTotals = (batches) => {
  const totals = {
    totalQuantity: 0,
    sellableQuantity: 0,
    expiredQuantity: 0,
    quarantinedQuantity: 0,
    recalledQuantity: 0,
    otherUnavailableQuantity: 0,
    outOfStockBatchCount: 0,

    totalValue: "0.000000",
    sellableValue: "0.000000",
    expiredValue: "0.000000",
    quarantinedValue: "0.000000",
    recalledValue: "0.000000",
    otherUnavailableValue: "0.000000",
  };

  const today = getBusinessToday();

  for (const batch of batches) {
    const quantity = toNumber(batch.remainingQuantity);

    const availability = getBatchAvailability(
      batch,
      today
    );

    const value = calculateBatchValue(batch);

    totals.totalQuantity += quantity;

    totals.totalValue = addCosts(
      totals.totalValue,
      value
    );

    switch (availability) {
      case "SELLABLE":
        totals.sellableQuantity += quantity;

        totals.sellableValue = addCosts(
          totals.sellableValue,
          value
        );

        break;

      case "EXPIRED":
        totals.expiredQuantity += quantity;

        totals.expiredValue = addCosts(
          totals.expiredValue,
          value
        );

        break;

      case "QUARANTINED":
        totals.quarantinedQuantity += quantity;

        totals.quarantinedValue = addCosts(
          totals.quarantinedValue,
          value
        );

        break;

      case "RECALLED":
        totals.recalledQuantity += quantity;

        totals.recalledValue = addCosts(
          totals.recalledValue,
          value
        );

        break;

      case "OTHER_UNAVAILABLE":
        totals.otherUnavailableQuantity += quantity;

        totals.otherUnavailableValue = addCosts(
          totals.otherUnavailableValue,
          value
        );

        break;

      case "OUT_OF_STOCK":
        totals.outOfStockBatchCount += 1;
        break;
    }
  }

  return totals;
};

const buildInventoryProductRows = (products) => {
  const today = getBusinessToday();

  return products.map((product) => {
    const batches = product.batches ?? [];

    const totals = calculateInventoryTotals(batches);

    const sellableUnitExists = (product.units ?? []).some(
      (unit) => unit.isActive && unit.isSellable
    );

    return {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      categoryId: product.category?.id ?? null,
      categoryName: product.category?.name ?? "Uncategorized",
      productProfile:
        product.category?.productProfile ?? null,
      isActive: product.isActive,
      reorderLevel: toNumber(product.reorderLevel),
      hasActiveSellableUnit: sellableUnitExists,

      ...totals,

      isLowStock:
        product.isActive &&
        sellableUnitExists &&
        totals.sellableQuantity <
          toNumber(product.reorderLevel),

      batches: batches.map((batch) => ({
        ...batch,
        remainingQuantity: toNumber(batch.remainingQuantity),
        purchasePrice: batch.purchasePrice?.toString() ?? "0",
        availability: getBatchAvailability(batch, today),
        inventoryValue: calculateBatchValue(batch),
      })),
    };
  });
};

// --------------------------------------------------
// EXPIRY REPORT
// --------------------------------------------------

const buildExpiryReport = (products) => {
  const today = getBusinessToday();
  const expiryWindowEnd = getExpiryWindowEnd();

  const results = [];

  for (const product of products) {
    for (const batch of product.batches ?? []) {
      const quantity = toNumber(batch.remainingQuantity);

      if (quantity <= 0 || !batch.expiryDate) {
        continue;
      }

      const expiryDate = new Date(batch.expiryDate);

      const expired = isDateBefore(
        expiryDate,
        today
      );

      const expiringSoon =
        !expired &&
        isDateOnOrBefore(
          expiryDate,
          expiryWindowEnd
        );

      if (!expired && !expiringSoon) {
        continue;
      }

      results.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,

        categoryId: product.category?.id ?? null,
        categoryName:
          product.category?.name ?? "Uncategorized",

        batchId: batch.id,
        batchNumber: batch.batchNumber,
        batchStatus: batch.status,

        expiryDate: batch.expiryDate,
        remainingQuantity: quantity,
        purchasePrice: batch.purchasePrice?.toString() ?? "0",

        inventoryValue: calculateBatchValue(batch),

        expiryStatus: expired
          ? "EXPIRED"
          : "EXPIRING_SOON",

        daysUntilExpiry: Math.ceil(
          (
            expiryDate.getTime() -
            today.getTime()
          ) /
          (1000 * 60 * 60 * 24)
        ),
      });
    }
  }

  results.sort((a, b) => {
    const dateComparison =
      new Date(a.expiryDate) - new Date(b.expiryDate);

    return (
      dateComparison ||
      a.productName.localeCompare(b.productName)
    );
  });

  const expiredItems = results.filter(
    (item) => item.expiryStatus === "EXPIRED"
  );

  const expiringSoonItems = results.filter(
    (item) => item.expiryStatus === "EXPIRING_SOON"
  );

  return {
    summary: {
      totalBatchCount: results.length,
      expiredBatchCount: expiredItems.length,
      expiringSoonBatchCount: expiringSoonItems.length,

      expiredQuantity: expiredItems.reduce(
        (total, item) => total + item.remainingQuantity,
        0
      ),

      expiringSoonQuantity: expiringSoonItems.reduce(
        (total, item) => total + item.remainingQuantity,
        0
      ),

      expiredValue: sumCosts(
        expiredItems.map((item) => item.inventoryValue)
      ),

      expiringSoonValue: sumCosts(
        expiringSoonItems.map((item) => item.inventoryValue)
      ),

      expiryWindowMonths: EXPIRY_WINDOW_MONTHS,
    },

    results,
    total: results.length,
  };
};

// --------------------------------------------------
// LOW STOCK REPORT
// --------------------------------------------------

const buildLowStockReport = (inventoryProducts) => {
  const results = inventoryProducts
    .filter((product) => product.isLowStock)
    .map((product) => ({
      productId: product.productId,
      productName: product.productName,
      sku: product.sku,

      categoryId: product.categoryId,
      categoryName: product.categoryName,
      productProfile: product.productProfile,

      isActive: product.isActive,
      reorderLevel: product.reorderLevel,

      sellableQuantity: product.sellableQuantity,

      shortageQuantity: Math.max(
        0,
        product.reorderLevel -
          product.sellableQuantity
      ),

      sellableValue: product.sellableValue,
    }))
    .sort((a, b) => {
      const shortageComparison =
        b.shortageQuantity - a.shortageQuantity;

      return (
        shortageComparison ||
        a.productName.localeCompare(b.productName)
      );
    });

  return {
    summary: {
      lowStockProductCount: results.length,

      totalShortageQuantity: results.reduce(
        (total, product) =>
          total + product.shortageQuantity,
        0
      ),

      totalSellableValue: sumCosts(
        results.map((product) => product.sellableValue)
      ),
    },

    results,
    total: results.length,
  };
};

// --------------------------------------------------
// INVENTORY VALUATION REPORT
// --------------------------------------------------

const buildInventoryValuationReport = (
  inventoryProducts
) => {
  const categoryGroups = new Map();

  for (const product of inventoryProducts) {
    const categoryKey =
      product.categoryId ??
      product.categoryName ??
      "uncategorized";

    if (!categoryGroups.has(categoryKey)) {
      categoryGroups.set(categoryKey, {
        categoryId: product.categoryId,
        categoryName: product.categoryName,

        productCount: 0,

        totalQuantity: 0,
        sellableQuantity: 0,
        expiredQuantity: 0,
        quarantinedQuantity: 0,
        recalledQuantity: 0,
        otherUnavailableQuantity: 0,

        totalValue: "0.000000",
        sellableValue: "0.000000",
        expiredValue: "0.000000",
        quarantinedValue: "0.000000",
        recalledValue: "0.000000",
        otherUnavailableValue: "0.000000",
      });
    }

    const group = categoryGroups.get(categoryKey);

    group.productCount += 1;

    group.totalQuantity += product.totalQuantity;
    group.sellableQuantity += product.sellableQuantity;
    group.expiredQuantity += product.expiredQuantity;
    group.quarantinedQuantity +=
      product.quarantinedQuantity;
    group.recalledQuantity += product.recalledQuantity;
    group.otherUnavailableQuantity +=
      product.otherUnavailableQuantity;

    group.totalValue = addCosts(
      group.totalValue,
      product.totalValue
    );

    group.sellableValue = addCosts(
      group.sellableValue,
      product.sellableValue
    );

    group.expiredValue = addCosts(
      group.expiredValue,
      product.expiredValue
    );

    group.quarantinedValue = addCosts(
      group.quarantinedValue,
      product.quarantinedValue
    );

    group.recalledValue = addCosts(
      group.recalledValue,
      product.recalledValue
    );

    group.otherUnavailableValue = addCosts(
      group.otherUnavailableValue,
      product.otherUnavailableValue
    );
  }

  const summary = {
    productCount: inventoryProducts.length,

    totalQuantity: 0,
    sellableQuantity: 0,
    expiredQuantity: 0,
    quarantinedQuantity: 0,
    recalledQuantity: 0,
    otherUnavailableQuantity: 0,

    totalValue: "0.000000",
    sellableValue: "0.000000",
    expiredValue: "0.000000",
    quarantinedValue: "0.000000",
    recalledValue: "0.000000",
    otherUnavailableValue: "0.000000",
  };

  for (const product of inventoryProducts) {
    summary.totalQuantity += product.totalQuantity;
    summary.sellableQuantity += product.sellableQuantity;
    summary.expiredQuantity += product.expiredQuantity;
    summary.quarantinedQuantity +=
      product.quarantinedQuantity;
    summary.recalledQuantity += product.recalledQuantity;
    summary.otherUnavailableQuantity +=
      product.otherUnavailableQuantity;

    summary.totalValue = addCosts(
      summary.totalValue,
      product.totalValue
    );

    summary.sellableValue = addCosts(
      summary.sellableValue,
      product.sellableValue
    );

    summary.expiredValue = addCosts(
      summary.expiredValue,
      product.expiredValue
    );

    summary.quarantinedValue = addCosts(
      summary.quarantinedValue,
      product.quarantinedValue
    );

    summary.recalledValue = addCosts(
      summary.recalledValue,
      product.recalledValue
    );

    summary.otherUnavailableValue = addCosts(
      summary.otherUnavailableValue,
      product.otherUnavailableValue
    );
  }

  const sortedProducts = [...inventoryProducts].sort(
    (a, b) =>
      compareCosts(b.totalValue, a.totalValue) ||
      a.productName.localeCompare(b.productName)
  );

  const sortedBatches = inventoryProducts
    .flatMap((product) =>
      product.batches.map((batch) => ({
        productId: product.productId,
        productName: product.productName,
        sku: product.sku,

        categoryId: product.categoryId,
        categoryName: product.categoryName,

        batchId: batch.id,
        batchNumber: batch.batchNumber,
        batchStatus: batch.status,
        availability: batch.availability,

        expiryDate: batch.expiryDate,
        receivedAt: batch.receivedAt,

        remainingQuantity: batch.remainingQuantity,
        purchasePrice: batch.purchasePrice,
        inventoryValue: batch.inventoryValue,
      }))
    )
    .sort(
      (a, b) =>
        compareCosts(
          b.inventoryValue,
          a.inventoryValue
        ) ||
        a.productName.localeCompare(b.productName)
    );

  return {
    summary,

    byCategory: [...categoryGroups.values()].sort(
      (a, b) =>
        compareCosts(b.totalValue, a.totalValue) ||
        a.categoryName.localeCompare(b.categoryName)
    ),

    byProduct: sortedProducts,

    byBatch: sortedBatches,

    totalProducts: sortedProducts.length,
    totalBatches: sortedBatches.length,
  };
};

// --------------------------------------------------
// LOSS REPORT
// --------------------------------------------------

const buildLossReport = (
  writeOffs,
  returnLossItems
) => {
  const writeOffResults = [];

  for (const writeOff of writeOffs) {
    for (const item of writeOff.items ?? []) {
      const quantity = toNumber(item.writeOffQuantity);

      const unitCost =
        item.productBatch?.purchasePrice ?? "0";

      const lossCost = multiplyCostByQuantity(
        unitCost,
        quantity
      );

      writeOffResults.push({
        lossType: "STOCK_WRITE_OFF",

        date: writeOff.postedAt,

        referenceId: writeOff.id,
        referenceNumber: writeOff.writeOffNumber,

        reason: writeOff.reason,
        notes: item.notes ?? writeOff.notes ?? null,

        productId: item.productId,
        productName: item.product?.name ?? "Unknown Product",
        sku: item.product?.sku ?? null,

        batchId: item.productBatchId,
        batchNumber:
          item.productBatch?.batchNumber ?? null,

        quantity,

        unitCost: String(unitCost),
        lossCost,
      });
    }
  }

  const returnLossResults = returnLossItems.map(
    (item) => ({
      lossType:
        item.disposition === "QUARANTINE"
          ? "RETURN_QUARANTINE"
          : "RETURN_WRITE_OFF",

      date: item.saleReturn.reviewedAt,

      referenceId: item.saleReturn.id,
      referenceNumber: item.saleReturn.returnNumber,

      saleNumber:
        item.saleReturn.sale?.saleNumber ?? null,

      reason: item.disposition,

      productId: item.productId,
      productName:
        item.saleItem?.productNameSnapshot ??
        "Unknown Product",

      sku: item.saleItem?.skuSnapshot ?? null,

      batchId: null,
      batchNumber: null,

      quantity: toNumber(item.approvedBaseQuantity),

      unitCost: null,
      lossCost: item.costAmount?.toString() ?? "0.000000",
    })
  );

  const results = [
    ...writeOffResults,
    ...returnLossResults,
  ].sort(
    (a, b) =>
      new Date(b.date) - new Date(a.date)
  );

  const stockWriteOffs = results.filter(
    (item) => item.lossType === "STOCK_WRITE_OFF"
  );

  const returnQuarantineLosses = results.filter(
    (item) => item.lossType === "RETURN_QUARANTINE"
  );

  const returnWriteOffLosses = results.filter(
    (item) => item.lossType === "RETURN_WRITE_OFF"
  );

  const totalLossCost = sumCosts(
    results.map((item) => item.lossCost)
  );

  return {
    summary: {
      totalLossCount: results.length,

      totalLossCost,

      stockWriteOffCount: stockWriteOffs.length,

      stockWriteOffCost: sumCosts(
        stockWriteOffs.map((item) => item.lossCost)
      ),

      returnQuarantineCount:
        returnQuarantineLosses.length,

      returnQuarantineCost: sumCosts(
        returnQuarantineLosses.map(
          (item) => item.lossCost
        )
      ),

      returnWriteOffCount:
        returnWriteOffLosses.length,

      returnWriteOffCost: sumCosts(
        returnWriteOffLosses.map(
          (item) => item.lossCost
        )
      ),
    },

    results,
    total: results.length,
  };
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
      expenses,
      inventoryProducts,
      postedWriteOffs,
      returnLossItems,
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

      reportsRepository.findSaleItemsForProductReport(
        dateRange,
        tx
      ),

      reportsRepository.findSaleItemsForCategoryReport(
        dateRange,
        tx
      ),

      reportsRepository.findPostedExpensesForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findInventoryProductsForExport(
        tx
      ),

      reportsRepository.findPostedWriteOffsForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findReturnLossItemsForPeriod(
        dateRange,
        tx
      ),
    ]);

    // ----------------------------------------------
    // OVERVIEW
    // ----------------------------------------------

    const salesFinancials = calculateSalesSummary(sales);

    const profitSummary = calculateProfitSummary(
      salesFinancials,
      expenses
    );

    const expenseSummary = calculateExpenseSummary(
      expenses
    );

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

      profit: {
        grossProfit: profitSummary.grossProfit,
        operatingExpenses:
          profitSummary.operatingExpenses,
        netProfit: profitSummary.netProfit,
        expenseCount: profitSummary.expenseCount,
      },

      expenses: expenseSummary,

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

      results: buildNetProfitTrend(
        sales,
        expenses,
        period
      ),
    };

    // ----------------------------------------------
    // PRODUCT PROFITABILITY
    // ----------------------------------------------

    const productResults = buildProductProfitability(
      productSaleItems
    );

    productResults.sort((a, b) => {
      return (
        compareCosts(
          b.adjustedGrossProfit,
          a.adjustedGrossProfit
        ) ||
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
        compareCosts(
          b.adjustedGrossProfit,
          a.adjustedGrossProfit
        ) ||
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
        totalPages:
          sortedReturns.length > 0 ? 1 : 0,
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
    // EXPENSES REPORT
    // ----------------------------------------------

    const sortedExpenses = [...expenses].sort(
      (a, b) =>
        new Date(b.expenseDate) - new Date(a.expenseDate)
    );

    const expensesReport = {
      summary: expenseSummary,

      results: sortedExpenses,

      total: sortedExpenses.length,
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

      endDate: new Date(
        dateRange.startDate.getTime()
      ),
    };

    const [
      previousSales,
      previousExpenses,
    ] = await Promise.all([
      reportsRepository.findSalesForPeriod(
        previousRange,
        tx
      ),

      reportsRepository.findPostedExpensesForPeriod(
        previousRange,
        tx
      ),
    ]);

    const comparison = buildProfitComparison(
      dateRange,
      previousRange,
      sales,
      previousSales,
      expenses,
      previousExpenses
    );

    // ----------------------------------------------
    // BUILD INVENTORY REPORTS
    // ----------------------------------------------

    const inventoryProductRows =
      buildInventoryProductRows(inventoryProducts);

    const expiryReport = buildExpiryReport(
      inventoryProducts
    );

    const lowStockReport = buildLowStockReport(
      inventoryProductRows
    );

    const inventoryValuationReport =
      buildInventoryValuationReport(
        inventoryProductRows
      );

    const lossReport = buildLossReport(
      postedWriteOffs,
      returnLossItems
    );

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

      expensesReport,

      expiryReport,

      lowStockReport,

      inventoryValuationReport,

      lossReport,
    };
  });
};


// --------------------------------------------------
// EXPIRY REPORT SERVICE
// --------------------------------------------------

export const getExpiryReport = async () => {
  return withReportSnapshot(async (tx) => {
    const inventoryProducts =
      await reportsRepository.findInventoryProductsForExport(
        tx
      );

    return buildExpiryReport(inventoryProducts);
  });
};

// --------------------------------------------------
// LOW STOCK REPORT SERVICE
// --------------------------------------------------

export const getLowStockReport = async () => {
  return withReportSnapshot(async (tx) => {
    const inventoryProducts =
      await reportsRepository.findInventoryProductsForExport(
        tx
      );

    const inventoryProductRows =
      buildInventoryProductRows(inventoryProducts);

    return buildLowStockReport(inventoryProductRows);
  });
};

// --------------------------------------------------
// INVENTORY VALUATION REPORT SERVICE
// --------------------------------------------------

export const getInventoryValuationReport = async () => {
  return withReportSnapshot(async (tx) => {
    const inventoryProducts =
      await reportsRepository.findInventoryProductsForExport(
        tx
      );

    const inventoryProductRows =
      buildInventoryProductRows(inventoryProducts);

    return buildInventoryValuationReport(
      inventoryProductRows
    );
  });
};

// --------------------------------------------------
// LOSS REPORT SERVICE
// --------------------------------------------------

export const getLossReport = async (filters) => {
  const dateRange = validateDateRange(filters);

  return withReportSnapshot(async (tx) => {
    const [
      writeOffs,
      returnLossItems,
    ] = await Promise.all([
      reportsRepository.findPostedWriteOffsForPeriod(
        dateRange,
        tx
      ),

      reportsRepository.findReturnLossItemsForPeriod(
        dateRange,
        tx
      ),
    ]);

    return buildLossReport(
      writeOffs,
      returnLossItems
    );
  });
};
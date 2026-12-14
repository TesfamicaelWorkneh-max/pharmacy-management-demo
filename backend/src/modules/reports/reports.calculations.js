
const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";

const QUANTITY_SCALE = 3;
const MONEY_SCALE = 2;
const COST_SCALE = 6;

// --------------------------------------------------
// DECIMAL HELPERS
// --------------------------------------------------

const getPowerOfTen = (scale) => 10n ** BigInt(scale);

const toScaledBigInt = (value, scale, fieldName = "Value") => {
  if (value === null || value === undefined) {
    throw new TypeError(`${fieldName} is required.`);
  }

  const stringValue = value.toString().trim();

  if (!/^-?\d+(?:\.\d+)?$/.test(stringValue)) {
    throw new TypeError(`${fieldName} must be a valid decimal.`);
  }

  const negative = stringValue.startsWith("-");
  const unsigned = negative ? stringValue.slice(1) : stringValue;

  const [integerPart, fractionalPart = ""] = unsigned.split(".");

  if (fractionalPart.length > scale) {
    throw new RangeError(
      `${fieldName} supports at most ${scale} decimal places.`
    );
  }

  const paddedFraction = fractionalPart.padEnd(scale, "0");

  const result =
    BigInt(integerPart) * getPowerOfTen(scale) +
    BigInt(paddedFraction || "0");

  return negative ? -result : result;
};

const fromScaledBigInt = (value, scale) => {
  const negative = value < 0n;
  const absolute = negative ? -value : value;

  const divisor = getPowerOfTen(scale);

  const integerPart = absolute / divisor;

  const fractionalPart = (absolute % divisor)
    .toString()
    .padStart(scale, "0");

  return `${negative ? "-" : ""}${integerPart}.${fractionalPart}`;
};

const sumScaledValues = (values, scale) => {
  return values.reduce(
    (total, value) => total + toScaledBigInt(value, scale),
    0n
  );
};

const subtractScaledValues = (left, right, scale) => {
  return toScaledBigInt(left, scale) - toScaledBigInt(right, scale);
};

const clampAtZero = (value) => {
  return value < 0n ? 0n : value;
};

// --------------------------------------------------
// MONEY AND COST HELPERS
// --------------------------------------------------

export const sumMoney = (values) => {
  return fromScaledBigInt(
    sumScaledValues(values, MONEY_SCALE),
    MONEY_SCALE
  );
};

export const sumCosts = (values) => {
  return fromScaledBigInt(
    sumScaledValues(values, COST_SCALE),
    COST_SCALE
  );
};

export const addMoney = (left, right) => {
  return fromScaledBigInt(
    toScaledBigInt(left, MONEY_SCALE) +
      toScaledBigInt(right, MONEY_SCALE),
    MONEY_SCALE
  );
};

export const addCosts = (left, right) => {
  return fromScaledBigInt(
    toScaledBigInt(left, COST_SCALE) +
      toScaledBigInt(right, COST_SCALE),
    COST_SCALE
  );
};

export const subtractMoney = (left, right) => {
  return fromScaledBigInt(
    subtractScaledValues(left, right, MONEY_SCALE),
    MONEY_SCALE
  );
};

export const subtractCosts = (left, right) => {
  return fromScaledBigInt(
    subtractScaledValues(left, right, COST_SCALE),
    COST_SCALE
  );
};

export const compareMoney = (left, right) => {
  const a = toScaledBigInt(left, MONEY_SCALE);
  const b = toScaledBigInt(right, MONEY_SCALE);

  return a > b ? 1 : a < b ? -1 : 0;
};

// Convert a two-decimal money value to six-decimal cost precision.
export const moneyToCost = (value) => {
  return fromScaledBigInt(
    toScaledBigInt(value, MONEY_SCALE) * getPowerOfTen(
      COST_SCALE - MONEY_SCALE
    ),
    COST_SCALE
  );
};

// --------------------------------------------------
// RETURN CALCULATIONS
// --------------------------------------------------

const isApprovedReturnItem = (item) => {
  return item.saleReturn?.status === "APPROVED";
};

export const calculateApprovedReturnAmount = (returnItems) => {
  return sumMoney(
    returnItems
      .filter(isApprovedReturnItem)
      .map((item) => item.refundAmount ?? "0")
  );
};

export const calculateRestockedCostRecovery = (returnItems) => {
  return sumCosts(
    returnItems
      .filter(
        (item) =>
          isApprovedReturnItem(item) &&
          item.disposition === "RESTOCK"
      )
      .map((item) => item.costAmount ?? "0")
  );
};

export const calculateQuarantinedReturnCost = (returnItems) => {
  return sumCosts(
    returnItems
      .filter(
        (item) =>
          isApprovedReturnItem(item) &&
          item.disposition === "QUARANTINE"
      )
      .map((item) => item.costAmount ?? "0")
  );
};

export const calculateWrittenOffReturnCost = (returnItems) => {
  return sumCosts(
    returnItems
      .filter(
        (item) =>
          isApprovedReturnItem(item) &&
          item.disposition === "WRITE_OFF"
      )
      .map((item) => item.costAmount ?? "0")
  );
};

// --------------------------------------------------
// SALE FINANCIAL SUMMARY
// --------------------------------------------------

export const calculateSaleFinancials = (sale) => {
  const returnItems = sale.items.flatMap(
    (item) => item.returnItems ?? []
  );

  const grossSales = toScaledBigInt(
    sale.totalAmount,
    MONEY_SCALE
  );

  const originalCost = toScaledBigInt(
    sale.totalCost,
    COST_SCALE
  );

  const approvedReturnAmount = toScaledBigInt(
    calculateApprovedReturnAmount(returnItems),
    MONEY_SCALE
  );

  const restockedCostRecovery = toScaledBigInt(
    calculateRestockedCostRecovery(returnItems),
    COST_SCALE
  );

  const quarantinedCost = toScaledBigInt(
    calculateQuarantinedReturnCost(returnItems),
    COST_SCALE
  );

  const writtenOffCost = toScaledBigInt(
    calculateWrittenOffReturnCost(returnItems),
    COST_SCALE
  );

  const netRevenue = grossSales - approvedReturnAmount;

  const adjustedCost = originalCost - restockedCostRecovery;

  const adjustedGrossProfit =
    toScaledBigInt(
      moneyToCost(fromScaledBigInt(netRevenue, MONEY_SCALE)),
      COST_SCALE
    ) - adjustedCost;

  return {
    grossSales: fromScaledBigInt(grossSales, MONEY_SCALE),

    approvedReturnAmount: fromScaledBigInt(
      approvedReturnAmount,
      MONEY_SCALE
    ),

    netRevenue: fromScaledBigInt(netRevenue, MONEY_SCALE),

    originalCost: fromScaledBigInt(originalCost, COST_SCALE),

    restockedCostRecovery: fromScaledBigInt(
      restockedCostRecovery,
      COST_SCALE
    ),

    adjustedCost: fromScaledBigInt(adjustedCost, COST_SCALE),

    adjustedGrossProfit: fromScaledBigInt(
      adjustedGrossProfit,
      COST_SCALE
    ),

    quarantinedCost: fromScaledBigInt(
      quarantinedCost,
      COST_SCALE
    ),

    writtenOffCost: fromScaledBigInt(
      writtenOffCost,
      COST_SCALE
    ),
  };
};

// --------------------------------------------------
// PAYMENT AND REFUND TOTALS
// --------------------------------------------------

export const calculatePaymentTotals = (payments) => {
  const totals = {};

  for (const payment of payments) {
    if (payment.status !== "CONFIRMED") continue;

    const method = payment.method;

    if (!totals[method]) {
      totals[method] = {
        count: 0,
        amount: "0.00",
      };
    }

    totals[method].count += 1;

    totals[method].amount = addMoney(
      totals[method].amount,
      payment.amount
    );
  }

  return totals;
};

export const calculateRefundPayoutTotals = (refunds) => {
  const totals = {};

  for (const refund of refunds) {
    const method = refund.method;

    if (!totals[method]) {
      totals[method] = {
        count: 0,
        amount: "0.00",
      };
    }

    totals[method].count += 1;

    totals[method].amount = addMoney(
      totals[method].amount,
      refund.amount
    );
  }

  return totals;
};

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

export const getBusinessDateKey = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("A valid Date is required.");
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

export const getBusinessMonthKey = (date) => {
  return getBusinessDateKey(date).slice(0, 7);
};

export const getBusinessYearKey = (date) => {
  return getBusinessDateKey(date).slice(0, 4);
};

export const getBusinessWeekKey = (date) => {
  const dateKey = getBusinessDateKey(date);
  const [year, month, day] = dateKey.split("-").map(Number);

  const utcDate = new Date(Date.UTC(year, month - 1, day));

  const weekday = utcDate.getUTCDay() || 7;

  utcDate.setUTCDate(utcDate.getUTCDate() - weekday + 1);

  return utcDate.toISOString().slice(0, 10);
};

// --------------------------------------------------
// GROUPING
// --------------------------------------------------

export const groupSalesByPeriod = (sales, period = "day") => {
  const supportedPeriods = ["day", "week", "month", "year"];

  if (!supportedPeriods.includes(period)) {
    throw new TypeError(
      "Period must be day, week, month, or year."
    );
  }

  const groups = new Map();

  for (const sale of sales) {
    let key;

    switch (period) {
      case "day":
        key = getBusinessDateKey(sale.soldAt);
        break;

      case "week":
        key = getBusinessWeekKey(sale.soldAt);
        break;

      case "month":
        key = getBusinessMonthKey(sale.soldAt);
        break;

      case "year":
        key = getBusinessYearKey(sale.soldAt);
        break;
    }

    if (!groups.has(key)) {
      groups.set(key, {
        period: key,
        saleCount: 0,
        grossSales: "0.00",
        originalCost: "0.000000",
        approvedReturns: "0.00",
        restockedCostRecovery: "0.000000",
        quarantinedCost: "0.000000",
        writtenOffCost: "0.000000",
      });
    }

    const group = groups.get(key);
    const financials = calculateSaleFinancials(sale);

    group.saleCount += 1;

    group.grossSales = addMoney(
      group.grossSales,
      financials.grossSales
    );

    group.originalCost = addCosts(
      group.originalCost,
      financials.originalCost
    );

    group.approvedReturns = addMoney(
      group.approvedReturns,
      financials.approvedReturnAmount
    );

    group.restockedCostRecovery = addCosts(
      group.restockedCostRecovery,
      financials.restockedCostRecovery
    );

    group.quarantinedCost = addCosts(
      group.quarantinedCost,
      financials.quarantinedCost
    );

    group.writtenOffCost = addCosts(
      group.writtenOffCost,
      financials.writtenOffCost
    );
  }

  return [...groups.values()]
    .map((group) => {
      const netRevenue = subtractMoney(
        group.grossSales,
        group.approvedReturns
      );

      const adjustedCost = subtractCosts(
        group.originalCost,
        group.restockedCostRecovery
      );

      const profit = subtractCosts(
        moneyToCost(netRevenue),
        adjustedCost
      );

      return {
        ...group,
        netRevenue,
        adjustedCost,
        adjustedGrossProfit: profit,
      };
    })
    .sort((a, b) => a.period.localeCompare(b.period));
};

// --------------------------------------------------
// AGGREGATE HELPERS
// --------------------------------------------------

export const calculateSalesSummary = (sales) => {
  const totals = {
    saleCount: sales.length,
    grossSales: "0.00",
    originalCost: "0.000000",
    approvedReturns: "0.00",
    restockedCostRecovery: "0.000000",
    quarantinedCost: "0.000000",
    writtenOffCost: "0.000000",
  };

  for (const sale of sales) {
    const financials = calculateSaleFinancials(sale);

    totals.grossSales = addMoney(
      totals.grossSales,
      financials.grossSales
    );

    totals.originalCost = addCosts(
      totals.originalCost,
      financials.originalCost
    );

    totals.approvedReturns = addMoney(
      totals.approvedReturns,
      financials.approvedReturnAmount
    );

    totals.restockedCostRecovery = addCosts(
      totals.restockedCostRecovery,
      financials.restockedCostRecovery
    );

    totals.quarantinedCost = addCosts(
      totals.quarantinedCost,
      financials.quarantinedCost
    );

    totals.writtenOffCost = addCosts(
      totals.writtenOffCost,
      financials.writtenOffCost
    );
  }

  const netRevenue = subtractMoney(
    totals.grossSales,
    totals.approvedReturns
  );

  const adjustedCost = subtractCosts(
    totals.originalCost,
    totals.restockedCostRecovery
  );

  const adjustedGrossProfit = subtractCosts(
    moneyToCost(netRevenue),
    adjustedCost
  );

  return {
    ...totals,
    netRevenue,
    adjustedCost,
    adjustedGrossProfit,
  };
};

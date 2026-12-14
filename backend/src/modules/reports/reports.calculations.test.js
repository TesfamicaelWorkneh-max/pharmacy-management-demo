
import test from "node:test";
import assert from "node:assert/strict";

import {
  sumMoney,
  sumCosts,
  addMoney,
  subtractMoney,
  calculateApprovedReturnAmount,
  calculateRestockedCostRecovery,
  calculateQuarantinedReturnCost,
  calculateWrittenOffReturnCost,
  calculateSaleFinancials,
  calculatePaymentTotals,
  calculateRefundPayoutTotals,
  getBusinessDateKey,
  getBusinessMonthKey,
  getBusinessYearKey,
  getBusinessWeekKey,
  groupSalesByPeriod,
  calculateSalesSummary,
} from "./reports.calculations.js";

// --------------------------------------------------
// FIXTURES
// --------------------------------------------------

const createReturnItem = ({
  status = "APPROVED",
  disposition = "RESTOCK",
  refundAmount = "10.00",
  costAmount = "5.000000",
} = {}) => ({
  refundAmount,
  costAmount,
  disposition,
  saleReturn: {
    status,
  },
});

const createSale = ({
  id = "sale-1",
  soldAt = new Date("2026-12-12T06:00:00.000Z"),
  totalAmount = "100.00",
  totalCost = "60.000000",
  returnItems = [],
} = {}) => ({
  id,
  saleNumber: `SL-${id}`,
  soldAt,
  totalAmount,
  totalCost,
  items: [
    {
      id: `item-${id}`,
      returnItems,
    },
  ],
});

// --------------------------------------------------
// DECIMAL CALCULATIONS
// --------------------------------------------------

test("sums money without floating-point errors", () => {
  assert.equal(
    sumMoney(["0.10", "0.20", "0.30"]),
    "0.60"
  );
});

test("sums costs with six decimal places", () => {
  assert.equal(
    sumCosts(["0.123456", "0.000001", "1.000000"]),
    "1.123457"
  );
});

test("adds money accurately", () => {
  assert.equal(
    addMoney("10.25", "20.75"),
    "31.00"
  );
});

test("subtracts money accurately", () => {
  assert.equal(
    subtractMoney("100.00", "30.25"),
    "69.75"
  );
});

test("rejects values exceeding supported decimal precision", () => {
  assert.throws(
    () => sumMoney(["10.001"]),
    /at most 2 decimal places/
  );

  assert.throws(
    () => sumCosts(["1.1234567"]),
    /at most 6 decimal places/
  );
});

test("rejects invalid decimal values", () => {
  assert.throws(
    () => sumMoney(["abc"]),
    /valid decimal/
  );
});

// --------------------------------------------------
// RETURN CALCULATIONS
// --------------------------------------------------

test("calculates approved return amounts only", () => {
  const items = [
    createReturnItem({
      refundAmount: "10.00",
    }),
    createReturnItem({
      refundAmount: "20.00",
    }),
    createReturnItem({
      status: "PENDING",
      refundAmount: "50.00",
    }),
    createReturnItem({
      status: "REJECTED",
      refundAmount: "100.00",
    }),
  ];

  assert.equal(
    calculateApprovedReturnAmount(items),
    "30.00"
  );
});

test("calculates restocked cost recovery only", () => {
  const items = [
    createReturnItem({
      disposition: "RESTOCK",
      costAmount: "5.000000",
    }),
    createReturnItem({
      disposition: "QUARANTINE",
      costAmount: "7.000000",
    }),
    createReturnItem({
      disposition: "WRITE_OFF",
      costAmount: "8.000000",
    }),
  ];

  assert.equal(
    calculateRestockedCostRecovery(items),
    "5.000000"
  );
});

test("calculates quarantined cost separately", () => {
  const items = [
    createReturnItem({
      disposition: "QUARANTINE",
      costAmount: "7.500000",
    }),
    createReturnItem({
      disposition: "RESTOCK",
      costAmount: "5.000000",
    }),
  ];

  assert.equal(
    calculateQuarantinedReturnCost(items),
    "7.500000"
  );
});

test("calculates written-off cost separately", () => {
  const items = [
    createReturnItem({
      disposition: "WRITE_OFF",
      costAmount: "8.250000",
    }),
    createReturnItem({
      disposition: "RESTOCK",
      costAmount: "5.000000",
    }),
  ];

  assert.equal(
    calculateWrittenOffReturnCost(items),
    "8.250000"
  );
});

test("does not include rejected or pending return costs", () => {
  const items = [
    createReturnItem({
      status: "PENDING",
      disposition: "RESTOCK",
      costAmount: "10.000000",
    }),
    createReturnItem({
      status: "REJECTED",
      disposition: "WRITE_OFF",
      costAmount: "20.000000",
    }),
  ];

  assert.equal(
    calculateRestockedCostRecovery(items),
    "0.000000"
  );

  assert.equal(
    calculateWrittenOffReturnCost(items),
    "0.000000"
  );
});

// --------------------------------------------------
// SALE FINANCIAL SUMMARY
// --------------------------------------------------

test("calculates sale financials correctly with approved returns", () => {
  const sale = createSale({
    totalAmount: "100.00",
    totalCost: "60.000000",
    returnItems: [
      createReturnItem({
        refundAmount: "20.00",
        costAmount: "12.000000",
        disposition: "RESTOCK",
      }),
      createReturnItem({
        refundAmount: "10.00",
        costAmount: "6.000000",
        disposition: "QUARANTINE",
      }),
      createReturnItem({
        refundAmount: "5.00",
        costAmount: "3.000000",
        disposition: "WRITE_OFF",
      }),
    ],
  });

  const result = calculateSaleFinancials(sale);

  assert.deepEqual(result, {
    grossSales: "100.00",
    approvedReturnAmount: "35.00",
    netRevenue: "65.00",

    originalCost: "60.000000",
    restockedCostRecovery: "12.000000",
    adjustedCost: "48.000000",

    adjustedGrossProfit: "17.000000",

    quarantinedCost: "6.000000",
    writtenOffCost: "3.000000",
  });
});

test("pending and rejected returns do not affect sale financials", () => {
  const sale = createSale({
    totalAmount: "100.00",
    totalCost: "60.000000",
    returnItems: [
      createReturnItem({
        status: "PENDING",
        refundAmount: "20.00",
        costAmount: "12.000000",
      }),
      createReturnItem({
        status: "REJECTED",
        refundAmount: "30.00",
        costAmount: "18.000000",
      }),
    ],
  });

  const result = calculateSaleFinancials(sale);

  assert.equal(result.netRevenue, "100.00");
  assert.equal(result.adjustedCost, "60.000000");
  assert.equal(result.adjustedGrossProfit, "40.000000");
});

// --------------------------------------------------
// PAYMENT TOTALS
// --------------------------------------------------

test("groups confirmed payments by method", () => {
  const payments = [
    {
      status: "CONFIRMED",
      method: "CASH",
      amount: "10.00",
    },
    {
      status: "CONFIRMED",
      method: "CASH",
      amount: "20.00",
    },
    {
      status: "CONFIRMED",
      method: "CBE",
      amount: "30.00",
    },
    {
      status: "PENDING",
      method: "TELEBIRR",
      amount: "100.00",
    },
  ];

  assert.deepEqual(calculatePaymentTotals(payments), {
    CASH: {
      count: 2,
      amount: "30.00",
    },
    CBE: {
      count: 1,
      amount: "30.00",
    },
  });
});

test("groups actual refund payouts by method", () => {
  const refunds = [
    {
      method: "CASH",
      amount: "10.00",
    },
    {
      method: "CASH",
      amount: "5.00",
    },
    {
      method: "CBE",
      amount: "20.00",
    },
  ];

  assert.deepEqual(
    calculateRefundPayoutTotals(refunds),
    {
      CASH: {
        count: 2,
        amount: "15.00",
      },
      CBE: {
        count: 1,
        amount: "20.00",
      },
    }
  );
});

// --------------------------------------------------
// ADDIS ABABA DATE HELPERS
// --------------------------------------------------

test("gets the Addis Ababa business date", () => {
  const date = new Date("2026-12-12T20:30:00.000Z");

  assert.equal(
    getBusinessDateKey(date),
    "2026-12-12"
  );
});

test("gets the Addis Ababa business date across UTC midnight", () => {
  const date = new Date("2026-12-12T22:00:00.000Z");

  assert.equal(
    getBusinessDateKey(date),
    "2026-12-13"
  );
});

test("gets business month and year", () => {
  const date = new Date("2026-12-12T22:00:00.000Z");

  assert.equal(getBusinessMonthKey(date), "2026-12");
  assert.equal(getBusinessYearKey(date), "2026");
});

test("gets Monday as the business week key", () => {
  const date = new Date("2026-12-12T12:00:00.000Z");

  assert.equal(
    getBusinessWeekKey(date),
    "2026-12-07"
  );
});

test("rejects invalid dates", () => {
  assert.throws(
    () => getBusinessDateKey(new Date("invalid")),
    /valid Date/
  );
});

// --------------------------------------------------
// REPORT GROUPING
// --------------------------------------------------

test("groups sales by Addis Ababa business day", () => {
  const sales = [
    createSale({
      id: "one",
      soldAt: new Date("2026-12-12T10:00:00.000Z"),
      totalAmount: "100.00",
      totalCost: "60.000000",
    }),
    createSale({
      id: "two",
      soldAt: new Date("2026-12-12T20:00:00.000Z"),
      totalAmount: "50.00",
      totalCost: "30.000000",
    }),
    createSale({
      id: "three",
      soldAt: new Date("2026-12-12T22:00:00.000Z"),
      totalAmount: "25.00",
      totalCost: "10.000000",
    }),
  ];

  const result = groupSalesByPeriod(sales, "day");

  assert.equal(result.length, 2);

  assert.equal(result[0].period, "2026-12-12");
  assert.equal(result[0].saleCount, 2);
  assert.equal(result[0].grossSales, "150.00");
  assert.equal(result[0].originalCost, "90.000000");
  assert.equal(result[0].adjustedGrossProfit, "60.000000");

  assert.equal(result[1].period, "2026-12-13");
  assert.equal(result[1].saleCount, 1);
});

test("groups sales by month", () => {
  const sales = [
    createSale({
      id: "one",
      soldAt: new Date("2026-12-12T10:00:00.000Z"),
    }),
    createSale({
      id: "two",
      soldAt: new Date("2027-01-01T10:00:00.000Z"),
    }),
  ];

  const result = groupSalesByPeriod(sales, "month");

  assert.equal(result.length, 2);
  assert.equal(result[0].period, "2026-12");
  assert.equal(result[1].period, "2027-01");
});

test("rejects unsupported grouping periods", () => {
  assert.throws(
    () => groupSalesByPeriod([], "hour"),
    /Period must be/
  );
});

// --------------------------------------------------
// FULL SALES SUMMARY
// --------------------------------------------------

test("calculates an aggregate sales summary", () => {
  const sales = [
    createSale({
      id: "one",
      totalAmount: "100.00",
      totalCost: "60.000000",
      returnItems: [
        createReturnItem({
          refundAmount: "20.00",
          costAmount: "12.000000",
          disposition: "RESTOCK",
        }),
      ],
    }),
    createSale({
      id: "two",
      totalAmount: "50.00",
      totalCost: "30.000000",
    }),
  ];

  const result = calculateSalesSummary(sales);

  assert.deepEqual(result, {
    saleCount: 2,
    grossSales: "150.00",
    originalCost: "90.000000",
    approvedReturns: "20.00",
    restockedCostRecovery: "12.000000",
    quarantinedCost: "0.000000",
    writtenOffCost: "0.000000",
    netRevenue: "130.00",
    adjustedCost: "78.000000",
    adjustedGrossProfit: "52.000000",
  });
});

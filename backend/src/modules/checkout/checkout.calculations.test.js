
import test from "node:test";
import assert from "node:assert/strict";

import {
  convertToBaseQuantity,
  calculateAllocationAmount,
  calculateAllocationCost,
  sumMoney,
  sumCost,
  subtractBaseQuantity,
  compareDecimal,
} from "./checkout.calculations.js";

// --------------------------------------------------
// UNIT CONVERSION
// --------------------------------------------------

test("converts sale quantity into base quantity", () => {
  assert.equal(
    convertToBaseQuantity("2.000", "100.000000"),
    "200.000"
  );
});

test("supports fractional unit conversion", () => {
  assert.equal(
    convertToBaseQuantity("1.500", "0.500000"),
    "0.750"
  );
});

test("rejects base quantities with more than 3 decimals", () => {
  assert.throws(
    () => convertToBaseQuantity("1.000", "0.000500"),
    /exceeds 3 decimal places/
  );
});

// --------------------------------------------------
// SELLING PRICE CALCULATION
// --------------------------------------------------

test("calculates allocation selling amount", () => {
  assert.equal(
    calculateAllocationAmount({
      allocatedBaseQuantity: "200.000",
      unitConversion: "100.000000",
      sellingPricePerSaleUnit: "250.00",
    }),
    "500.00"
  );
});

test("rounds allocation amount half up", () => {
  assert.equal(
    calculateAllocationAmount({
      allocatedBaseQuantity: "1.000",
      unitConversion: "3.000000",
      sellingPricePerSaleUnit: "10.00",
    }),
    "3.33"
  );
});

// --------------------------------------------------
// COST CALCULATION
// --------------------------------------------------

test("calculates acquisition cost", () => {
  assert.equal(
    calculateAllocationCost({
      allocatedBaseQuantity: "200.000",
      unitCostPerBaseUnit: "1.250000",
    }),
    "250.000000"
  );
});

// --------------------------------------------------
// TOTALS
// --------------------------------------------------

test("sums money accurately", () => {
  assert.equal(
    sumMoney(["0.10", "0.20", "0.30"]),
    "0.60"
  );
});

test("sums costs accurately", () => {
  assert.equal(
    sumCost(["1.123456", "2.654321"]),
    "3.777777"
  );
});

// --------------------------------------------------
// INVENTORY
// --------------------------------------------------

test("subtracts allocated stock accurately", () => {
  assert.equal(
    subtractBaseQuantity("100.000", "25.500"),
    "74.500"
  );
});

test("rejects allocation greater than available stock", () => {
  assert.throws(
    () => subtractBaseQuantity("10.000", "11.000"),
    /Invalid inventory allocation/
  );
});

// --------------------------------------------------
// DECIMAL COMPARISON
// --------------------------------------------------

test("compares decimal values accurately", () => {
  assert.equal(
    compareDecimal("10.000", "9.999", 3),
    1
  );

  assert.equal(
    compareDecimal("10.000", "10.000", 3),
    0
  );
});

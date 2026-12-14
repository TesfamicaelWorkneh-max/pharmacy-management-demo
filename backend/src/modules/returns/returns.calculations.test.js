import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateProportionalAmount,
  addBaseQuantity,
  decimalToUnits,
  unitsToDecimal,
} from "./returns.calculations.js";

test("calculates a proportional refund from the original batch allocation", () => {
  assert.equal(
    calculateProportionalAmount("80.00", "4.000", "10.000", 2),
    "32.00"
  );
});

test("calculates proportional acquisition cost at six decimal places", () => {
  assert.equal(
    calculateProportionalAmount("54.000000", "2.500", "10.000", 6),
    "13.500000"
  );
});

test("returns the complete original amount when all allocated quantity is returned", () => {
  assert.equal(
    calculateProportionalAmount("12.34", "3.000", "3.000", 2),
    "12.34"
  );
});

test("rounds proportional refund amounts half up to cents", () => {
  assert.equal(
    calculateProportionalAmount("1.00", "1.000", "6.000", 2),
    "0.17"
  );
});

test("adds base quantities without floating point arithmetic", () => {
  assert.equal(addBaseQuantity("10.125", "0.875"), "11.000");
});

test("scaled decimal conversion preserves precision", () => {
  assert.equal(decimalToUnits("10.250", 3), 10250n);
  assert.equal(unitsToDecimal(10250n, 3), "10.250");
});

test("rejects returned quantity greater than original allocation", () => {
  assert.throws(
    () => calculateProportionalAmount("10.00", "4.001", "4.000", 2),
    /within the original allocation/
  );
});

test("rejects excessive decimal precision", () => {
  assert.throws(
    () => calculateProportionalAmount("1.00", "1.0001", "2.000", 2),
    /exceeds 3 decimal places/
  );
});

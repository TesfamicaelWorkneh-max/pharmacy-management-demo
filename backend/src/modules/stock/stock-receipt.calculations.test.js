
import test from "node:test";
import assert from "node:assert/strict";

import {
  toScaledInteger,
  fromScaledInteger,
  multiplyDecimals,
  divideDecimals,
  validateDecimalIntegerDigits,
} from "./stock-receipt.calculations.js";

// --------------------------------------------------
// DECIMAL CONVERSION
// --------------------------------------------------

test("converts a decimal string into a scaled BigInt", () => {
  assert.equal(toScaledInteger("12.345", 3), 12345n);
  assert.equal(toScaledInteger("10", 3), 10000n);
  assert.equal(toScaledInteger("0.5", 3), 500n);
});

test("converts a scaled BigInt back into a decimal string", () => {
  assert.equal(fromScaledInteger(12345n, 3), "12.345");
  assert.equal(fromScaledInteger(10000n, 3), "10.000");
  assert.equal(fromScaledInteger(500n, 3), "0.500");
});

test("rejects decimal values with excessive precision", () => {
  assert.throws(() => toScaledInteger("1.1234", 3));
});

test("rejects invalid decimal strings", () => {
  assert.throws(() => toScaledInteger("abc", 2));
  assert.throws(() => toScaledInteger("-10", 2));
  assert.throws(() => toScaledInteger("", 2));
});

// --------------------------------------------------
// MULTIPLICATION
// --------------------------------------------------

test("multiplies decimals without floating-point errors", () => {
  assert.equal(
    multiplyDecimals("100", 3, "30", 6, 3),
    "3000.000"
  );

  assert.equal(
    multiplyDecimals("1.25", 2, "2.4", 1, 3),
    "3.000"
  );
});

test("rounds multiplication results half up", () => {
  assert.equal(
    multiplyDecimals("1.005", 3, "1", 0, 2),
    "1.01"
  );
});

// --------------------------------------------------
// DIVISION
// --------------------------------------------------

test("divides decimals and preserves six decimal places", () => {
  assert.equal(
    divideDecimals("100", 2, "30", 2, 6),
    "3.333333"
  );

  assert.equal(
    divideDecimals("250", 2, "12", 2, 6),
    "20.833333"
  );
});

test("handles repeating decimal division correctly", () => {
  assert.equal(
    divideDecimals("10", 0, "3", 0, 6),
    "3.333333"
  );

  assert.equal(
    divideDecimals("1", 0, "6", 0, 6),
    "0.166667"
  );
});

test("rounds division results half up", () => {
  assert.equal(
    divideDecimals("1", 0, "8", 0, 2),
    "0.13"
  );

  assert.equal(
    divideDecimals("1", 0, "6", 0, 2),
    "0.17"
  );
});

test("rejects division by zero", () => {
  assert.throws(() => divideDecimals("100", 2, "0", 2, 6));
});

// --------------------------------------------------
// DATABASE DECIMAL LIMITS
// --------------------------------------------------

test("accepts values within the allowed integer digit limit", () => {
  assert.doesNotThrow(() =>
    validateDecimalIntegerDigits(
      "99999999999.999",
      11,
      "Base-unit quantity"
    )
  );
});

test("rejects values exceeding the allowed integer digit limit", () => {
  assert.throws(() =>
    validateDecimalIntegerDigits(
      "100000000000.000",
      11,
      "Base-unit quantity"
    )
  );
});


import test from "node:test";
import assert from "node:assert/strict";

import {
  createSupplierPaymentSchema,
} from "./stock-receipt.validation.js";

const validPayment = {
  amount: "500.00",
  method: "CBE",
  referenceNumber: "CBE-TRX-001",
  notes: "Partial supplier payment",
};

// --------------------------------------------------
// VALID PAYMENT
// --------------------------------------------------

test("accepts valid supplier payment data", () => {
  const result = createSupplierPaymentSchema.safeParse(validPayment);

  assert.equal(result.success, true);
  assert.equal(result.data.amount, "500.00");
});

test("accepts numeric payment amounts", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    amount: 500,
  });

  assert.equal(result.success, true);
  assert.equal(result.data.amount, "500");
});

test("accepts payment without optional fields", () => {
  const result = createSupplierPaymentSchema.safeParse({
    amount: "100.00",
    method: "CASH",
  });

  assert.equal(result.success, true);
});

test("accepts all supported payment methods", () => {
  for (const method of [
    "CASH",
    "CBE",
    "TELEBIRR",
    "BANK_TRANSFER",
  ]) {
    const result = createSupplierPaymentSchema.safeParse({
      amount: "100.00",
      method,
    });

    assert.equal(result.success, true, `Failed for ${method}`);
  }
});

// --------------------------------------------------
// INVALID AMOUNTS
// --------------------------------------------------

test("rejects zero payment amount", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    amount: "0",
  });

  assert.equal(result.success, false);
});

test("rejects negative payment amount", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    amount: "-100",
  });

  assert.equal(result.success, false);
});

test("rejects payment amount with more than 2 decimals", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    amount: "100.123",
  });

  assert.equal(result.success, false);
});

test("rejects invalid payment method", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    method: "BANK",
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// OPTIONAL FIELDS
// --------------------------------------------------

test("rejects empty reference number", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    referenceNumber: " ",
  });

  assert.equal(result.success, false);
});

test("rejects reference number longer than 100 characters", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    referenceNumber: "A".repeat(101),
  });

  assert.equal(result.success, false);
});

test("rejects notes longer than 500 characters", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    notes: "A".repeat(501),
  });

  assert.equal(result.success, false);
});

test("accepts a valid paidAt date", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    paidAt: "2026-12-14T10:00:00.000Z",
  });

  assert.equal(result.success, true);
  assert.ok(result.data.paidAt instanceof Date);
});

// --------------------------------------------------
// STRICT VALIDATION
// --------------------------------------------------

test("rejects unknown payment fields", () => {
  const result = createSupplierPaymentSchema.safeParse({
    ...validPayment,
    recordedById: "client-supplied-user",
  });

  assert.equal(result.success, false);
});

test("rejects missing payment amount", () => {
  const { amount, ...data } = validPayment;

  const result = createSupplierPaymentSchema.safeParse(data);

  assert.equal(result.success, false);
});

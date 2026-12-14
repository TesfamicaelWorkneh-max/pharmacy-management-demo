
import test from "node:test";
import assert from "node:assert/strict";

import {
  createPaymentSchema,
  failPaymentSchema,
  voidPaymentSchema,
  paymentIdSchema,
} from "./payment.validation.js";

// --------------------------------------------------
// TEST FIXTURES
// --------------------------------------------------

const VALID_FINGERPRINT = "a".repeat(64);

const VALID_CASH_PAYMENT = {
  method: "CASH",
  amount: "100.00",
  quoteFingerprint: VALID_FINGERPRINT,
};

const VALID_ELECTRONIC_PAYMENT = {
  method: "CBE",
  amount: "150.50",
  quoteFingerprint: VALID_FINGERPRINT,
  referenceNumber: "CBE-REF-20261210-001",
};

const VALID_PAYMENT_PARAMS = {
  orderId: "63389064-38f0-437f-a337-acd822bce3cb",
  paymentId: "a651086f-5a9d-4553-86a9-52532a2f8290",
};
// --------------------------------------------------
// CREATE PAYMENT
// --------------------------------------------------

test("accepts a valid cash payment without a transaction reference", () => {
  const result = createPaymentSchema.safeParse(
    VALID_CASH_PAYMENT
  );

  assert.equal(result.success, true);

  assert.deepEqual(result.data, {
    ...VALID_CASH_PAYMENT,
    amount: "100.00",
  });

  console.log("Valid cash payment verified.");
});

test("accepts a valid CBE payment with a transaction reference", () => {
  const result = createPaymentSchema.safeParse(
    VALID_ELECTRONIC_PAYMENT
  );

  assert.equal(result.success, true);

  assert.equal(
    result.data.referenceNumber,
    "CBE-REF-20261210-001"
  );

  console.log("Valid CBE payment verified.");
});

test("accepts valid Telebirr payment", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_ELECTRONIC_PAYMENT,
    method: "TELEBIRR",
    referenceNumber: "TB-REF-001",
  });

  assert.equal(result.success, true);

  console.log("Valid Telebirr payment verified.");
});

test("accepts valid bank transfer payment", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_ELECTRONIC_PAYMENT,
    method: "BANK_TRANSFER",
    referenceNumber: "BANK-REF-001",
  });

  assert.equal(result.success, true);

  console.log("Valid bank transfer payment verified.");
});

test("accepts optional notes and null reference for cash payment", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    referenceNumber: null,
    notes: "Customer paid at the counter.",
  });

  assert.equal(result.success, true);

  assert.equal(
    result.data.notes,
    "Customer paid at the counter."
  );

  console.log("Optional payment fields verified.");
});

// --------------------------------------------------
// PAYMENT METHOD VALIDATION
// --------------------------------------------------

test("rejects unsupported payment methods", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    method: "PAYPAL",
  });

  assert.equal(result.success, false);

  console.log("Unsupported payment method rejection verified.");
});

test("requires a reference for CBE payments", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    method: "CBE",
  });

  assert.equal(result.success, false);

  console.log("Missing CBE reference rejection verified.");
});

test("requires a reference for Telebirr payments", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    method: "TELEBIRR",
  });

  assert.equal(result.success, false);

  console.log("Missing Telebirr reference rejection verified.");
});

test("requires a reference for bank transfer payments", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    method: "BANK_TRANSFER",
  });

  assert.equal(result.success, false);

  console.log("Missing bank transfer reference rejection verified.");
});

// --------------------------------------------------
// PAYMENT AMOUNT VALIDATION
// --------------------------------------------------

test("rejects zero payment amount", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    amount: "0.00",
  });

  assert.equal(result.success, false);

  console.log("Zero payment rejection verified.");
});

test("rejects negative payment amount", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    amount: "-100.00",
  });

  assert.equal(result.success, false);

  console.log("Negative payment rejection verified.");
});

test("rejects payment amount with more than two decimal places", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    amount: "100.001",
  });

  assert.equal(result.success, false);

  console.log("Payment decimal precision rejection verified.");
});

test("rejects invalid payment amount strings", () => {
  const invalidAmounts = [
    "",
    "abc",
    "10,000.00",
    "1e3",
    "100.00 ETB",
    ".50",
    "100.",
  ];

  for (const amount of invalidAmounts) {
    const result = createPaymentSchema.safeParse({
      ...VALID_CASH_PAYMENT,
      amount,
    });

    assert.equal(
      result.success,
      false,
      `Expected amount "${amount}" to be rejected.`
    );
  }

  console.log("Invalid payment amount rejection verified.");
});

test("rejects payment amount exceeding Decimal(16,2) integer precision", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    amount: "100000000000000.00",
  });

  assert.equal(result.success, false);

  console.log("Payment amount precision limit verified.");
});

test("accepts the maximum Decimal(16,2) amount", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    amount: "99999999999999.99",
  });

  assert.equal(result.success, true);

  console.log("Maximum payment amount verified.");
});

// --------------------------------------------------
// QUOTATION FINGERPRINT VALIDATION
// --------------------------------------------------

test("rejects missing quotation fingerprint", () => {
  const {
    quoteFingerprint,
    ...payment
  } = VALID_CASH_PAYMENT;

  const result = createPaymentSchema.safeParse(payment);

  assert.equal(result.success, false);

  console.log("Missing quotation fingerprint rejection verified.");
});

test("rejects malformed quotation fingerprints", () => {
  const invalidFingerprints = [
    "",
    "abc",
    "a".repeat(63),
    "a".repeat(65),
    "g".repeat(64),
    "a".repeat(64) + " ",
  ];

  for (const quoteFingerprint of invalidFingerprints) {
    const result = createPaymentSchema.safeParse({
      ...VALID_CASH_PAYMENT,
      quoteFingerprint,
    });

    assert.equal(
      result.success,
      false,
      `Expected fingerprint "${quoteFingerprint}" to be rejected.`
    );
  }

  console.log("Malformed quotation fingerprint rejection verified.");
});

test("accepts uppercase hexadecimal quotation fingerprints", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    quoteFingerprint: "A".repeat(64),
  });

  assert.equal(result.success, true);

  console.log("Uppercase quotation fingerprint verified.");
});

// --------------------------------------------------
// TRANSACTION REFERENCE VALIDATION
// --------------------------------------------------

test("rejects empty transaction references", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_ELECTRONIC_PAYMENT,
    referenceNumber: "   ",
  });

  assert.equal(result.success, false);

  console.log("Empty transaction reference rejection verified.");
});

test("rejects transaction references exceeding 100 characters", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_ELECTRONIC_PAYMENT,
    referenceNumber: "R".repeat(101),
  });

  assert.equal(result.success, false);

  console.log("Transaction reference length limit verified.");
});

test("trims transaction references", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_ELECTRONIC_PAYMENT,
    referenceNumber: "  CBE-REF-001  ",
  });

  assert.equal(result.success, true);

  assert.equal(
    result.data.referenceNumber,
    "CBE-REF-001"
  );

  console.log("Transaction reference trimming verified.");
});

// --------------------------------------------------
// NOTES VALIDATION
// --------------------------------------------------

test("rejects payment notes exceeding 500 characters", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    notes: "N".repeat(501),
  });

  assert.equal(result.success, false);

  console.log("Payment notes length limit verified.");
});

test("trims payment notes", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    notes: "  Customer paid in cash.  ",
  });

  assert.equal(result.success, true);

  assert.equal(
    result.data.notes,
    "Customer paid in cash."
  );

  console.log("Payment notes trimming verified.");
});

// --------------------------------------------------
// STRICT REQUEST VALIDATION
// --------------------------------------------------

test("rejects client-controlled payment status", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    status: "CONFIRMED",
  });

  assert.equal(result.success, false);

  console.log("Client-controlled payment status rejection verified.");
});

test("rejects client-controlled cashier ID", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    cashierId: VALID_PAYMENT_PARAMS.paymentId,
  });

  assert.equal(result.success, false);

  console.log("Client-controlled cashier ID rejection verified.");
});

test("rejects client-controlled sales order ID", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    salesOrderId: VALID_PAYMENT_PARAMS.orderId,
  });

  assert.equal(result.success, false);

  console.log("Client-controlled sales order ID rejection verified.");
});

test("rejects client-controlled sale ID", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    saleId: VALID_PAYMENT_PARAMS.paymentId,
  });

  assert.equal(result.success, false);

  console.log("Client-controlled sale ID rejection verified.");
});

test("rejects unknown payment fields", () => {
  const result = createPaymentSchema.safeParse({
    ...VALID_CASH_PAYMENT,
    unexpectedField: "unexpected",
  });

  assert.equal(result.success, false);

  console.log("Unknown payment field rejection verified.");
});

// --------------------------------------------------
// FAIL PAYMENT
// --------------------------------------------------

test("accepts a valid payment failure reason", () => {
  const result = failPaymentSchema.safeParse({
    reason: "Customer transaction was unsuccessful.",
  });

  assert.equal(result.success, true);

  console.log("Valid payment failure reason verified.");
});

test("rejects payment failure reason shorter than three characters", () => {
  const result = failPaymentSchema.safeParse({
    reason: "No",
  });

  assert.equal(result.success, false);

  console.log("Short payment failure reason rejection verified.");
});

test("rejects payment failure reason exceeding 500 characters", () => {
  const result = failPaymentSchema.safeParse({
    reason: "R".repeat(501),
  });

  assert.equal(result.success, false);

  console.log("Long payment failure reason rejection verified.");
});

test("rejects unknown payment failure fields", () => {
  const result = failPaymentSchema.safeParse({
    reason: "Transaction failed.",
    status: "FAILED",
  });

  assert.equal(result.success, false);

  console.log("Unknown payment failure field rejection verified.");
});

// --------------------------------------------------
// VOID PAYMENT
// --------------------------------------------------

test("accepts a valid payment void reason", () => {
  const result = voidPaymentSchema.safeParse({
    reason: "Duplicate pending payment record.",
  });

  assert.equal(result.success, true);

  console.log("Valid payment void reason verified.");
});

test("rejects payment void reason shorter than three characters", () => {
  const result = voidPaymentSchema.safeParse({
    reason: "No",
  });

  assert.equal(result.success, false);

  console.log("Short payment void reason rejection verified.");
});

test("rejects unknown payment void fields", () => {
  const result = voidPaymentSchema.safeParse({
    reason: "Duplicate payment.",
    status: "VOIDED",
  });

  assert.equal(result.success, false);

  console.log("Unknown payment void field rejection verified.");
});

// --------------------------------------------------
// PAYMENT PARAMETER VALIDATION
// --------------------------------------------------

test("accepts valid sales order and payment IDs", () => {
  const result = paymentIdSchema.safeParse(
    VALID_PAYMENT_PARAMS
  );

  assert.equal(result.success, true);

  console.log("Valid payment parameters verified.");
});

test("rejects invalid sales order ID", () => {
  const result = paymentIdSchema.safeParse({
    ...VALID_PAYMENT_PARAMS,
    orderId: "invalid-order-id",
  });

  assert.equal(result.success, false);

  console.log("Invalid sales order ID rejection verified.");
});

test("rejects invalid payment ID", () => {
  const result = paymentIdSchema.safeParse({
    ...VALID_PAYMENT_PARAMS,
    paymentId: "invalid-payment-id",
  });

  assert.equal(result.success, false);

  console.log("Invalid payment ID rejection verified.");
});

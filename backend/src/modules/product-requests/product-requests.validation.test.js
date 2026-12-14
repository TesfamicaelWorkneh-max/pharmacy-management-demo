
import test from "node:test";
import assert from "node:assert/strict";

import {
  createProductRequestSchema,
  listProductRequestsSchema,
  productDemandAnalyticsSchema,
} from "./product-requests.validation.js";

// --------------------------------------------------
// CREATE REQUEST
// --------------------------------------------------

test("accepts a valid product request", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    strength: "500mg",
    dosageForm: "Tablet",
    brandName: "Example Brand",
    requestedQuantity: "2",
    quantityUnit: "Box",
    notes: "Customer requested this product",
  });

  assert.equal(result.success, true);
});

test("accepts a product request with only the product name", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
  });

  assert.equal(result.success, true);
});

test("rejects a missing product name", () => {
  const result = createProductRequestSchema.safeParse({
    strength: "500mg",
  });

  assert.equal(result.success, false);
  assert.ok(
    result.error.issues.some(
      (issue) => issue.path[0] === "productName"
    )
  );
});

test("rejects a product name shorter than 2 characters", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "A",
  });

  assert.equal(result.success, false);
});

test("rejects a product name exceeding 150 characters", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "A".repeat(151),
  });

  assert.equal(result.success, false);
});

test("trims product name whitespace", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "  Paracetamol  ",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.productName, "Paracetamol");
});

test("converts empty optional text fields to null", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    strength: "",
    dosageForm: "",
    brandName: "",
    quantityUnit: "",
    notes: "",
  });

  assert.equal(result.success, true);

  assert.equal(result.data.strength, null);
  assert.equal(result.data.dosageForm, null);
  assert.equal(result.data.brandName, null);
  assert.equal(result.data.quantityUnit, null);
  assert.equal(result.data.notes, null);
});

test("rejects requested quantity equal to zero", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    requestedQuantity: "0",
  });

  assert.equal(result.success, false);
});

test("rejects negative requested quantity", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    requestedQuantity: "-2",
  });

  assert.equal(result.success, false);
});

test("rejects non-numeric requested quantity", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    requestedQuantity: "abc",
  });

  assert.equal(result.success, false);
});

test("accepts requested quantity with 3 decimal places", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    requestedQuantity: "2.125",
  });

  assert.equal(result.success, true);
});

test("rejects requested quantity with more than 3 decimal places", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    requestedQuantity: "2.1234",
  });

  assert.equal(result.success, false);
});

test("rejects excessively large requested quantity", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    requestedQuantity: "100000000000",
  });

  assert.equal(result.success, false);
});

test("accepts null requested quantity", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    requestedQuantity: null,
  });

  assert.equal(result.success, true);
});

test("rejects unknown customer personal information fields", () => {
  const result = createProductRequestSchema.safeParse({
    productName: "Paracetamol",
    customerPhone: "0912345678",
  });

  assert.equal(result.success, false);
  assert.ok(
    result.error.issues.some(
      (issue) => issue.code === "unrecognized_keys"
    )
  );
});

// --------------------------------------------------
// LIST REQUESTS
// --------------------------------------------------

test("accepts valid request history filters", () => {
  const result = listProductRequestsSchema.safeParse({
    startDate: "2026-12-01T00:00:00.000Z",
    endDate: "2026-12-14T00:00:00.000Z",
    page: "2",
    limit: "20",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.page, 2);
  assert.equal(result.data.limit, 20);
  assert.ok(result.data.startDate instanceof Date);
  assert.ok(result.data.endDate instanceof Date);
});

test("uses default request history pagination", () => {
  const result = listProductRequestsSchema.safeParse({});

  assert.equal(result.success, true);
  assert.equal(result.data.page, 1);
  assert.equal(result.data.limit, 20);
});

test("rejects request history with only startDate", () => {
  const result = listProductRequestsSchema.safeParse({
    startDate: "2026-12-01T00:00:00.000Z",
  });

  assert.equal(result.success, false);
});

test("rejects request history with only endDate", () => {
  const result = listProductRequestsSchema.safeParse({
    endDate: "2026-12-14T00:00:00.000Z",
  });

  assert.equal(result.success, false);
});

test("rejects request history when startDate is after endDate", () => {
  const result = listProductRequestsSchema.safeParse({
    startDate: "2026-12-14T00:00:00.000Z",
    endDate: "2026-12-01T00:00:00.000Z",
  });

  assert.equal(result.success, false);
});

test("rejects invalid request history date format", () => {
  const result = listProductRequestsSchema.safeParse({
    startDate: "2026-12-01",
    endDate: "2026-12-14",
  });

  assert.equal(result.success, false);
});

test("rejects request history page zero", () => {
  const result = listProductRequestsSchema.safeParse({
    page: "0",
  });

  assert.equal(result.success, false);
});

test("rejects request history limit greater than 100", () => {
  const result = listProductRequestsSchema.safeParse({
    limit: "101",
  });

  assert.equal(result.success, false);
});

test("rejects unknown request history query parameters", () => {
  const result = listProductRequestsSchema.safeParse({
    page: "1",
    customerPhone: "0912345678",
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// ANALYTICS
// --------------------------------------------------

test("accepts valid analytics filters", () => {
  const result = productDemandAnalyticsSchema.safeParse({
    startDate: "2026-12-01T00:00:00.000Z",
    endDate: "2026-12-14T00:00:00.000Z",
    page: "1",
    limit: "10",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.page, 1);
  assert.equal(result.data.limit, 10);
});

test("uses default analytics pagination", () => {
  const result = productDemandAnalyticsSchema.safeParse({});

  assert.equal(result.success, true);
  assert.equal(result.data.page, 1);
  assert.equal(result.data.limit, 10);
});

test("rejects analytics with an incomplete date range", () => {
  const result = productDemandAnalyticsSchema.safeParse({
    startDate: "2026-12-01T00:00:00.000Z",
  });

  assert.equal(result.success, false);
});

test("rejects analytics when startDate equals endDate", () => {
  const result = productDemandAnalyticsSchema.safeParse({
    startDate: "2026-12-01T00:00:00.000Z",
    endDate: "2026-12-01T00:00:00.000Z",
  });

  assert.equal(result.success, false);
});

test("rejects analytics pagination above 100", () => {
  const result = productDemandAnalyticsSchema.safeParse({
    limit: "101",
  });

  assert.equal(result.success, false);
});

test("rejects unknown analytics query parameters", () => {
  const result = productDemandAnalyticsSchema.safeParse({
    page: "1",
    unknown: "value",
  });

  assert.equal(result.success, false);
});

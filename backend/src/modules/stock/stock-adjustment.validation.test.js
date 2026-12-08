
import test from "node:test";
import assert from "node:assert/strict";

import {
  createStockAdjustmentSchema,
  updateStockAdjustmentSchema,
  stockAdjustmentIdSchema,
} from "./stock-adjustment.validation.js";

const productId = "a651086f-5a9d-4553-86a9-52532a2f8290";
const batchId = "6ffbdbf4-2ed5-41fb-9f57-a1238720b0cf";
const adjustmentId = "6a95d583-fa51-481f-8355-e8fa1c1aeb9b";

const validItem = {
  productId,
  productBatchId: batchId,
  countedQuantity: "250.500",
};

const validAdjustment = {
  reason: "Physical stock count correction",
  notes: "Monthly inventory count",
  items: [validItem],
};

// --------------------------------------------------
// CREATE VALIDATION
// --------------------------------------------------

test("accepts a valid stock adjustment", () => {
  const result =
    createStockAdjustmentSchema.safeParse(validAdjustment);

  assert.equal(result.success, true);
});

test("accepts multiple different batches", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      validItem,
      {
        ...validItem,
        productBatchId:
          "d821c076-7aec-4ac4-a0bc-1693f31e2737",
        countedQuantity: "100",
      },
    ],
  });

  assert.equal(result.success, true);
});

test("rejects missing reason", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    reason: undefined,
  });

  assert.equal(result.success, false);
});

test("rejects reason shorter than 3 characters", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    reason: "No",
  });

  assert.equal(result.success, false);
});

test("rejects empty items", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [],
  });

  assert.equal(result.success, false);
});

test("rejects missing items", () => {
  const result = createStockAdjustmentSchema.safeParse({
    reason: validAdjustment.reason,
  });

  assert.equal(result.success, false);
});

test("rejects invalid product UUID", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        productId: "invalid-id",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects invalid batch UUID", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        productBatchId: "invalid-id",
      },
    ],
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// QUANTITY VALIDATION
// --------------------------------------------------

test("accepts zero counted quantity", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        countedQuantity: "0",
      },
    ],
  });

  assert.equal(result.success, true);
});

test("accepts quantity with three decimal places", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        countedQuantity: "123.456",
      },
    ],
  });

  assert.equal(result.success, true);
});

test("rejects quantity with more than three decimal places", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        countedQuantity: "123.4567",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects negative quantity", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        countedQuantity: "-5",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects non-numeric quantity", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        countedQuantity: "abc",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects excessively large quantity", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        countedQuantity: "123456789012",
      },
    ],
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// DUPLICATE BATCH VALIDATION
// --------------------------------------------------

test("rejects duplicate batch IDs", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      validItem,
      {
        ...validItem,
        countedQuantity: "100",
      },
    ],
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// STRICT INPUT VALIDATION
// --------------------------------------------------

test("rejects client-supplied adjustment status", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    status: "POSTED",
  });

  assert.equal(result.success, false);
});

test("rejects client-supplied quantity delta", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        quantityDelta: "-50",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects unknown item properties", () => {
  const result = createStockAdjustmentSchema.safeParse({
    ...validAdjustment,
    items: [
      {
        ...validItem,
        movementType: "ADJUSTMENT_OUT",
      },
    ],
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// UPDATE VALIDATION
// --------------------------------------------------

test("accepts valid draft update data", () => {
  const result =
    updateStockAdjustmentSchema.safeParse(validAdjustment);

  assert.equal(result.success, true);
});

// --------------------------------------------------
// PARAMETER VALIDATION
// --------------------------------------------------

test("accepts a valid adjustment UUID", () => {
  const result = stockAdjustmentIdSchema.safeParse({
    adjustmentId,
  });

  assert.equal(result.success, true);
});

test("rejects an invalid adjustment UUID", () => {
  const result = stockAdjustmentIdSchema.safeParse({
    adjustmentId: "invalid-id",
  });

  assert.equal(result.success, false);
});

test("rejects the old id parameter name", () => {
  const result = stockAdjustmentIdSchema.safeParse({
    id: adjustmentId,
  });

  assert.equal(result.success, false);
});

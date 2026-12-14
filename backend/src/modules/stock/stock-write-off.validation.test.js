
import test from "node:test";
import assert from "node:assert/strict";

import {
  createStockWriteOffSchema,
  updateStockWriteOffSchema,
  stockWriteOffIdSchema,
} from "./stock-write-off.validation.js";

const productId = "a651086f-5a9d-4553-86a9-52532a2f8290";
const batchId = "6ffbdbf4-2ed5-41fb-9f57-a1238720b0cf";
const writeOffId = "6a95d583-fa51-481f-8355-e8fa1c1aeb9b";

const validItem = {
  productId,
  productBatchId: batchId,
  writeOffQuantity: "25.500",
};

const validWriteOff = {
  reason: "Expired medicine removal",
  notes: "Damaged stock identified during inspection",
  items: [validItem],
};

// --------------------------------------------------
// CREATE VALIDATION
// --------------------------------------------------

test("accepts a valid stock write-off", () => {
  const result =
    createStockWriteOffSchema.safeParse(validWriteOff);

  assert.equal(result.success, true);
});

test("accepts multiple different batches", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      validItem,
      {
        ...validItem,
        productBatchId:
          "d821c076-7aec-4ac4-a0bc-1693f31e2737",
        writeOffQuantity: "10",
      },
    ],
  });

  assert.equal(result.success, true);
});

test("rejects missing reason", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    reason: undefined,
  });

  assert.equal(result.success, false);
});

test("rejects reason shorter than 3 characters", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    reason: "No",
  });

  assert.equal(result.success, false);
});

test("rejects empty items", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [],
  });

  assert.equal(result.success, false);
});

test("rejects missing items", () => {
  const result = createStockWriteOffSchema.safeParse({
    reason: validWriteOff.reason,
  });

  assert.equal(result.success, false);
});

test("rejects invalid product UUID", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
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
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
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

test("accepts a positive integer quantity", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        writeOffQuantity: "25",
      },
    ],
  });

  assert.equal(result.success, true);
});

test("accepts a positive quantity with three decimal places", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        writeOffQuantity: "123.456",
      },
    ],
  });

  assert.equal(result.success, true);
});

test("rejects zero write-off quantity", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        writeOffQuantity: "0",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects negative write-off quantity", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        writeOffQuantity: "-5",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects quantity with more than three decimal places", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        writeOffQuantity: "123.4567",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects non-numeric quantity", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        writeOffQuantity: "abc",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects excessively large quantity", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        writeOffQuantity: "123456789012",
      },
    ],
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// DUPLICATE BATCH VALIDATION
// --------------------------------------------------

test("rejects duplicate batch IDs", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      validItem,
      {
        ...validItem,
        writeOffQuantity: "10",
      },
    ],
  });

  assert.equal(result.success, false);
});

// --------------------------------------------------
// STRICT INPUT VALIDATION
// --------------------------------------------------

test("rejects client-supplied write-off status", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    status: "POSTED",
  });

  assert.equal(result.success, false);
});

test("rejects client-supplied quantity before", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        quantityBefore: "100",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects client-supplied quantity after", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        quantityAfter: "75",
      },
    ],
  });

  assert.equal(result.success, false);
});

test("rejects unknown item properties", () => {
  const result = createStockWriteOffSchema.safeParse({
    ...validWriteOff,
    items: [
      {
        ...validItem,
        movementType: "WRITE_OFF",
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
    updateStockWriteOffSchema.safeParse(validWriteOff);

  assert.equal(result.success, true);
});

// --------------------------------------------------
// PARAMETER VALIDATION
// --------------------------------------------------

test("accepts a valid write-off UUID", () => {
  const result = stockWriteOffIdSchema.safeParse({
    writeOffId,
  });

  assert.equal(result.success, true);
});

test("rejects an invalid write-off UUID", () => {
  const result = stockWriteOffIdSchema.safeParse({
    writeOffId: "invalid-id",
  });

  assert.equal(result.success, false);
});

test("rejects the old id parameter name", () => {
  const result = stockWriteOffIdSchema.safeParse({
    id: writeOffId,
  });

  assert.equal(result.success, false);
});

import test from "node:test";
import assert from "node:assert/strict";

import {
  createSaleReturnSchema,
  approveSaleReturnSchema,
  rejectSaleReturnSchema,
  recordRefundSchema,
} from "./returns.validation.js";

const id = "a651086f-5a9d-4553-86a9-52532a2f8290";

test("accepts a valid cashier return request", () => {
  const result = createSaleReturnSchema.safeParse({
    reason: "Customer returned unopened package",
    notes: "Original packaging intact",
    items: [{ allocationId: id, quantity: "2.000", itemCondition: "SEALED" }],
  });
  assert.equal(result.success, true);
});

test("rejects client-supplied approval status or unknown fields", () => {
  const result = createSaleReturnSchema.safeParse({
    reason: "Customer return",
    status: "APPROVED",
    items: [{ allocationId: id, quantity: "1.000", itemCondition: "SEALED" }],
  });
  assert.equal(result.success, false);
});

test("rejects zero, negative and excessive-precision return quantities", () => {
  for (const quantity of ["0", "-1", "1.0001", "abc"]) {
    assert.equal(
      createSaleReturnSchema.safeParse({
        reason: "Customer return",
        items: [{ allocationId: id, quantity, itemCondition: "SEALED" }],
      }).success,
      false
    );
  }
});

test("requires a disposition for positive manager-approved quantity", () => {
  assert.equal(
    approveSaleReturnSchema.safeParse({
      items: [{ returnItemId: id, approvedQuantity: "1.000" }],
    }).success,
    false
  );
});

test("accepts a manager decision with disposition", () => {
  assert.equal(
    approveSaleReturnSchema.safeParse({
      reviewNotes: "Packaging inspected",
      items: [{
        returnItemId: id,
        approvedQuantity: "1.000",
        disposition: "RESTOCK",
      }],
    }).success,
    true
  );
});

test("allows a manager to approve zero quantity for one line", () => {
  assert.equal(
    approveSaleReturnSchema.safeParse({
      items: [{ returnItemId: id, approvedQuantity: "0.000" }],
    }).success,
    true
  );
});

test("requires electronic refund reference", () => {
  assert.equal(
    recordRefundSchema.safeParse({
      method: "CBE",
      amount: "20.00",
    }).success,
    false
  );
});

test("accepts cash refund without a reference", () => {
  assert.equal(
    recordRefundSchema.safeParse({
      method: "CASH",
      amount: "20.00",
    }).success,
    true
  );
});

test("rejects invalid refund amount and unknown fields", () => {
  assert.equal(
    recordRefundSchema.safeParse({
      method: "CASH",
      amount: "0",
    }).success,
    false
  );
  assert.equal(
    recordRefundSchema.safeParse({
      method: "CASH",
      amount: "20.00",
      status: "PAID",
    }).success,
    false
  );
});

test("requires a rejection reason", () => {
  assert.equal(rejectSaleReturnSchema.safeParse({ reason: "No" }).success, false);
  assert.equal(rejectSaleReturnSchema.safeParse({ reason: "Wrong product" }).success, true);
});

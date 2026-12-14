
import test from "node:test";
import assert from "node:assert/strict";

import {
  createSalesOrderSchema,
  addSalesOrderItemSchema,
  updateSalesOrderItemSchema,
  updateSalesOrderNotesSchema,
  returnSalesOrderSchema,
  cancelSalesOrderSchema,
  salesOrderIdSchema,
  salesOrderItemIdSchema,
} from "./sales-order.validation.js";

const validProductId = "a651086f-5a9d-4553-86a9-52532a2f8290";
const anotherProductId = "17b7ff09-de29-4167-ba7d-d65592f062de";
const validUnitId = "bac324f5-14be-4ae4-8694-6d6cd86fd536";
const validOrderId = "11111111-1111-4111-8111-111111111111";
const validItemId = "22222222-2222-4222-8222-222222222222";

const validItem = {
  productId: validProductId,
  productUnitId: validUnitId,
  quantity: "2",
};

// --------------------------------------------------
// CREATE SALES ORDER
// --------------------------------------------------

test("Create sales order validation", async (t) => {
  await t.test("accepts valid sales order data", () => {
    const result = createSalesOrderSchema.safeParse({
      sellerNotes: "Customer requested these products.",
      items: [validItem],
    });

    assert.equal(result.success, true);
    assert.equal(result.data.items[0].quantity, "2");
  });

  await t.test("accepts multiple different products", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [
        validItem,
        {
          productId: anotherProductId,
          productUnitId: validUnitId,
          quantity: "3",
        },
      ],
    });

    assert.equal(result.success, true);
  });

  await t.test("accepts omitted optional notes", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [validItem],
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects empty items", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects missing items", () => {
    const result = createSalesOrderSchema.safeParse({});

    assert.equal(result.success, false);
  });

  await t.test("rejects invalid product ID", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [
        {
          ...validItem,
          productId: "invalid-id",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects invalid product unit ID", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [
        {
          ...validItem,
          productUnitId: "invalid-id",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects zero quantity", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [{ ...validItem, quantity: "0" }],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects negative quantity", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [{ ...validItem, quantity: "-2" }],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects quantity with more than 3 decimal places", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [{ ...validItem, quantity: "1.1234" }],
    });

    assert.equal(result.success, false);
  });

  await t.test("accepts quantity with 3 decimal places", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [{ ...validItem, quantity: "1.125" }],
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects excessively large quantity", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [{ ...validItem, quantity: "123456789012" }],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects duplicate products", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [
        validItem,
        {
          ...validItem,
          productUnitId: "33333333-3333-4333-8333-333333333333",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects client-supplied selling price", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [
        {
          ...validItem,
          sellingPrice: "5.00",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects client-supplied product snapshots", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [
        {
          ...validItem,
          productNameSnapshot: "Fake product",
          skuSnapshot: "FAKE-001",
          unitConversionSnapshot: "100",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects client-supplied order status", () => {
    const result = createSalesOrderSchema.safeParse({
      status: "CONVERTED_TO_SALE",
      items: [validItem],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects unknown item properties", () => {
    const result = createSalesOrderSchema.safeParse({
      items: [
        {
          ...validItem,
          unexpectedField: true,
        },
      ],
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects more than 100 items", () => {
    const items = Array.from({ length: 101 }, (_, index) => ({
      productId: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      productUnitId: validUnitId,
      quantity: "1",
    }));

    const result = createSalesOrderSchema.safeParse({ items });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// ADD SALES ORDER ITEM
// --------------------------------------------------

test("Add sales order item validation", async (t) => {
  await t.test("accepts valid item data", () => {
    const result = addSalesOrderItemSchema.safeParse(validItem);

    assert.equal(result.success, true);
  });

  await t.test("rejects missing product ID", () => {
    const { productId, ...item } = validItem;

    const result = addSalesOrderItemSchema.safeParse(item);

    assert.equal(result.success, false);
  });

  await t.test("rejects unknown fields", () => {
    const result = addSalesOrderItemSchema.safeParse({
      ...validItem,
      price: "5.00",
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// UPDATE SALES ORDER ITEM
// --------------------------------------------------

test("Update sales order item validation", async (t) => {
  await t.test("accepts valid quantity update", () => {
    const result = updateSalesOrderItemSchema.safeParse({
      quantity: "5.500",
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects zero quantity", () => {
    const result = updateSalesOrderItemSchema.safeParse({
      quantity: "0",
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects empty update", () => {
    const result = updateSalesOrderItemSchema.safeParse({});

    assert.equal(result.success, false);
  });

  await t.test("rejects client-supplied price", () => {
    const result = updateSalesOrderItemSchema.safeParse({
      quantity: "2",
      price: "1.50",
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// UPDATE SALES ORDER NOTES
// --------------------------------------------------

test("Update sales order notes validation", async (t) => {
  await t.test("accepts seller notes update", () => {
    const result = updateSalesOrderNotesSchema.safeParse({
      sellerNotes: "Updated seller note.",
    });

    assert.equal(result.success, true);
  });

  await t.test("accepts cashier notes update", () => {
    const result = updateSalesOrderNotesSchema.safeParse({
      cashierNotes: "Please confirm product availability.",
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects empty update", () => {
    const result = updateSalesOrderNotesSchema.safeParse({});

    assert.equal(result.success, false);
  });

  await t.test("rejects notes exceeding 500 characters", () => {
    const result = updateSalesOrderNotesSchema.safeParse({
      sellerNotes: "a".repeat(501),
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// RETURN ORDER TO SELLER
// --------------------------------------------------

test("Return sales order validation", async (t) => {
  await t.test("accepts a valid reason", () => {
    const result = returnSalesOrderSchema.safeParse({
      reason: "The requested product is unavailable.",
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects missing reason", () => {
    const result = returnSalesOrderSchema.safeParse({});

    assert.equal(result.success, false);
  });

  await t.test("rejects reason shorter than 3 characters", () => {
    const result = returnSalesOrderSchema.safeParse({
      reason: "No",
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects unknown properties", () => {
    const result = returnSalesOrderSchema.safeParse({
      reason: "Please correct the quantity.",
      status: "DRAFT",
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// CANCEL SALES ORDER
// --------------------------------------------------

test("Cancel sales order validation", async (t) => {
  await t.test("accepts a valid cancellation reason", () => {
    const result = cancelSalesOrderSchema.safeParse({
      reason: "Customer no longer needs the products.",
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects missing cancellation reason", () => {
    const result = cancelSalesOrderSchema.safeParse({});

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// SALES ORDER ID
// --------------------------------------------------

test("Sales order ID validation", async (t) => {
  await t.test("accepts a valid order UUID", () => {
    const result = salesOrderIdSchema.safeParse({
      orderId: validOrderId,
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects an invalid order UUID", () => {
    const result = salesOrderIdSchema.safeParse({
      orderId: "invalid-id",
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects the old id parameter name", () => {
    const result = salesOrderIdSchema.safeParse({
      id: validOrderId,
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// SALES ORDER ITEM ID
// --------------------------------------------------

test("Sales order item ID validation", async (t) => {
  await t.test("accepts valid order and item UUIDs", () => {
    const result = salesOrderItemIdSchema.safeParse({
      orderId: validOrderId,
      itemId: validItemId,
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects invalid item UUID", () => {
    const result = salesOrderItemIdSchema.safeParse({
      orderId: validOrderId,
      itemId: "invalid-id",
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects missing order ID", () => {
    const result = salesOrderItemIdSchema.safeParse({
      itemId: validItemId,
    });

    assert.equal(result.success, false);
  });
});

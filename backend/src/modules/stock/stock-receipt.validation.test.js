
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createStockReceiptSchema,
  updateStockReceiptSchema,
} from "./stock-receipt.validation.js";

// --------------------------------------------------
// TEST DATA
// --------------------------------------------------

const productId = "11111111-1111-4111-8111-111111111111";
const purchaseUnitId = "22222222-2222-4222-8222-222222222222";
const baseUnitId = "33333333-3333-4333-8333-333333333333";
const packUnitId = "44444444-4444-4444-8444-444444444444";

const validReceipt = {
  supplierName: "ABC Pharmaceuticals",
  supplierInvoiceNumber: "INV-2026-001",
  items: [
    {
      productId,
      batchNumber: "BATCH-001",
      purchaseUnitId,
      receivedQuantity: "10",
      purchasePricePerPurchaseUnit: "500.00",
      expiryDate: "2028-12-31",
      notes: "First delivery",
      unitPrices: [
        {
          productUnitId: baseUnitId,
          sellingPrice: "60.00",
        },
        {
          productUnitId: packUnitId,
          sellingPrice: "550.00",
        },
      ],
    },
  ],
};

// --------------------------------------------------
// CREATE RECEIPT TESTS
// --------------------------------------------------

describe("Create stock receipt validation", () => {
  it("accepts valid receipt data", () => {
    const result = createStockReceiptSchema.safeParse(validReceipt);

    assert.equal(result.success, true);
  });

  it("accepts multiple receipt items", () => {
    const data = {
      ...validReceipt,
      items: [
        ...validReceipt.items,
        {
          ...validReceipt.items[0],
          batchNumber: "BATCH-002",
        },
      ],
    };

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, true);
  });

  it("rejects missing supplier name", () => {
    const { supplierName, ...data } = validReceipt;

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects an empty receipt", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validReceipt,
      items: [],
    });

    assert.equal(result.success, false);
  });

  it("rejects invalid product ID", () => {
    const data = structuredClone(validReceipt);
    data.items[0].productId = "invalid-id";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects missing batch number", () => {
    const data = structuredClone(validReceipt);
    data.items[0].batchNumber = " ";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects zero received quantity", () => {
    const data = structuredClone(validReceipt);
    data.items[0].receivedQuantity = "0";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects negative received quantity", () => {
    const data = structuredClone(validReceipt);
    data.items[0].receivedQuantity = "-10";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects quantity with more than 3 decimal places", () => {
    const data = structuredClone(validReceipt);
    data.items[0].receivedQuantity = "10.1234";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects zero purchase price", () => {
    const data = structuredClone(validReceipt);
    data.items[0].purchasePricePerPurchaseUnit = "0";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects purchase price with more than 2 decimal places", () => {
    const data = structuredClone(validReceipt);
    data.items[0].purchasePricePerPurchaseUnit = "500.123";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects zero selling price", () => {
    const data = structuredClone(validReceipt);
    data.items[0].unitPrices[0].sellingPrice = "0";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects duplicate selling-price units", () => {
    const data = structuredClone(validReceipt);

    data.items[0].unitPrices.push({
      productUnitId: baseUnitId,
      sellingPrice: "65.00",
    });

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects receipt items without selling prices", () => {
    const data = structuredClone(validReceipt);
    data.items[0].unitPrices = [];

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects client-supplied conversion snapshots", () => {
    const data = structuredClone(validReceipt);
    data.items[0].purchaseUnitConversion = "10";

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects client-supplied receipt status", () => {
    const data = {
      ...validReceipt,
      status: "POSTED",
    };

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects unknown fields", () => {
    const data = {
      ...validReceipt,
      unexpectedField: true,
    };

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// UPDATE RECEIPT TESTS
// --------------------------------------------------

describe("Update stock receipt validation", () => {
  it("accepts supplier name update", () => {
    const result = updateStockReceiptSchema.safeParse({
      supplierName: "Updated Supplier",
    });

    assert.equal(result.success, true);
  });

  it("accepts receipt item updates", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: validReceipt.items,
    });

    assert.equal(result.success, true);
  });

  it("rejects an empty update", () => {
    const result = updateStockReceiptSchema.safeParse({});

    assert.equal(result.success, false);
  });

  it("rejects an empty item array", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [],
    });

    assert.equal(result.success, false);
  });

  it("rejects unknown update fields", () => {
    const result = updateStockReceiptSchema.safeParse({
      status: "POSTED",
    });

    assert.equal(result.success, false);
  });
});



import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createStockReceiptSchema,
  updateStockReceiptSchema,
} from "./stock-receipt.validation.js";

// --------------------------------------------------
// TEST DATA
// --------------------------------------------------

const supplierId = "55555555-5555-4555-8555-555555555555";
const productId = "11111111-1111-4111-8111-111111111111";
const purchaseUnitId = "22222222-2222-4222-8222-222222222222";
const baseUnitId = "33333333-3333-4333-8333-333333333333";
const packUnitId = "44444444-4444-4444-8444-444444444444";

const validRequestItem = {
  productId,
  requestedQuantity: "10",
  purchaseUnitId,
  notes: "First delivery",
};

const validRequest = {
  supplierId,
  items: [validRequestItem],
};

const validDeliveryItem = {
  ...validRequestItem,
  batchNumber: "BATCH-001",
  receivedQuantity: "10",
  purchasePricePerPurchaseUnit: "500.00",
  expiryDate: "2028-12-31",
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
};

// --------------------------------------------------
// CREATE PURCHASE REQUEST TESTS
// --------------------------------------------------

describe("Create stock receipt validation", () => {
  it("accepts a valid purchase request", () => {
    const result = createStockReceiptSchema.safeParse(validRequest);

    assert.equal(result.success, true);
  });

  it("accepts multiple requested products", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [
        validRequestItem,
        {
          ...validRequestItem,
          productId: "66666666-6666-4666-8666-666666666666",
        },
      ],
    });

    assert.equal(result.success, true);
  });

  it("rejects a missing supplier ID", () => {
    const { supplierId, ...data } = validRequest;

    const result = createStockReceiptSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects an invalid supplier ID", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      supplierId: "invalid-id",
    });

    assert.equal(result.success, false);
  });

  it("rejects client-supplied supplier name", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      supplierName: "ABC Pharmaceuticals",
    });

    assert.equal(result.success, false);
  });

  it("rejects an empty purchase request", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [],
    });

    assert.equal(result.success, false);
  });

  it("rejects an invalid product ID", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [{ ...validRequestItem, productId: "invalid-id" }],
    });

    assert.equal(result.success, false);
  });

  it("rejects a missing requested quantity", () => {
    const { requestedQuantity, ...item } = validRequestItem;

    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [item],
    });

    assert.equal(result.success, false);
  });

  it("rejects zero requested quantity", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [{ ...validRequestItem, requestedQuantity: "0" }],
    });

    assert.equal(result.success, false);
  });

  it("rejects negative requested quantity", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [{ ...validRequestItem, requestedQuantity: "-10" }],
    });

    assert.equal(result.success, false);
  });

  it("rejects quantity with more than 3 decimal places", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [{ ...validRequestItem, requestedQuantity: "10.1234" }],
    });

    assert.equal(result.success, false);
  });

  it("rejects an invalid purchase unit ID", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [{ ...validRequestItem, purchaseUnitId: "invalid-id" }],
    });

    assert.equal(result.success, false);
  });

  it("rejects client-supplied delivery details", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      items: [validDeliveryItem],
    });

    assert.equal(result.success, false);
  });

  it("rejects client-supplied invoice charges", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      vatAmount: "90.00",
      transportationCost: "150.00",
      otherCharges: "25.00",
      discountAmount: "20.00",
    });

    assert.equal(result.success, false);
  });

  it("rejects client-supplied supplier invoice number", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      supplierInvoiceNumber: "INV-2026-001",
    });

    assert.equal(result.success, false);
  });

  it("rejects client-supplied receipt status", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      status: "POSTED",
    });

    assert.equal(result.success, false);
  });

  it("rejects unknown fields", () => {
    const result = createStockReceiptSchema.safeParse({
      ...validRequest,
      unexpectedField: true,
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// UPDATE / DELIVERY TESTS
// --------------------------------------------------

describe("Update stock receipt validation", () => {
  it("accepts supplier ID update", () => {
    const result = updateStockReceiptSchema.safeParse({
      supplierId,
    });

    assert.equal(result.success, true);
  });

  it("rejects invalid supplier ID update", () => {
    const result = updateStockReceiptSchema.safeParse({
      supplierId: "invalid-id",
    });

    assert.equal(result.success, false);
  });

  it("rejects supplier name update", () => {
    const result = updateStockReceiptSchema.safeParse({
      supplierName: "Updated Supplier",
    });

    assert.equal(result.success, false);
  });

  it("accepts supplier invoice number update", () => {
    const result = updateStockReceiptSchema.safeParse({
      supplierInvoiceNumber: "INV-UPDATED-001",
    });

    assert.equal(result.success, true);
  });

  it("accepts invoice financial field updates", () => {
    const result = updateStockReceiptSchema.safeParse({
      vatAmount: "100.00",
      transportationCost: "50.00",
      otherCharges: "20.00",
      discountAmount: "10.00",
    });

    assert.equal(result.success, true);
  });

  it("accepts zero invoice charge updates", () => {
    const result = updateStockReceiptSchema.safeParse({
      vatAmount: "0",
    });

    assert.equal(result.success, true);
  });

  it("rejects negative invoice charge updates", () => {
    const result = updateStockReceiptSchema.safeParse({
      vatAmount: "-10.00",
    });

    assert.equal(result.success, false);
  });

  it("rejects invoice charges with more than 2 decimal places", () => {
    const result = updateStockReceiptSchema.safeParse({
      transportationCost: "100.123",
    });

    assert.equal(result.success, false);
  });

  it("accepts complete delivery details", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [validDeliveryItem],
    });

    assert.equal(result.success, true);
  });

  it("accepts a purchase request item without delivery details", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [validRequestItem],
    });

    assert.equal(result.success, true);
  });

  it("rejects zero received quantity", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [
        {
          ...validDeliveryItem,
          receivedQuantity: "0",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  it("rejects negative received quantity", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [
        {
          ...validDeliveryItem,
          receivedQuantity: "-10",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  it("rejects zero purchase price", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [
        {
          ...validDeliveryItem,
          purchasePricePerPurchaseUnit: "0",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  it("rejects purchase price with more than 2 decimal places", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [
        {
          ...validDeliveryItem,
          purchasePricePerPurchaseUnit: "500.123",
        },
      ],
    });

    assert.equal(result.success, false);
  });

  it("rejects zero selling price", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [
        {
          ...validDeliveryItem,
          unitPrices: [
            {
              productUnitId: baseUnitId,
              sellingPrice: "0",
            },
          ],
        },
      ],
    });

    assert.equal(result.success, false);
  });

  it("rejects duplicate selling-price units", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [
        {
          ...validDeliveryItem,
          unitPrices: [
            ...validDeliveryItem.unitPrices,
            {
              productUnitId: baseUnitId,
              sellingPrice: "65.00",
            },
          ],
        },
      ],
    });

    assert.equal(result.success, false);
  });

  it("rejects incomplete delivery details", () => {
    const result = updateStockReceiptSchema.safeParse({
      items: [
        {
          ...validRequestItem,
          batchNumber: "BATCH-001",
        },
      ],
    });

    assert.equal(result.success, false);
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

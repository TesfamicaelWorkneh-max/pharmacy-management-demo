
import test from "node:test";
import assert from "node:assert/strict";

import { buildProductInventory } from "./inventory.service.js";

// --------------------------------------------------
// TEST CONFIGURATION
// --------------------------------------------------

const TODAY = "2026-12-08";

const createDate = (dateKey) => {
  return new Date(`${dateKey}T00:00:00.000Z`);
};

const addDays = (dateKey, days) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + days),
  );

  return date.toISOString().slice(0, 10);
};

// --------------------------------------------------
// TEST FIXTURES
// --------------------------------------------------

const createBatch = (overrides = {}) => ({
  id: "batch-1",
  productId: "product-1",
  batchNumber: "TEST-BATCH-001",
  status: "ACTIVE",
  purchasePrice: "2.000000",
  sellingPrice: "3.00",
  quantityReceived: "10.000",
  remainingQuantity: "10.000",
  expiryDate: createDate("2028-12-31"),
  receivedAt: createDate(TODAY),

  unitPrices: [],

  ...overrides,
});

const createProduct = (overrides = {}) => ({
  id: "product-1",
  name: "Test Medicine",
  sku: "TEST-001",
  reorderLevel: "10.000",
  isActive: true,

  medicineDetails: {
    genericName: "Test Generic",
    strength: "500mg",
    dosageForm: "Tablet",
    requiresPrescription: false,
  },

  cosmeticDetails: null,

  category: {
    id: "category-1",
    name: "Medicine",
    productProfile: "MEDICINE",
  },

  subcategory: null,
  brand: null,

  units: [
    {
      id: "unit-1",
      name: "Tablet",
      abbreviation: "tab",
      conversionToBaseUnit: "1.000000",
      isBaseUnit: true,
      isSellable: true,
      isPurchasable: false,
      isActive: true,
    },
  ],

  batches: [
    createBatch(),
  ],

  ...overrides,
});

// --------------------------------------------------
// NORMAL INVENTORY
// --------------------------------------------------

test("calculates normal active inventory correctly", () => {
  const product = createProduct();

  const result = buildProductInventory(product, TODAY);

  assert.equal(result.inventory.physicalStock, "10.000");
  assert.equal(result.inventory.sellableStock, "10.000");
  assert.equal(result.inventory.unavailableStock, "0.000");

  assert.equal(result.inventory.totalBatchCount, 1);
  assert.equal(result.inventory.sellableBatchCount, 1);

  assert.equal(
    result.inventory.physicalInventoryValue,
    "20.00",
  );

  assert.equal(
    result.inventory.sellableInventoryValue,
    "20.00",
  );

  assert.equal(result.inventory.isLowStock, true);

  assert.equal(result.batches[0].isExpired, false);
  assert.equal(result.batches[0].isSellable, true);
  assert.equal(result.batches[0].isExpiringSoon, false);
});

// --------------------------------------------------
// EXPIRED INVENTORY
// --------------------------------------------------

test("excludes expired batches from sellable inventory", () => {
  const product = createProduct({
    batches: [
      createBatch({
        expiryDate: createDate(addDays(TODAY, -1)),
      }),
    ],
  });

  const result = buildProductInventory(product, TODAY);

  assert.equal(result.inventory.physicalStock, "10.000");
  assert.equal(result.inventory.sellableStock, "0.000");
  assert.equal(result.inventory.unavailableStock, "10.000");

  assert.equal(result.inventory.expiredBatchCount, 1);
  assert.equal(result.inventory.sellableBatchCount, 0);

  assert.equal(
    result.inventory.physicalInventoryValue,
    "20.00",
  );

  assert.equal(
    result.inventory.sellableInventoryValue,
    "0.00",
  );

  assert.equal(result.batches[0].isExpired, true);
  assert.equal(result.batches[0].isSellable, false);
});

// --------------------------------------------------
// RECALLED AND QUARANTINED INVENTORY
// --------------------------------------------------

test("excludes recalled and quarantined batches from sellable inventory", () => {
  const product = createProduct({
    batches: [
      createBatch({
        id: "batch-recalled",
        batchNumber: "RECALLED-001",
        status: "RECALLED",
        remainingQuantity: "5.000",
      }),

      createBatch({
        id: "batch-quarantined",
        batchNumber: "QUARANTINED-001",
        status: "QUARANTINED",
        remainingQuantity: "3.000",
      }),
    ],
  });

  const result = buildProductInventory(product, TODAY);

  assert.equal(result.inventory.physicalStock, "8.000");
  assert.equal(result.inventory.sellableStock, "0.000");
  assert.equal(result.inventory.unavailableStock, "8.000");

  assert.equal(result.inventory.totalBatchCount, 2);
  assert.equal(result.inventory.sellableBatchCount, 0);

  assert.equal(result.batches[0].isSellable, false);
  assert.equal(result.batches[1].isSellable, false);

  assert.equal(result.inventory.physicalInventoryValue, "16.00");
  assert.equal(result.inventory.sellableInventoryValue, "0.00");
});

// --------------------------------------------------
// ZERO QUANTITY
// --------------------------------------------------

test("does not classify zero-quantity batches as sellable", () => {
  const product = createProduct({
    batches: [
      createBatch({
        remainingQuantity: "0.000",
      }),
    ],
  });

  const result = buildProductInventory(product, TODAY);

  assert.equal(result.inventory.physicalStock, "0.000");
  assert.equal(result.inventory.sellableStock, "0.000");
  assert.equal(result.inventory.unavailableStock, "0.000");

  assert.equal(result.inventory.sellableBatchCount, 0);

  assert.equal(result.inventory.physicalInventoryValue, "0.00");
  assert.equal(result.inventory.sellableInventoryValue, "0.00");

  assert.equal(result.batches[0].isSellable, false);
});

// --------------------------------------------------
// LOW STOCK
// --------------------------------------------------

test("identifies products at or below their reorder level", () => {
  const lowStockProduct = createProduct({
    reorderLevel: "10.000",

    batches: [
      createBatch({
        remainingQuantity: "9.000",
      }),
    ],
  });

  const sufficientStockProduct = createProduct({
    reorderLevel: "10.000",

    batches: [
      createBatch({
        remainingQuantity: "11.000",
      }),
    ],
  });

  const exactReorderLevelProduct = createProduct({
    reorderLevel: "10.000",

    batches: [
      createBatch({
        remainingQuantity: "10.000",
      }),
    ],
  });

  assert.equal(
    buildProductInventory(lowStockProduct, TODAY)
      .inventory.isLowStock,
    true,
  );

  assert.equal(
    buildProductInventory(sufficientStockProduct, TODAY)
      .inventory.isLowStock,
    false,
  );

  assert.equal(
    buildProductInventory(exactReorderLevelProduct, TODAY)
      .inventory.isLowStock,
    true,
  );
});

// --------------------------------------------------
// EXPIRING SOON
// --------------------------------------------------

test("identifies batches expiring within the next 3 calendar months", () => {
  const product = createProduct({
    batches: [
      createBatch({
        id: "batch-3-months",
        batchNumber: "EXPIRING-3-MONTHS",
        expiryDate: createDate(addDays(TODAY, 30)),
      }),

      createBatch({
        id: "batch-4-months",
        batchNumber: "EXPIRING-4-MONTHS",
        expiryDate: createDate(addDays(TODAY, 120)),
      }),
    ],
  });

  const result = buildProductInventory(product, TODAY);

  assert.equal(
    result.batches[0].isExpiringSoon,
    true,
  );

  assert.equal(
    result.batches[1].isExpiringSoon,
    false,
  );

  assert.equal(
    result.inventory.expiringSoonBatchCount,
    1,
  );
});

// --------------------------------------------------
// MULTIPLE BATCHES WITH DIFFERENT COSTS
// --------------------------------------------------

test("calculates inventory value correctly for multiple batches with different costs", () => {
  const product = createProduct({
    batches: [
      createBatch({
        id: "batch-1",
        batchNumber: "COST-001",
        remainingQuantity: "2.500",
        purchasePrice: "1.234567",
      }),

      createBatch({
        id: "batch-2",
        batchNumber: "COST-002",
        remainingQuantity: "1.500",
        purchasePrice: "2.345678",
      }),
    ],
  });

  const result = buildProductInventory(product, TODAY);

  assert.equal(result.inventory.physicalStock, "4.000");
  assert.equal(result.inventory.sellableStock, "4.000");

  // 2.5 * 1.234567 + 1.5 * 2.345678
  // = 6.6049345
  // Rounded half up to two decimal places = 6.60

  assert.equal(
    result.inventory.physicalInventoryValue,
    "6.60",
  );

  assert.equal(
    result.inventory.sellableInventoryValue,
    "6.60",
  );
});

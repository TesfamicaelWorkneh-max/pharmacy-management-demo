
import * as inventoryRepository from "./inventory.repository.js";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";
const EXPIRING_SOON_DAYS = 30;

const QUANTITY_SCALE = 3;
const PURCHASE_PRICE_SCALE = 6;
const MONEY_SCALE = 2;

// --------------------------------------------------
// DECIMAL HELPERS
// --------------------------------------------------

const getPowerOfTen = (scale) => 10n ** BigInt(scale);

/**
 * Converts a decimal value into an exact scaled BigInt.
 *
 * Example:
 * "12.345" with scale 3 => 12345n
 */
const toScaledInteger = (value, scale) => {
  const stringValue = value.toString();

  const match = stringValue.match(
    /^([+-]?)(\d+)(?:\.(\d*))?$/,
  );

  if (!match) {
    throw new Error(`Invalid decimal value: ${stringValue}`);
  }

  const [, sign, integerPart, fractionPart = ""] = match;

  if (fractionPart.length > scale) {
    throw new Error(
      `Decimal value exceeds allowed precision: ${stringValue}`,
    );
  }

  const paddedFraction = fractionPart.padEnd(scale, "0");

  const result =
    BigInt(integerPart) * getPowerOfTen(scale) +
    BigInt(paddedFraction || "0");

  return sign === "-" ? -result : result;
};

/**
 * Converts a scaled BigInt back into a decimal string.
 */
const fromScaledInteger = (value, scale) => {
  const negative = value < 0n;
  const absoluteValue = negative ? -value : value;

  const divisor = getPowerOfTen(scale);

  const integerPart = absoluteValue / divisor;

  const fractionPart = (absoluteValue % divisor)
    .toString()
    .padStart(scale, "0");

  return `${negative ? "-" : ""}${integerPart}.${fractionPart}`;
};

/**
 * Rounds a non-negative scaled monetary value to two decimals.
 *
 * The input represents quantity * purchase price:
 * quantity scale = 3
 * purchase price scale = 6
 * result scale = 9
 */
const roundInventoryValue = (value) => {
  const roundingDivisor = getPowerOfTen(
    QUANTITY_SCALE +
      PURCHASE_PRICE_SCALE -
      MONEY_SCALE,
  );

  const rounded =
    (value + roundingDivisor / 2n) / roundingDivisor;

  return fromScaledInteger(rounded, MONEY_SCALE);
};

/**
 * Calculates exact inventory value from batches.
 *
 * Does not round individual batches or products.
 */
const calculateInventoryValue = (batches) => {
  return batches.reduce((total, batch) => {
    const quantity = toScaledInteger(
      batch.remainingQuantity,
      QUANTITY_SCALE,
    );

    const price = toScaledInteger(
      batch.purchasePrice,
      PURCHASE_PRICE_SCALE,
    );

    return total + quantity * price;
  }, 0n);
};

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

/**
 * Returns the current date in the pharmacy's timezone.
 *
 * Format: YYYY-MM-DD
 */
const getBusinessDate = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
};

/**
 * Converts a database DATE value into YYYY-MM-DD.
 *
 * Prisma returns Date objects for PostgreSQL DATE fields.
 */
const getDateKey = (date) => {
  if (!date) {
    return null;
  }

  if (date instanceof Date) {
    return date.toISOString().slice(0, 10);
  }

  return date.toString().slice(0, 10);
};

/**
 * Adds calendar days without depending on the server timezone.
 */
const addDaysToDateKey = (dateKey, days) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + days),
  );

  return date.toISOString().slice(0, 10);
};

// --------------------------------------------------
// INVENTORY CALCULATIONS
// --------------------------------------------------

const sumQuantities = (quantities) => {
  const total = quantities.reduce(
    (sum, quantity) =>
      sum + toScaledInteger(quantity, QUANTITY_SCALE),
    0n,
  );

  return fromScaledInteger(total, QUANTITY_SCALE);
};

const isPositiveQuantity = (quantity) => {
  return toScaledInteger(quantity, QUANTITY_SCALE) > 0n;
};

const isExpiredBatch = (batch, today) => {
  const expiryDate = getDateKey(batch.expiryDate);

  return (
    batch.status === "EXPIRED" ||
    (expiryDate !== null && expiryDate < today)
  );
};

const isSellableBatch = (batch, today) => {
  return (
    batch.status === "ACTIVE" &&
    !isExpiredBatch(batch, today) &&
    isPositiveQuantity(batch.remainingQuantity)
  );
};

const hasActiveSellableUnit = (product) => {
  return product.units.some(
    (unit) => unit.isActive && unit.isSellable,
  );
};

// --------------------------------------------------
// PRODUCT INVENTORY
// --------------------------------------------------

export const buildProductInventory = (product, today) => {
  const expiringSoonDate = addDaysToDateKey(
    today,
    EXPIRING_SOON_DAYS,
  );

  const batches = product.batches.map((batch) => {
    const expired = isExpiredBatch(batch, today);

    const expiryDate = getDateKey(batch.expiryDate);

    const sellable =
      product.isActive &&
      hasActiveSellableUnit(product) &&
      isSellableBatch(batch, today);

    const expiringSoon =
      batch.status === "ACTIVE" &&
      !expired &&
      expiryDate !== null &&
      expiryDate >= today &&
      expiryDate <= expiringSoonDate &&
      isPositiveQuantity(batch.remainingQuantity);

    return {
      ...batch,
      isExpired: expired,
      isSellable: sellable,
      isExpiringSoon: expiringSoon,
    };
  });

  const physicalQuantities = batches.map(
    (batch) => batch.remainingQuantity,
  );

  const sellableBatches = batches.filter(
    (batch) => batch.isSellable,
  );

  const sellableQuantities = sellableBatches.map(
    (batch) => batch.remainingQuantity,
  );

  const physicalStock = sumQuantities(physicalQuantities);

  const sellableStock = sumQuantities(sellableQuantities);

  const physicalInteger = toScaledInteger(
    physicalStock,
    QUANTITY_SCALE,
  );

  const sellableInteger = toScaledInteger(
    sellableStock,
    QUANTITY_SCALE,
  );

  const unavailableStock = fromScaledInteger(
    physicalInteger - sellableInteger,
    QUANTITY_SCALE,
  );

  // Keep exact monetary values until final formatting.
  const physicalInventoryValue = calculateInventoryValue(
    batches,
  );

  const sellableInventoryValue = calculateInventoryValue(
    sellableBatches,
  );

  const reorderLevel = toScaledInteger(
    product.reorderLevel,
    QUANTITY_SCALE,
  );

  const isLowStock =
    product.isActive &&
    sellableInteger <= reorderLevel;

  return {
    ...product,

    batches,

    inventory: {
      physicalStock,
      sellableStock,
      unavailableStock,

      totalBatchCount: batches.length,

      sellableBatchCount: sellableBatches.length,

      expiredBatchCount: batches.filter(
        (batch) =>
          batch.isExpired &&
          isPositiveQuantity(batch.remainingQuantity),
      ).length,

      expiringSoonBatchCount: batches.filter(
        (batch) => batch.isExpiringSoon,
      ).length,

      isLowStock,

      physicalInventoryValue: roundInventoryValue(
        physicalInventoryValue,
      ),

      sellableInventoryValue: roundInventoryValue(
        sellableInventoryValue,
      ),
    },
  };
};

// --------------------------------------------------
// INVENTORY SERVICE
// --------------------------------------------------

/**
 * Get inventory for all products.
 */
export const getAllInventory = async () => {
  const products =
    await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  return products.map((product) =>
    buildProductInventory(product, today),
  );
};

/**
 * Get inventory for one product.
 *
 * Returns null when the product does not exist.
 */
export const getInventoryByProductId = async (productId) => {
  const product =
    await inventoryRepository.findInventoryProductById(
      productId,
    );

  if (!product) {
    return null;
  }

  return buildProductInventory(product, getBusinessDate());
};

/**
 * Get batches for one product.
 *
 * Reuses the batches already retrieved with the product query.
 *
 * Returns null when the product does not exist.
 */
export const getInventoryBatchesByProductId = async (
  productId,
) => {
  const product =
    await inventoryRepository.findInventoryProductById(
      productId,
    );

  if (!product) {
    return null;
  }

  const today = getBusinessDate();

  const productCanSell =
    product.isActive && hasActiveSellableUnit(product);

  return product.batches.map((batch) => {
    const expired = isExpiredBatch(batch, today);

    const expiryDate = getDateKey(batch.expiryDate);

    return {
      ...batch,

      isExpired: expired,

      isSellable:
        productCanSell && isSellableBatch(batch, today),

      isExpiringSoon:
        batch.status === "ACTIVE" &&
        !expired &&
        expiryDate !== null &&
        expiryDate >= today &&
        expiryDate <=
          addDaysToDateKey(today, EXPIRING_SOON_DAYS) &&
        isPositiveQuantity(batch.remainingQuantity),
    };
  });
};

/**
 * Get overall inventory summary.
 *
 * Quantities are deliberately not added across different
 * products because their base units may differ.
 *
 * Monetary totals are calculated from exact batch values
 * and rounded only once for the final summary.
 */
export const getInventorySummary = async () => {
  const products =
    await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  const inventories = products.map((product) =>
    buildProductInventory(product, today),
  );

  const activeProducts = inventories.filter(
    (product) => product.isActive,
  );

  const allBatches = inventories.flatMap(
    (product) => product.batches,
  );

  const sellableBatches = allBatches.filter(
    (batch) => batch.isSellable,
  );

  const physicalInventoryValue =
    calculateInventoryValue(allBatches);

  const sellableInventoryValue =
    calculateInventoryValue(sellableBatches);

  return {
    asOfDate: today,

    totalProducts: inventories.length,

    activeProducts: activeProducts.length,

    inactiveProducts:
      inventories.length - activeProducts.length,

    totalBatches: inventories.reduce(
      (total, product) =>
        total + product.inventory.totalBatchCount,
      0,
    ),

    expiredBatches: inventories.reduce(
      (total, product) =>
        total + product.inventory.expiredBatchCount,
      0,
    ),

    expiringSoonBatches: inventories.reduce(
      (total, product) =>
        total + product.inventory.expiringSoonBatchCount,
      0,
    ),

    lowStockProducts: activeProducts.filter(
      (product) => product.inventory.isLowStock,
    ).length,

    physicalInventoryValue: roundInventoryValue(
      physicalInventoryValue,
    ),

    sellableInventoryValue: roundInventoryValue(
      sellableInventoryValue,
    ),
  };
};

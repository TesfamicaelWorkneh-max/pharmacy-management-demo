import AppError from "../../utils/appError.js";
import * as inventoryRepository from "./inventory.repository.js";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";
const EXPIRING_SOON_DAYS = 30;

const QUANTITY_SCALE = 3;
const PURCHASE_PRICE_SCALE = 6;
const MONEY_SCALE = 2;

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// --------------------------------------------------
// DECIMAL HELPERS
// --------------------------------------------------

const getPowerOfTen = (scale) => 10n ** BigInt(scale);

const toScaledInteger = (value, scale) => {
  const stringValue = value.toString();

  const match = stringValue.match(/^([+-]?)(\d+)(?:\.(\d*))?$/);

  if (!match) {
    throw new Error(`Invalid decimal value: ${stringValue}`);
  }

  const [, sign, integerPart, fractionPart = ""] = match;

  if (fractionPart.length > scale) {
    throw new Error(`Decimal value exceeds allowed precision: ${stringValue}`);
  }

  const paddedFraction = fractionPart.padEnd(scale, "0");

  const result =
    BigInt(integerPart) * getPowerOfTen(scale) + BigInt(paddedFraction || "0");

  return sign === "-" ? -result : result;
};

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

const roundInventoryValue = (value) => {
  const roundingDivisor = getPowerOfTen(
    QUANTITY_SCALE + PURCHASE_PRICE_SCALE - MONEY_SCALE,
  );

  const rounded = (value + roundingDivisor / 2n) / roundingDivisor;

  return fromScaledInteger(rounded, MONEY_SCALE);
};

const calculateInventoryValue = (batches) => {
  return batches.reduce((total, batch) => {
    const quantity = toScaledInteger(batch.remainingQuantity, QUANTITY_SCALE);

    const price = toScaledInteger(batch.purchasePrice, PURCHASE_PRICE_SCALE);

    return total + quantity * price;
  }, 0n);
};

const sumQuantities = (quantities) => {
  const total = quantities.reduce(
    (sum, quantity) => sum + toScaledInteger(quantity, QUANTITY_SCALE),
    0n,
  );

  return fromScaledInteger(total, QUANTITY_SCALE);
};

const isPositiveQuantity = (quantity) => {
  return toScaledInteger(quantity, QUANTITY_SCALE) > 0n;
};

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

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

const getDateKey = (date) => {
  if (!date) return null;

  if (date instanceof Date) {
    return date.toISOString().slice(0, 10);
  }

  return date.toString().slice(0, 10);
};

const addDaysToDateKey = (dateKey, days) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day + days));

  return date.toISOString().slice(0, 10);
};

const parseDateFilter = (value, fieldName) => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(`${fieldName} must use YYYY-MM-DD format.`, 400);
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new AppError(`${fieldName} is not a valid date.`, 400);
  }

  return parsed;
};

// Convert an Addis Ababa calendar date into its UTC timestamp.
// Addis Ababa uses UTC+3.
const getAddisDateBoundary = (date) => {
  if (!date) return undefined;

  return new Date(date.getTime() - 3 * 60 * 60 * 1000);
};

const buildDateWhere = (fromDate, toDate, field = "createdAt") => {
  const from = parseDateFilter(fromDate, "fromDate");
  const to = parseDateFilter(toDate, "toDate");

  if (from && to && from > to) {
    throw new AppError("fromDate cannot be later than toDate.", 400);
  }

  if (!from && !to) return {};

  const nextDay = to ? new Date(to.getTime() + 24 * 60 * 60 * 1000) : undefined;

  return {
    [field]: {
      ...(from ? { gte: getAddisDateBoundary(from) } : {}),
      ...(nextDay ? { lt: getAddisDateBoundary(nextDay) } : {}),
    },
  };
};

// --------------------------------------------------
// PAGINATION
// --------------------------------------------------

const getPagination = (query = {}) => {
  const page = Number(query.page ?? DEFAULT_PAGE);
  const limit = Number(query.limit ?? DEFAULT_LIMIT);

  if (!Number.isInteger(page) || page < 1) {
    throw new AppError("page must be a positive integer.", 400);
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new AppError(
      `limit must be an integer between 1 and ${MAX_LIMIT}.`,
      400,
    );
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
};

const buildPaginationResult = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

// --------------------------------------------------
// INVENTORY STATUS HELPERS
// --------------------------------------------------

const isExpiredBatch = (batch, today) => {
  const expiryDate = getDateKey(batch.expiryDate);

  return (
    batch.status === "EXPIRED" || (expiryDate !== null && expiryDate < today)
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
  return product.units.some((unit) => unit.isActive && unit.isSellable);
};

const getInventoryCategory = (batch, product, today) => {
  if (batch.status === "RECALLED") return "recalled";
  if (batch.status === "QUARANTINED") return "quarantined";
  if (isExpiredBatch(batch, today)) return "expired";

  if (
    product.isActive &&
    hasActiveSellableUnit(product) &&
    isSellableBatch(batch, today)
  ) {
    return "sellable";
  }

  return "otherUnavailable";
};

// --------------------------------------------------
// PRODUCT INVENTORY
// --------------------------------------------------

export const buildProductInventory = (product, today) => {
  const expiringSoonDate = addDaysToDateKey(today, EXPIRING_SOON_DAYS);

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

  const physicalStock = sumQuantities(
    batches.map((batch) => batch.remainingQuantity),
  );

  const sellableBatches = batches.filter((batch) => batch.isSellable);

  const sellableStock = sumQuantities(
    sellableBatches.map((batch) => batch.remainingQuantity),
  );

  const physicalInteger = toScaledInteger(physicalStock, QUANTITY_SCALE);

  const sellableInteger = toScaledInteger(sellableStock, QUANTITY_SCALE);

  const unavailableStock = fromScaledInteger(
    physicalInteger - sellableInteger,
    QUANTITY_SCALE,
  );

  const physicalInventoryValue = calculateInventoryValue(batches);

  const sellableInventoryValue = calculateInventoryValue(sellableBatches);

  const reorderLevel = toScaledInteger(product.reorderLevel, QUANTITY_SCALE);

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
          batch.isExpired && isPositiveQuantity(batch.remainingQuantity),
      ).length,

      expiringSoonBatchCount: batches.filter((batch) => batch.isExpiringSoon)
        .length,

      isLowStock: product.isActive && sellableInteger <= reorderLevel,

      physicalInventoryValue: roundInventoryValue(physicalInventoryValue),

      sellableInventoryValue: roundInventoryValue(sellableInventoryValue),
    },
  };
};

// --------------------------------------------------
// EXISTING INVENTORY ENDPOINTS
// --------------------------------------------------

export const getAllInventory = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  return products.map((product) => buildProductInventory(product, today));
};

export const getInventoryByProductId = async (productId) => {
  const product = await inventoryRepository.findInventoryProductById(productId);

  if (!product) return null;

  return buildProductInventory(product, getBusinessDate());
};

export const getInventoryBatchesByProductId = async (productId) => {
  const product = await inventoryRepository.findInventoryProductById(productId);

  if (!product) return null;

  const today = getBusinessDate();

  const productCanSell = product.isActive && hasActiveSellableUnit(product);

  return product.batches.map((batch) => {
    const expired = isExpiredBatch(batch, today);
    const expiryDate = getDateKey(batch.expiryDate);

    return {
      ...batch,
      isExpired: expired,

      isSellable: productCanSell && isSellableBatch(batch, today),

      isExpiringSoon:
        batch.status === "ACTIVE" &&
        !expired &&
        expiryDate !== null &&
        expiryDate >= today &&
        expiryDate <= addDaysToDateKey(today, EXPIRING_SOON_DAYS) &&
        isPositiveQuantity(batch.remainingQuantity),
    };
  });
};


export const getInventorySummary = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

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

  const lowStockProducts = activeProducts.filter((product) => {
    const reorderLevel = toScaledInteger(
      product.reorderLevel,
      QUANTITY_SCALE,
    );

    return (
      reorderLevel > 0n &&
      product.inventory.isLowStock
    );
  });

  return {
    asOfDate: today,

    totalProducts: inventories.length,
    activeProducts: activeProducts.length,
    inactiveProducts: inventories.length - activeProducts.length,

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

    lowStockProducts: lowStockProducts.length,

    physicalInventoryValue: roundInventoryValue(
      calculateInventoryValue(allBatches),
    ),

    sellableInventoryValue: roundInventoryValue(
      calculateInventoryValue(sellableBatches),
    ),
  };
};


// --------------------------------------------------
// INVENTORY VALUATION
// --------------------------------------------------

export const getInventoryValuation = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  const categories = {
    sellable: [],
    expired: [],
    quarantined: [],
    recalled: [],
    otherUnavailable: [],
  };

  const productIds = Object.fromEntries(
    Object.keys(categories).map((key) => [key, new Set()]),
  );

  let totalBatchCount = 0;
  let stockedBatchCount = 0;

  for (const product of products) {
    for (const batch of product.batches) {
      totalBatchCount++;

      if (!isPositiveQuantity(batch.remainingQuantity)) {
        continue;
      }

      stockedBatchCount++;

      const category = getInventoryCategory(batch, product, today);

      categories[category].push(batch);
      productIds[category].add(product.id);
    }
  }

  const summarize = (batches, ids) => ({
    batchCount: batches.length,
    productCount: ids.size,
    inventoryValue: roundInventoryValue(calculateInventoryValue(batches)),
  });

  const allStockedBatches = Object.values(categories).flat();

  return {
    asOfDate: today,
    currency: "ETB",
    totalProducts: products.length,
    totalBatchCount,
    stockedBatchCount,

    physicalInventoryValue: roundInventoryValue(
      calculateInventoryValue(allStockedBatches),
    ),

    sellableInventoryValue: summarize(categories.sellable, productIds.sellable)
      .inventoryValue,

    breakdown: {
      sellable: summarize(categories.sellable, productIds.sellable),
      expired: summarize(categories.expired, productIds.expired),
      quarantined: summarize(categories.quarantined, productIds.quarantined),
      recalled: summarize(categories.recalled, productIds.recalled),
      otherUnavailable: summarize(
        categories.otherUnavailable,
        productIds.otherUnavailable,
      ),
    },
  };
};

export const getInventoryValuationByProduct = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  return products.map((product) => {
    const inventory = buildProductInventory(product, today);

    return {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      category: product.category,
      isActive: product.isActive,

      batchCount: product.batches.length,

      physicalStock: inventory.inventory.physicalStock,
      sellableStock: inventory.inventory.sellableStock,

      physicalInventoryValue: inventory.inventory.physicalInventoryValue,

      sellableInventoryValue: inventory.inventory.sellableInventoryValue,
    };
  });
};

export const getInventoryValuationByCategory = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const groups = new Map();

  for (const product of products) {
    const categoryId = product.category?.id ?? "UNCATEGORIZED";
    const categoryName = product.category?.name ?? "Uncategorized";

    if (!groups.has(categoryId)) {
      groups.set(categoryId, {
        categoryId: categoryId === "UNCATEGORIZED" ? null : categoryId,
        categoryName,
        productIds: new Set(),
        batches: [],
      });
    }

    const group = groups.get(categoryId);

    group.productIds.add(product.id);

    for (const batch of product.batches) {
      if (isPositiveQuantity(batch.remainingQuantity)) {
        group.batches.push(batch);
      }
    }
  }

  return [...groups.values()]
    .map((group) => ({
      categoryId: group.categoryId,
      categoryName: group.categoryName,
      productCount: group.productIds.size,
      batchCount: group.batches.length,
      inventoryValue: roundInventoryValue(
        calculateInventoryValue(group.batches),
      ),
    }))
    .sort((a, b) => a.categoryName.localeCompare(b.categoryName));
};

export const getInventoryValuationByBatch = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();
  const result = [];

  for (const product of products) {
    for (const batch of product.batches) {
      const category = getInventoryCategory(batch, product, today);

      const value = calculateInventoryValue([batch]);

      result.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,

        batchId: batch.id,
        batchNumber: batch.batchNumber,
        status: batch.status,
        expiryDate: getDateKey(batch.expiryDate),

        remainingQuantity: batch.remainingQuantity,
        purchasePrice: batch.purchasePrice,

        inventoryCategory: category,

        inventoryValue: roundInventoryValue(value),
      });
    }
  }

  return result;
};

// --------------------------------------------------
// LOW STOCK REPORT
// --------------------------------------------------

export const getLowStockReport = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  return products
    .map((product) => buildProductInventory(product, today))
    .filter((product) => {
      const reorderLevel = toScaledInteger(
        product.reorderLevel,
        QUANTITY_SCALE,
      );

      return (
        product.isActive && reorderLevel > 0n && product.inventory.isLowStock
      );
    })
    .map((product) => {
      const reorderLevel = toScaledInteger(
        product.reorderLevel,
        QUANTITY_SCALE,
      );

      const sellableStock = toScaledInteger(
        product.inventory.sellableStock,
        QUANTITY_SCALE,
      );

      return {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        category: product.category,
        reorderLevel: product.reorderLevel,

        sellableStock: product.inventory.sellableStock,

        shortage: fromScaledInteger(
          reorderLevel - sellableStock,
          QUANTITY_SCALE,
        ),

        isBelowReorderLevel: sellableStock < reorderLevel,
      };
    })
    .sort((a, b) => {
      const aQuantity = toScaledInteger(a.sellableStock, QUANTITY_SCALE);

      const bQuantity = toScaledInteger(b.sellableStock, QUANTITY_SCALE);

      return aQuantity < bQuantity ? -1 : aQuantity > bQuantity ? 1 : 0;
    });
};

// --------------------------------------------------
// EXPIRY REPORT
// --------------------------------------------------

export const getExpiryReport = async (query = {}) => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  const expiringSoonDate = addDaysToDateKey(today, EXPIRING_SOON_DAYS);

  const status = query.status ?? "ALL";

  if (!["ALL", "EXPIRED", "EXPIRING_SOON"].includes(status)) {
    throw new AppError("status must be ALL, EXPIRED, or EXPIRING_SOON.", 400);
  }

  const batches = [];

  for (const product of products) {
    for (const batch of product.batches) {
      if (!isPositiveQuantity(batch.remainingQuantity)) {
        continue;
      }

      const expiryDate = getDateKey(batch.expiryDate);

      if (!expiryDate) continue;

      const expired = batch.status === "EXPIRED" || expiryDate < today;

      const expiringSoon =
        batch.status === "ACTIVE" &&
        !expired &&
        expiryDate >= today &&
        expiryDate <= expiringSoonDate;

      // Recalled and quarantined stock is not part of
      // the ordinary expiry warning report.
      if (batch.status !== "ACTIVE" && batch.status !== "EXPIRED") {
        continue;
      }

      if (status === "EXPIRED" && !expired) continue;

      if (status === "EXPIRING_SOON" && !expiringSoon) {
        continue;
      }

      if (status === "ALL" && !expired && !expiringSoon) {
        continue;
      }

      batches.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,

        batchId: batch.id,
        batchNumber: batch.batchNumber,
        batchStatus: batch.status,
        expiryDate,

        remainingQuantity: batch.remainingQuantity,
        purchasePrice: batch.purchasePrice,

        inventoryValue: roundInventoryValue(calculateInventoryValue([batch])),

        daysUntilExpiry: Math.floor(
          (Date.parse(`${expiryDate}T00:00:00Z`) -
            Date.parse(`${today}T00:00:00Z`)) /
            86400000,
        ),

        expiryStatus: expired ? "EXPIRED" : "EXPIRING_SOON",
      });
    }
  }

  return batches.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);
};

// --------------------------------------------------
// QUARANTINED STOCK REPORT
// --------------------------------------------------

export const getQuarantinedStockReport = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();

  const result = [];

  for (const product of products) {
    for (const batch of product.batches) {
      if (
        batch.status !== "QUARANTINED" ||
        !isPositiveQuantity(batch.remainingQuantity)
      ) {
        continue;
      }

      result.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,

        batchId: batch.id,
        batchNumber: batch.batchNumber,

        remainingQuantity: batch.remainingQuantity,
        purchasePrice: batch.purchasePrice,
        expiryDate: getDateKey(batch.expiryDate),

        inventoryValue: roundInventoryValue(calculateInventoryValue([batch])),
      });
    }
  }

  return result;
};

// --------------------------------------------------
// STOCK MOVEMENT REPORTS
// --------------------------------------------------

export const getAllStockMovements = async () => {
  return inventoryRepository.findAllStockMovements();
};

const buildStockMovementWhere = (query = {}) => {
  const fromDate = query.fromDate ?? query.from;
  const toDate = query.toDate ?? query.to;

  return {
    ...buildDateWhere(fromDate, toDate, "occurredAt"),
    ...(query.productId ? { productId: query.productId } : {}),
    ...(query.movementType ? { movementType: query.movementType } : {}),
    ...(query.referenceType ? { referenceType: query.referenceType } : {}),
    ...(query.createdById ? { createdById: query.createdById } : {}),
  };
};

export const getStockMovementReport = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const where = buildStockMovementWhere(query);

  const result = await inventoryRepository.findStockMovements({
    where,
    skip,
    take,
  });

  return {
    ...result,
    pagination: buildPaginationResult(page, limit, result.total),
  };
};

export const getStockMovementSummary = async (query = {}) => {
  const fromDate = query.fromDate ?? query.from ?? null;
  const toDate = query.toDate ?? query.to ?? null;

  const where = buildStockMovementWhere(query);
  const groups = await inventoryRepository.groupStockMovementsByType(where);

  return {
    fromDate,
    toDate,
    totalMovements: groups.reduce(
      (sum, group) => sum + group._count._all,
      0,
    ),
    byMovementType: groups.map((group) => ({
      movementType: group.movementType,
      movementCount: group._count._all,
      netQuantityDelta: group._sum.quantityDelta?.toString() ?? "0",
    })),
  };
};
// --------------------------------------------------
// STOCK ADJUSTMENT REPORT
// --------------------------------------------------

export const getStockAdjustmentReport = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const where = {
    ...buildDateWhere(query.fromDate, query.toDate, "postedAt"),

    ...(query.status ? { status: query.status } : {}),

    ...(query.createdById ? { createdById: query.createdById } : {}),

    ...(query.postedById ? { postedById: query.postedById } : {}),
  };

  const result = await inventoryRepository.findStockAdjustments({
    where,
    skip,
    take,
  });

  return {
    ...result,
    pagination: buildPaginationResult(page, limit, result.total),
  };
};

// --------------------------------------------------
// STOCK WRITE-OFF REPORT
// --------------------------------------------------

export const getStockWriteOffReport = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const where = {
    ...buildDateWhere(query.fromDate, query.toDate, "postedAt"),

    ...(query.status ? { status: query.status } : {}),

    ...(query.createdById ? { createdById: query.createdById } : {}),

    ...(query.postedById ? { postedById: query.postedById } : {}),
  };

  const result = await inventoryRepository.findStockWriteOffs({
    where,
    skip,
    take,
  });

  return {
    ...result,
    pagination: buildPaginationResult(page, limit, result.total),
  };
};

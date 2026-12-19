
import AppError from "../../utils/appError.js";
import * as inventoryRepository from "./inventory.repository.js";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";
const EXPIRING_SOON_MONTHS = 3;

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
    BigInt(integerPart) * getPowerOfTen(scale) +
    BigInt(paddedFraction || "0");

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

const addMonthsToDateKey = (dateKey, months) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const targetMonthIndex = month - 1 + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const targetMonth = targetMonthIndex % 12;

  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();

  const targetDay = Math.min(day, lastDayOfTargetMonth);

  return [
    targetYear,
    String(targetMonth + 1).padStart(2, "0"),
    String(targetDay).padStart(2, "0"),
  ].join("-");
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

  const nextDay = to
    ? new Date(to.getTime() + 24 * 60 * 60 * 1000)
    : undefined;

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

// Used when records must first be calculated in memory
// before they can be filtered and paginated.
const paginateArray = (items, page, limit) => {
  const total = items.length;
  const skip = (page - 1) * limit;

  return {
    items: items.slice(skip, skip + limit),
    pagination: buildPaginationResult(page, limit, total),
  };
};

// --------------------------------------------------
// INVENTORY STATUS HELPERS
// --------------------------------------------------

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
  const expiringSoonDate = addMonthsToDateKey(
    today,
    EXPIRING_SOON_MONTHS,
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

  const physicalStock = sumQuantities(
    batches.map((batch) => batch.remainingQuantity),
  );

  const sellableBatches = batches.filter(
    (batch) => batch.isSellable,
  );

  const sellableStock = sumQuantities(
    sellableBatches.map((batch) => batch.remainingQuantity),
  );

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

  const physicalInventoryValue = calculateInventoryValue(batches);
  const sellableInventoryValue = calculateInventoryValue(sellableBatches);

  const reorderLevel = toScaledInteger(
    product.reorderLevel,
    QUANTITY_SCALE,
  );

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

      isLowStock: product.isActive && sellableInteger <= reorderLevel,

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
// EXISTING INVENTORY ENDPOINTS
// --------------------------------------------------

export const getAllInventory = async () => {
  const products = await inventoryRepository.findAllInventoryProducts();
  const today = getBusinessDate();

  return products.map((product) =>
    buildProductInventory(product, today),
  );
};

export const getInventoryByProductId = async (productId) => {
  const product =
    await inventoryRepository.findInventoryProductById(productId);

  if (!product) return null;

  return buildProductInventory(product, getBusinessDate());
};

export const getInventoryBatchesByProductId = async (productId) => {
  const product =
    await inventoryRepository.findInventoryProductById(productId);

  if (!product) return null;

  const today = getBusinessDate();
  const productCanSell =
    product.isActive && hasActiveSellableUnit(product);

  const expiringSoonDate = addMonthsToDateKey(
    today,
    EXPIRING_SOON_MONTHS,
  );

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
        expiryDate <= expiringSoonDate &&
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

    return reorderLevel > 0n && product.inventory.isLowStock;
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
    Object.keys(categories).map((key) => [
      key,
      new Set(),
    ]),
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

      const category = getInventoryCategory(
        batch,
        product,
        today,
      );

      categories[category].push(batch);
      productIds[category].add(product.id);
    }
  }

  const summarize = (batches, ids) => ({
    batchCount: batches.length,
    productCount: ids.size,
    inventoryValue: roundInventoryValue(
      calculateInventoryValue(batches),
    ),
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

    sellableInventoryValue: summarize(
      categories.sellable,
      productIds.sellable,
    ).inventoryValue,

    breakdown: {
      sellable: summarize(
        categories.sellable,
        productIds.sellable,
      ),

      expired: summarize(
        categories.expired,
        productIds.expired,
      ),

      quarantined: summarize(
        categories.quarantined,
        productIds.quarantined,
      ),

      recalled: summarize(
        categories.recalled,
        productIds.recalled,
      ),

      otherUnavailable: summarize(
        categories.otherUnavailable,
        productIds.otherUnavailable,
      ),
    },
  };
};

// --------------------------------------------------
// INVENTORY VALUATION BY PRODUCT
// --------------------------------------------------

export const getInventoryValuationByProduct = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const search =
    typeof query.search === "string"
      ? query.search.trim()
      : "";

  const where = search
    ? {
        OR: [
          {
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            sku: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            category: {
              is: {
                name: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
          },
        ],
      }
    : {};

  const { products, total } =
    await inventoryRepository.findInventoryValuationProducts({
      where,
      skip,
      take,
    });

  const today = getBusinessDate();

  const result = products.map((product) => {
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

      physicalInventoryValue:
        inventory.inventory.physicalInventoryValue,

      sellableInventoryValue:
        inventory.inventory.sellableInventoryValue,
    };
  });

  return {
    products: result,
    pagination: buildPaginationResult(page, limit, total),
  };
};

// --------------------------------------------------
// INVENTORY VALUATION BY CATEGORY
// --------------------------------------------------

export const getInventoryValuationByCategory = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const search =
    typeof query.search === "string"
      ? query.search.trim().toLowerCase()
      : "";

  const [categories, products] = await Promise.all([
    inventoryRepository.findAllInventoryCategories(),
    inventoryRepository.findAllInventoryProducts(),
  ]);

  const groups = new Map();

  for (const category of categories) {
    groups.set(category.id, {
      categoryId: category.id,
      categoryName: category.name,
      isActive: category.isActive,
      productProfile: category.productProfile,
      productIds: new Set(),
      batches: [],
    });
  }

  for (const product of products) {
    const categoryId = product.category?.id ?? "UNCATEGORIZED";

    if (!groups.has(categoryId)) {
      groups.set(categoryId, {
        categoryId: product.category?.id ?? null,
        categoryName: product.category?.name ?? "Uncategorized",
        isActive: null,
        productProfile: product.category?.productProfile ?? null,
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

  let result = [...groups.values()]
    .map((group) => ({
      categoryId: group.categoryId,
      categoryName: group.categoryName,
      isActive: group.isActive,
      productProfile: group.productProfile,

      productCount: group.productIds.size,
      batchCount: group.batches.length,

      inventoryValue: roundInventoryValue(
        calculateInventoryValue(group.batches),
      ),
    }))
    .sort((a, b) =>
      a.categoryName.localeCompare(b.categoryName),
    );

  if (search) {
    result = result.filter((category) =>
      category.categoryName.toLowerCase().includes(search),
    );
  }

  const total = result.length;

  return {
    categories: result.slice(skip, skip + take),
    pagination: buildPaginationResult(page, limit, total),
  };
};

// --------------------------------------------------
// INVENTORY VALUATION BY BATCH
// --------------------------------------------------

export const getInventoryValuationByBatch = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const search =
    typeof query.search === "string"
      ? query.search.trim()
      : "";

  const searchConditions = search
    ? [
        {
          product: {
            is: {
              name: {
                contains: search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          product: {
            is: {
              sku: {
                contains: search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          batchNumber: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          product: {
            is: {
              category: {
                is: {
                  name: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              },
            },
          },
        },
      ]
    : [];

  const validBatchStatuses = [
    "ACTIVE",
    "EXPIRED",
    "RECALLED",
    "QUARANTINED",
  ];

  if (validBatchStatuses.includes(search.toUpperCase())) {
    searchConditions.push({
      status: search.toUpperCase(),
    });
  }

  const where = search ? { OR: searchConditions } : {};

  const { batches, total } =
    await inventoryRepository.findInventoryValuationBatches({
      where,
      skip,
      take,
    });

  const today = getBusinessDate();

  const result = batches.map((batch) => {
    const inventoryCategory = getInventoryCategory(
      batch,
      batch.product,
      today,
    );

    return {
      productId: batch.productId,
      productName: batch.product.name,
      sku: batch.product.sku,
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      status: batch.status,
      expiryDate: getDateKey(batch.expiryDate),
      remainingQuantity: batch.remainingQuantity,
      purchasePrice: batch.purchasePrice,
      inventoryCategory,
      inventoryValue: roundInventoryValue(
        calculateInventoryValue([batch]),
      ),
    };
  });

  return {
    batches: result,
    pagination: buildPaginationResult(page, limit, total),
  };
};

// --------------------------------------------------
// LOW STOCK REPORT
// --------------------------------------------------

export const getLowStockReport = async (query = {}) => {
  const { page, limit } = getPagination(query);

  const products = await inventoryRepository.findAllInventoryProducts();
  const today = getBusinessDate();

  const search =
    typeof query.search === "string"
      ? query.search.trim().toLowerCase()
      : "";

  const selectedCategory =
    typeof query.category === "string"
      ? query.category.trim().toLowerCase()
      : "";

  const allLowStockProducts = products
    .map((product) => buildProductInventory(product, today))
    .filter((product) => {
      const reorderLevel = toScaledInteger(
        product.reorderLevel,
        QUANTITY_SCALE,
      );

      return (
        product.isActive &&
        reorderLevel > 0n &&
        product.inventory.isLowStock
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
      const aQuantity = toScaledInteger(
        a.sellableStock,
        QUANTITY_SCALE,
      );

      const bQuantity = toScaledInteger(
        b.sellableStock,
        QUANTITY_SCALE,
      );

      return aQuantity < bQuantity
        ? -1
        : aQuantity > bQuantity
          ? 1
          : 0;
    });

  // Search and category filtering happen before pagination.
  const filteredProducts = allLowStockProducts.filter((product) => {
    const matchesSearch =
      !search ||
      product.name?.toLowerCase().includes(search) ||
      product.sku?.toLowerCase().includes(search) ||
      product.category?.name?.toLowerCase().includes(search);

    const matchesCategory =
      !selectedCategory ||
      selectedCategory === "all" ||
      product.category?.name?.toLowerCase() === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const { items, pagination } = paginateArray(
    filteredProducts,
    page,
    limit,
  );

  // Summary and categories describe the complete low-stock report,
  // not only the currently displayed page.
  const summary = {
    totalProducts: allLowStockProducts.length,

    zeroStockCount: allLowStockProducts.filter(
      (product) =>
        toScaledInteger(product.sellableStock, QUANTITY_SCALE) === 0n,
    ).length,

    totalShortage: sumQuantities(
      allLowStockProducts.map((product) => product.shortage),
    ),
  };

  const categories = [
    ...new Set(
      allLowStockProducts
        .map((product) => product.category?.name)
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b));

  return {
    products: items,
    pagination,
    summary,
    categories,
  };
};

// --------------------------------------------------
// EXPIRY REPORT
// --------------------------------------------------

export const getExpiryReport = async (query = {}) => {
  const { page, limit } = getPagination(query);

  const products = await inventoryRepository.findAllInventoryProducts();

  const today = getBusinessDate();

  const expiringSoonDate = addMonthsToDateKey(
    today,
    EXPIRING_SOON_MONTHS,
  );

  const status = query.status ?? "ALL";

  if (!["ALL", "EXPIRED", "EXPIRING_SOON"].includes(status)) {
    throw new AppError(
      "status must be ALL, EXPIRED, or EXPIRING_SOON.",
      400,
    );
  }

  const search =
    typeof query.search === "string"
      ? query.search.trim().toLowerCase()
      : "";

  const batches = [];

  for (const product of products) {
    for (const batch of product.batches) {
      if (!isPositiveQuantity(batch.remainingQuantity)) {
        continue;
      }

      const expiryDate = getDateKey(batch.expiryDate);

      if (!expiryDate) continue;

      const expired =
        batch.status === "EXPIRED" || expiryDate < today;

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

        inventoryValue: roundInventoryValue(
          calculateInventoryValue([batch]),
        ),

        daysUntilExpiry: Math.floor(
          (Date.parse(`${expiryDate}T00:00:00Z`) -
            Date.parse(`${today}T00:00:00Z`)) /
            86400000,
        ),

        expiryStatus: expired ? "EXPIRED" : "EXPIRING_SOON",
      });
    }
  }

  const filteredBatches = batches
    .filter((batch) => {
      if (!search) return true;

      return (
        batch.productName?.toLowerCase().includes(search) ||
        batch.sku?.toLowerCase().includes(search) ||
        batch.batchNumber?.toLowerCase().includes(search)
      );
    })
    .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  const { items, pagination } = paginateArray(
    filteredBatches,
    page,
    limit,
  );

  return {
    batches: items,
    pagination,
  };
};

// --------------------------------------------------
// QUARANTINED STOCK REPORT
// --------------------------------------------------

export const getQuarantinedStockReport = async (query = {}) => {
  const { page, limit } = getPagination(query);

  const products = await inventoryRepository.findAllInventoryProducts();

  const search =
    typeof query.search === "string"
      ? query.search.trim().toLowerCase()
      : "";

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

        inventoryValue: roundInventoryValue(
          calculateInventoryValue([batch]),
        ),
      });
    }
  }

  const filteredResults = result.filter((batch) => {
    if (!search) return true;

    return (
      batch.productName?.toLowerCase().includes(search) ||
      batch.sku?.toLowerCase().includes(search) ||
      batch.batchNumber?.toLowerCase().includes(search)
    );
  });

  const { items, pagination } = paginateArray(
    filteredResults,
    page,
    limit,
  );

  return {
    batches: items,
    pagination,
  };
};

// --------------------------------------------------
// STOCK MOVEMENT REPORTS
// --------------------------------------------------

// --------------------------------------------------
// STOCK MOVEMENT REPORTS
// --------------------------------------------------

const buildStockMovementWhere = (query = {}) => {
  const fromDate = query.fromDate ?? query.from;
  const toDate = query.toDate ?? query.to;

  const movementType =
    typeof query.movementType === "string"
      ? query.movementType.trim().toUpperCase()
      : "";

  const search =
    typeof query.search === "string"
      ? query.search.trim()
      : "";

  const searchConditions = search
    ? [
        {
          product: {
            is: {
              name: {
                contains: search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          product: {
            is: {
              sku: {
                contains: search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          productBatch: {
            is: {
              batchNumber: {
                contains: search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          createdBy: {
            is: {
              username: {
                contains: search,
                mode: "insensitive",
              },
            },
          },
        },
      ]
    : [];

  return {
    ...buildDateWhere(fromDate, toDate, "occurredAt"),

    ...(query.productId
      ? { productId: query.productId }
      : {}),

    ...(movementType && movementType !== "ALL"
      ? { movementType }
      : {}),

    ...(query.referenceType
      ? { referenceType: query.referenceType }
      : {}),

    ...(query.createdById
      ? { createdById: query.createdById }
      : {}),

    ...(searchConditions.length > 0
      ? { OR: searchConditions }
      : {}),
  };
};

// Paginated stock movement list.
export const getAllStockMovements = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const where = buildStockMovementWhere(query);

  const [result, counts] = await Promise.all([
    inventoryRepository.findStockMovements({
      where,
      skip,
      take,
    }),

    inventoryRepository.getStockMovementDirectionCounts(where),
  ]);

  return {
    movements: result.movements,

    pagination: buildPaginationResult(
      page,
      limit,
      result.total,
    ),

    summary: {
      totalMovements: result.total,
      positiveMovements: counts.positiveMovements,
      negativeMovements: counts.negativeMovements,
    },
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

  const groups =
    await inventoryRepository.groupStockMovementsByType(where);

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
      netQuantityDelta:
        group._sum.quantityDelta?.toString() ?? "0",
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

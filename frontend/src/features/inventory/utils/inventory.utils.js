
 // ==================================================
 // BATCH STATUSES
 // ==================================================

export const BATCH_STATUSES = {
  ACTIVE: "ACTIVE",
  EXPIRED: "EXPIRED",
  RECALLED: "RECALLED",
  QUARANTINED: "QUARANTINED",
};

export const BATCH_STATUS_FILTERS = [
  { value: "ALL", label: "All batches" },
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "RECALLED", label: "Recalled" },
  { value: "QUARANTINED", label: "Quarantined" },
];

export const formatBatchStatus = (status) => {
  if (!status) return "Unknown";

  const labels = {
    ACTIVE: "Active",
    EXPIRED: "Expired",
    RECALLED: "Recalled",
    QUARANTINED: "Quarantined",
  };

  return labels[status] || status;
};

export const isBatchActive = (batch) =>
  batch?.status === BATCH_STATUSES.ACTIVE;

export const isBatchExpired = (batch) =>
  batch?.isExpired === true || batch?.status === BATCH_STATUSES.EXPIRED;

export const isBatchSellable = (batch) =>
  batch?.isSellable === true;

export const isBatchExpiringSoon = (batch) =>
  batch?.isExpiringSoon === true;

// ==================================================
// STOCK MOVEMENT TYPES
// ==================================================

export const STOCK_MOVEMENT_TYPES = {
  STOCK_RECEIVED: "STOCK_RECEIVED",
  OPENING_BALANCE: "OPENING_BALANCE",
  SALE: "SALE",
  SALE_RETURN: "SALE_RETURN",
  ADJUSTMENT_IN: "ADJUSTMENT_IN",
  ADJUSTMENT_OUT: "ADJUSTMENT_OUT",
  WRITE_OFF: "WRITE_OFF",
};

export const STOCK_MOVEMENT_FILTERS = [
  { value: "ALL", label: "All movements" },
  { value: "STOCK_RECEIVED", label: "Stock received" },
  { value: "OPENING_BALANCE", label: "Opening balance" },
  { value: "SALE", label: "Sale" },
  { value: "SALE_RETURN", label: "Sale return" },
  { value: "ADJUSTMENT_IN", label: "Adjustment in" },
  { value: "ADJUSTMENT_OUT", label: "Adjustment out" },
  { value: "WRITE_OFF", label: "Write-off" },
];

const MOVEMENT_LABELS = {
  STOCK_RECEIVED: "Stock received",
  OPENING_BALANCE: "Opening balance",
  SALE: "Sale",
  SALE_RETURN: "Sale return",
  ADJUSTMENT_IN: "Adjustment in",
  ADJUSTMENT_OUT: "Adjustment out",
  WRITE_OFF: "Write-off",
};

export const formatMovementType = (type) =>
  MOVEMENT_LABELS[type] || type || "Unknown";

// ==================================================
// FORMATTING
// ==================================================

export const formatCurrency = (value, currency = "ETB") => {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "—";

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatQuantity = (value) => {
  const quantity = Number(value);

  if (!Number.isFinite(quantity)) return "—";

  return new Intl.NumberFormat("en-ET", {
    maximumFractionDigits: 3,
  }).format(quantity);
};

export const formatInventoryDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
};

export const formatInventoryDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

// ==================================================
// INVENTORY HELPERS
// ==================================================

export const getPhysicalStock = (product) =>
  Number(product?.inventory?.physicalStock ?? 0);

export const getSellableStock = (product) =>
  Number(product?.inventory?.sellableStock ?? 0);

export const getUnavailableStock = (product) =>
  Number(product?.inventory?.unavailableStock ?? 0);

export const getInventoryProductName = (product) =>
  product?.name || "Unknown product";

export const getInventorySku = (product) =>
  product?.sku || "—";

export const getInventoryBatchCount = (product) =>
  Number(product?.inventory?.totalBatchCount ?? 0);

export const getBatchNumber = (batch) =>
  batch?.batchNumber || "—";

export const getBatchQuantity = (batch) =>
  Number(batch?.remainingQuantity ?? 0);

export const getBatchPurchasePrice = (batch) =>
  Number(batch?.purchasePrice ?? 0);

export const getBatchExpiryDate = (batch) =>
  batch?.expiryDate || null;

// ==================================================
// INVENTORY STATUS
// ==================================================

export const isInventoryLowStock = (product) =>
  product?.inventory?.isLowStock === true;

export const isProductInventorySellable = (product) =>
  product?.isActive === true &&
  getSellableStock(product) > 0;

export const formatInventoryStatus = (product) => {
  if (!product?.isActive) return "Inactive";

  if (isInventoryLowStock(product)) return "Low stock";

  return "In stock";
};

// ==================================================
// EXPIRY
// ==================================================

export const getDaysUntilExpiry = (expiryDate) => {
  if (!expiryDate) return null;

  const expiry = new Date(expiryDate);

  if (Number.isNaN(expiry.getTime())) return null;

  const today = new Date();

  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);

  return Math.round(
    (expiry.getTime() - today.getTime()) / 86400000,
  );
};

export const getExpiryLabel = (batch) => {
  if (batch?.isExpired) return "Expired";

  if (batch?.isExpiringSoon) return "Expiring soon";

  if (!batch?.expiryDate) return "No expiry date";

  return "Good";
};

// ==================================================
// SEARCH AND FILTER
// ==================================================

export const filterInventory = (products = [], search = "") => {
  const normalizedSearch = search.trim().toLowerCase();

  if (!normalizedSearch) return products;

  return products.filter((product) => {
    const searchableText = [
      product?.name,
      product?.sku,
      product?.barcode,
      product?.category?.name,
      product?.subcategory?.name,
      product?.brand?.name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchableText.includes(normalizedSearch);
  });
};

export const filterBatches = (
  batches = [],
  search = "",
  status = "ALL",
) => {
  const normalizedSearch = search.trim().toLowerCase();

  return batches.filter((batch) => {
    const matchesStatus =
      status === "ALL" || batch?.status === status;

    const searchableText = [
      batch?.batchNumber,
      batch?.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return (
      matchesStatus &&
      (!normalizedSearch || searchableText.includes(normalizedSearch))
    );
  });
};

// ==================================================
// INVENTORY SUMMARY
// ==================================================

export const getInventoryListSummary = (products = []) =>
  products.reduce(
    (summary, product) => {
      summary.totalProducts += 1;

      if (product?.isActive) {
        summary.activeProducts += 1;
      } else {
        summary.inactiveProducts += 1;
      }

      summary.physicalStock += getPhysicalStock(product);
      summary.sellableStock += getSellableStock(product);

      summary.lowStockProducts += isInventoryLowStock(product)
        ? 1
        : 0;

      summary.totalBatches += getInventoryBatchCount(product);

      return summary;
    },
    {
      totalProducts: 0,
      activeProducts: 0,
      inactiveProducts: 0,
      physicalStock: 0,
      sellableStock: 0,
      lowStockProducts: 0,
      totalBatches: 0,
    },
  );

// ==================================================
// ERROR HANDLING
// ==================================================

export const getInventoryErrorMessage = (error) =>
  error?.message || "Unable to complete this operation.";

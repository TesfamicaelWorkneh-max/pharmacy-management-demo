
import { apiRequest } from "@/services/api";

const BASE_URL = "/api/inventory";
const ADJUSTMENT_URL = "/api/stock/adjustments";
const QUARANTINE_URL = "/api/stock/quarantine";
const WRITE_OFF_URL = "/api/stock/write-offs";

// ==================================================
// QUERY HELPERS
// ==================================================

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (
          item !== undefined &&
          item !== null &&
          item !== ""
        ) {
          searchParams.append(key, String(item));
        }
      });

      return;
    }

    searchParams.append(key, String(value));
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
};

// ==================================================
// INVENTORY
// ==================================================

export const getAllInventory = (signal) => {
  return apiRequest(BASE_URL, { signal });
};

export const getInventorySummary = (signal) => {
  return apiRequest(`${BASE_URL}/summary`, { signal });
};

export const getInventoryByProductId = (productId, signal) => {
  if (!productId) {
    throw new Error("Product ID is required.");
  }

  return apiRequest(`${BASE_URL}/${productId}`, { signal });
};

export const getInventoryBatchesByProductId = (
  productId,
  signal,
) => {
  if (!productId) {
    throw new Error("Product ID is required.");
  }

  return apiRequest(`${BASE_URL}/${productId}/batches`, {
    signal,
  });
};

// ==================================================
// INVENTORY VALUATION
// ==================================================

export const getInventoryValuation = (signal) => {
  return apiRequest(`${BASE_URL}/valuation`, { signal });
};

export const getInventoryValuationByProduct = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/valuation/products${buildQueryString(params)}`,
    { signal },
  );
};

export const getInventoryValuationByCategory = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/valuation/categories${buildQueryString(params)}`,
    { signal },
  );
};

export const getInventoryValuationByBatch = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/valuation/batches${buildQueryString(params)}`,
    { signal },
  );
};

// ==================================================
// OPERATIONAL REPORTS
// ==================================================

export const getLowStockReport = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/low-stock${buildQueryString(params)}`,
    { signal },
  );
};

export const getExpiryReport = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/expiry${buildQueryString(params)}`,
    { signal },
  );
};

// ==================================================
// STOCK MOVEMENTS
// ==================================================

export const getAllStockMovements = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/movements${buildQueryString(params)}`,
    { signal },
  );
};

export const getStockMovementReport = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/movements/report${buildQueryString(params)}`,
    { signal },
  );
};

export const getStockMovementSummary = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/movements/summary${buildQueryString(params)}`,
    { signal },
  );
};

// ==================================================
// STOCK ADJUSTMENT REPORT
// ==================================================

export const getStockAdjustmentReport = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/adjustments${buildQueryString(params)}`,
    { signal },
  );
};

// ==================================================
// STOCK ADJUSTMENT MANAGEMENT
// ==================================================

export const createStockAdjustment = (payload) => {
  return apiRequest(ADJUSTMENT_URL, {
    method: "POST",
    body: payload,
  });
};

export const getStockAdjustmentById = (
  adjustmentId,
  signal,
) => {
  if (!adjustmentId) {
    throw new Error("Adjustment ID is required.");
  }

  return apiRequest(`${ADJUSTMENT_URL}/${adjustmentId}`, {
    signal,
  });
};

export const updateStockAdjustment = (
  adjustmentId,
  payload,
) => {
  if (!adjustmentId) {
    throw new Error("Adjustment ID is required.");
  }

  return apiRequest(`${ADJUSTMENT_URL}/${adjustmentId}`, {
    method: "PATCH",
    body: payload,
  });
};

export const postStockAdjustment = (adjustmentId) => {
  if (!adjustmentId) {
    throw new Error("Adjustment ID is required.");
  }

  return apiRequest(
    `${ADJUSTMENT_URL}/${adjustmentId}/post`,
    {
      method: "POST",
    },
  );
};

// ==================================================
// STOCK WRITE-OFF REPORT
// ==================================================

export const getStockWriteOffReport = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${BASE_URL}/write-offs${buildQueryString(params)}`,
    { signal },
  );
};

// ==================================================
// STOCK WRITE-OFF MANAGEMENT
// ==================================================

export const createStockWriteOff = (payload) => {
  return apiRequest(WRITE_OFF_URL, {
    method: "POST",
    body: payload,
  });
};

export const getStockWriteOffById = (
  writeOffId,
  signal,
) => {
  if (!writeOffId) {
    throw new Error("Write-off ID is required.");
  }

  return apiRequest(`${WRITE_OFF_URL}/${writeOffId}`, {
    signal,
  });
};

export const updateStockWriteOff = (
  writeOffId,
  payload,
) => {
  if (!writeOffId) {
    throw new Error("Write-off ID is required.");
  }

  return apiRequest(`${WRITE_OFF_URL}/${writeOffId}`, {
    method: "PATCH",
    body: payload,
  });
};

export const postStockWriteOff = (writeOffId) => {
  if (!writeOffId) {
    throw new Error("Write-off ID is required.");
  }

  // The backend posting route uses PATCH.
  return apiRequest(
    `${WRITE_OFF_URL}/${writeOffId}/post`,
    {
      method: "PATCH",
    },
  );
};

// ==================================================
// QUARANTINE MANAGEMENT
// ==================================================

// GET /api/stock/quarantine
export const getQuarantinedStockReport = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${QUARANTINE_URL}${buildQueryString(params)}`,
    {
      method: "GET",
      signal,
    },
  );
};

// GET /api/stock/quarantine/:batchId
export const getQuarantineBatchById = (
  batchId,
  signal,
) => {
  if (!batchId) {
    throw new Error("A batch ID is required.");
  }

  return apiRequest(`${QUARANTINE_URL}/${batchId}`, {
    method: "GET",
    signal,
  });
};

// POST /api/stock/quarantine/:batchId
export const quarantineStockBatch = (
  batchId,
  payload,
) => {
  if (!batchId) {
    throw new Error("A batch ID is required.");
  }

  return apiRequest(`${QUARANTINE_URL}/${batchId}`, {
    method: "POST",
    body: payload,
  });
};

// PATCH /api/stock/quarantine/:batchId/release
export const releaseQuarantinedBatch = (
  batchId,
  payload,
) => {
  if (!batchId) {
    throw new Error("A batch ID is required.");
  }

  return apiRequest(`${QUARANTINE_URL}/${batchId}/release`, {
    method: "PATCH",
    body: payload,
  });
};

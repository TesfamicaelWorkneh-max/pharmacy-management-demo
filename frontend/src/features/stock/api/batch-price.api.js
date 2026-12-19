
import { apiRequest } from "@/services/api";

const BASE_URL = "/api/stock/prices/batches";

const extractData = (response) => response?.data ?? response;

// --------------------------------------------------
// GET CURRENT BATCH SELLING PRICES
// --------------------------------------------------

export const getBatchCurrentPrices = async (batchId, signal) => {
  if (!batchId) {
    throw new Error("Batch ID is required.");
  }

  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(batchId)}`,
    {
      method: "GET",
      signal,
    }
  );

  const data = extractData(response);

  if (!data?.batch || !Array.isArray(data.unitPrices)) {
    throw new Error("Invalid current batch prices response.");
  }

  return data;
};

// --------------------------------------------------
// UPDATE BATCH SELLING PRICES
// --------------------------------------------------

export const updateBatchPrices = async (batchId, payload) => {
  if (!batchId) {
    throw new Error("Batch ID is required.");
  }

  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(batchId)}`,
    {
      method: "PATCH",
      body: payload,
    }
  );

  return extractData(response);
};

// --------------------------------------------------
// GET BATCH PRICE HISTORY
// --------------------------------------------------

export const getBatchPriceHistory = async (
  batchId,
  { page = 1, limit = 20 } = {},
  signal
) => {
  if (!batchId) {
    throw new Error("Batch ID is required.");
  }

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(batchId)}/history?${params}`,
    {
      method: "GET",
      signal,
    }
  );

  return extractData(response);
};

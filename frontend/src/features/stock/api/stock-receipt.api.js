import { apiRequest } from "@/services/api";

const BASE_URL = "/api/stock/receipts";

// --------------------------------------------------
// RESPONSE HELPERS
// --------------------------------------------------

const extractReceipt = (response) => {
  return response?.data?.receipt ?? response?.data;
};

const extractReceipts = (response) => {
  const receipts =
    response?.data?.receipts ??
    response?.data?.items ??
    response?.data;

  if (Array.isArray(receipts)) {
    return receipts;
  }

  if (Array.isArray(receipts?.receipts)) {
    return receipts.receipts;
  }

  throw new Error("Invalid stock receipts response from server.");
};

// --------------------------------------------------
// GET STOCK RECEIPTS
// --------------------------------------------------

export const getStockReceipts = async (params = {}, signal) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  const response = await apiRequest(
    `${BASE_URL}${query ? `?${query}` : ""}`,
    {
      method: "GET",
      signal,
    }
  );

  return extractReceipts(response);
};

// --------------------------------------------------
// GET SINGLE STOCK RECEIPT
// --------------------------------------------------

export const getStockReceiptById = async (receiptId, signal) => {
  if (!receiptId) {
    throw new Error("Receipt ID is required.");
  }

  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(receiptId)}`,
    {
      method: "GET",
      signal,
    }
  );

  const receipt = extractReceipt(response);

  if (!receipt || typeof receipt !== "object") {
    throw new Error("Invalid stock receipt response from server.");
  }

  return receipt;
};

// --------------------------------------------------
// CREATE STOCK RECEIPT
// --------------------------------------------------

export const createStockReceipt = async (data) => {
  const response = await apiRequest(BASE_URL, {
    method: "POST",
    body: data,
  });

  return extractReceipt(response);
};

// --------------------------------------------------
// UPDATE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const updateStockReceipt = async (receiptId, data) => {
  if (!receiptId) {
    throw new Error("Receipt ID is required.");
  }

  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(receiptId)}`,
    {
      method: "PATCH",
      body: data,
    }
  );

  return extractReceipt(response);
};

// --------------------------------------------------
// DELETE DRAFT STOCK RECEIPT
// --------------------------------------------------

export const deleteStockReceipt = async (receiptId) => {
  if (!receiptId) {
    throw new Error("Receipt ID is required.");
  }

  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(receiptId)}`,
    {
      method: "DELETE",
    }
  );

  return response?.data ?? response;
};

// --------------------------------------------------
// POST STOCK RECEIPT
// --------------------------------------------------

export const postStockReceipt = async (receiptId) => {
  if (!receiptId) {
    throw new Error("Receipt ID is required.");
  }

  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(receiptId)}/post`,
    {
      method: "POST",
    }
  );

  return extractReceipt(response);
};

import { apiRequest } from "@/services/api";

const RETURNS_URL = "/api/returns";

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

const requireId = (id, fieldName = "ID") => {
  if (!id) {
    throw new Error(`${fieldName} is required.`);
  }
};

// ==================================================
// SALES RETURNS
// ==================================================

export const getSaleReturns = (params = {}, signal) => {
  return apiRequest(
    `${RETURNS_URL}${buildQueryString(params)}`,
    { signal },
  );
};

export const getSaleReturnById = (returnId, signal) => {
  requireId(returnId, "Sales return ID");

  return apiRequest(`${RETURNS_URL}/${returnId}`, {
    signal,
  });
};

// ==================================================
// ELIGIBLE SALE ITEMS
// ==================================================

export const getEligibleReturnItems = (
  saleId,
  signal,
) => {
  requireId(saleId, "Sale ID");

  return apiRequest(
    `${RETURNS_URL}/sales/${saleId}/eligible-items`,
    { signal },
  );
};

// ==================================================
// CREATE RETURN
// ==================================================

export const createSaleReturn = (saleId, payload) => {
  requireId(saleId, "Sale ID");

  return apiRequest(
    `${RETURNS_URL}/sales/${saleId}`,
    {
      method: "POST",
      body: payload,
    },
  );
};

// ==================================================
// APPROVE RETURN
// ==================================================

export const approveSaleReturn = (
  returnId,
  payload,
) => {
  requireId(returnId, "Sales return ID");

  return apiRequest(
    `${RETURNS_URL}/${returnId}/approve`,
    {
      method: "POST",
      body: payload,
    },
  );
};

// ==================================================
// REJECT RETURN
// ==================================================

export const rejectSaleReturn = (
  returnId,
  payload,
) => {
  requireId(returnId, "Sales return ID");

  return apiRequest(
    `${RETURNS_URL}/${returnId}/reject`,
    {
      method: "POST",
      body: payload,
    },
  );
};

// ==================================================
// RECORD CUSTOMER REFUND
// ==================================================

export const recordSaleReturnRefund = (
  returnId,
  payload,
) => {
  requireId(returnId, "Sales return ID");

  return apiRequest(
    `${RETURNS_URL}/${returnId}/refunds`,
    {
      method: "POST",
      body: payload,
    },
  );
};

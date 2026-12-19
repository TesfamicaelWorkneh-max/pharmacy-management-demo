
import { apiRequest } from "@/services/api";

const PRODUCT_DEMAND_URL = "/api/product-requests";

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

    searchParams.append(key, String(value));
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
};

// ==================================================
// CREATE PRODUCT DEMAND
// ==================================================

export const createProductRequest = (payload) => {
  return apiRequest(PRODUCT_DEMAND_URL, {
    method: "POST",
    body: payload,
  });
};

// ==================================================
// PRODUCT DEMAND HISTORY
// MANAGER
// ==================================================

export const getProductRequests = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${PRODUCT_DEMAND_URL}${buildQueryString(params)}`,
    { signal },
  );
};

// ==================================================
// PRODUCT DEMAND ANALYTICS
// MANAGER
// ==================================================

export const getProductDemandAnalytics = (
  params = {},
  signal,
) => {
  return apiRequest(
    `${PRODUCT_DEMAND_URL}/analytics${buildQueryString(params)}`,
    { signal },
  );
};

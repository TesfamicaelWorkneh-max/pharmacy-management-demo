import { apiRequest } from "@/services/api";

// --------------------------------------------------
// QUERY BUILDER
// --------------------------------------------------

const buildQuery = (params = {}) => {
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

  return searchParams.toString();
};

// --------------------------------------------------
// GET REQUEST
// --------------------------------------------------

const get = (endpoint, params, token, signal) => {
  const query = buildQuery(params);
  const url = query ? `${endpoint}?${query}` : endpoint;

  return apiRequest(url, {
    method: "GET",
    token,
    signal,
  });
};

// --------------------------------------------------
// ANALYTICS REPORTS
// --------------------------------------------------

export const getReportsOverview = (params, token, signal) =>
  get("/api/reports/overview", params, token, signal);

export const getProfitTrend = (params, token, signal) =>
  get("/api/reports/profit/trend", params, token, signal);

export const getProductProfitability = (params, token, signal) =>
  get("/api/reports/profit/products", params, token, signal);

export const getCategoryProfitability = (params, token, signal) =>
  get("/api/reports/profit/categories", params, token, signal);

export const getSalesReport = (params, token, signal) =>
  get("/api/reports/sales", params, token, signal);

export const getReturnsReport = (params, token, signal) =>
  get("/api/reports/returns", params, token, signal);

export const getPeriodComparison = (params, token, signal) =>
  get("/api/reports/comparison", params, token, signal);

// --------------------------------------------------
// COMPLETE REPORT EXPORT
// --------------------------------------------------

export const getReportExport = (params, token, signal) =>
  get("/api/reports/export", params, token, signal);

// --------------------------------------------------
// INVENTORY REPORTS
// --------------------------------------------------

export const getExpiryReport = (params, token, signal) =>
  get("/api/reports/expiry", params, token, signal);

export const getLowStockReport = (params, token, signal) =>
  get("/api/reports/low-stock", params, token, signal);

export const getInventoryValuationReport = (params, token, signal) =>
  get("/api/reports/inventory/valuation", params, token, signal);

// --------------------------------------------------
// LOSS REPORT
// --------------------------------------------------

export const getLossReport = (params, token, signal) =>
  get("/api/reports/losses", params, token, signal);
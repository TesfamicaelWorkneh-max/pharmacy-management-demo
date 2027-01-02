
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

  const url = query
    ? `${endpoint}?${query}`
    : endpoint;

  return apiRequest(url, {
    method: "GET",
    token,
    signal,
  });
};

// --------------------------------------------------
// WRITE REQUEST
// --------------------------------------------------

const post = (endpoint, payload, token) =>
  apiRequest(endpoint, {
    method: "POST",
    token,
    body: payload,
  });

const patch = (endpoint, payload, token) =>
  apiRequest(endpoint, {
    method: "PATCH",
    token,
    body: payload,
  });

// --------------------------------------------------
// EXPENSE ENDPOINTS
// --------------------------------------------------

export const getExpenses = (params, token, signal) =>
  get("/api/expenses", params, token, signal);

export const getExpenseById = (expenseId, token, signal) =>
  get(`/api/expenses/${expenseId}`, {}, token, signal);

export const createExpense = (payload, token) =>
  post("/api/expenses", payload, token);

export const updateExpense = (expenseId, payload, token) =>
  patch(`/api/expenses/${expenseId}`, payload, token);

export const postExpense = (expenseId, token) =>
  post(`/api/expenses/${expenseId}/post`, {}, token);

export const voidExpense = (expenseId, payload, token) =>
  post(`/api/expenses/${expenseId}/void`, payload, token);

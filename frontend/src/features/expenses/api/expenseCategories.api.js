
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
// CATEGORY ENDPOINTS
// --------------------------------------------------

const BASE_URL = "/api/expense-categories";

// GET ALL CATEGORIES

export const getExpenseCategories = (
  params,
  token,
  signal
) =>
  get(BASE_URL, params, token, signal);

// GET SINGLE CATEGORY

export const getExpenseCategoryById = (
  categoryId,
  token,
  signal
) =>
  get(`${BASE_URL}/${categoryId}`, {}, token, signal);

// CREATE CATEGORY

export const createExpenseCategory = (
  payload,
  token
) =>
  post(BASE_URL, payload, token);

// UPDATE CATEGORY

export const updateExpenseCategory = (
  categoryId,
  payload,
  token
) =>
  patch(`${BASE_URL}/${categoryId}`, payload, token);

// ACTIVATE CATEGORY

export const activateExpenseCategory = (
  categoryId,
  token
) =>
  patch(`${BASE_URL}/${categoryId}/activate`, {}, token);

// DEACTIVATE CATEGORY

export const deactivateExpenseCategory = (
  categoryId,
  token
) =>
  patch(`${BASE_URL}/${categoryId}/deactivate`, {}, token);

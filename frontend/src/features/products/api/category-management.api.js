
import { apiRequest } from "@/services/api";

// --------------------------------------------------
// QUERY STRING HELPER
// --------------------------------------------------

function buildQueryString(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  return queryString ? `?${queryString}` : "";
}

// --------------------------------------------------
// CATEGORIES
// --------------------------------------------------

export async function getAllCategories(signal) {
  const response = await apiRequest("/api/categories", {
    signal,
  });

  if (!Array.isArray(response?.data)) {
    throw new Error("Invalid categories response from server.");
  }

  return response.data;
}

export async function getPaginatedCategories(params = {}, signal) {
  const response = await apiRequest(
    `/api/categories${buildQueryString(params)}`,
    { signal }
  );

  if (!Array.isArray(response?.data?.categories)) {
    throw new Error("Invalid paginated categories response from server.");
  }

  return {
    categories: response.data.categories,
    pagination: response.data.pagination,
  };
}

export async function createCategory(data) {
  const response = await apiRequest("/api/categories", {
    method: "POST",
    body: data,
  });

  return response.data;
}

export async function updateCategory(id, data) {
  const response = await apiRequest(`/api/categories/${id}`, {
    method: "PATCH",
    body: data,
  });

  return response.data;
}

export async function activateCategory(id) {
  const response = await apiRequest(
    `/api/categories/${id}/activate`,
    { method: "PATCH" }
  );

  return response.data;
}

export async function deactivateCategory(id) {
  const response = await apiRequest(
    `/api/categories/${id}/deactivate`,
    { method: "PATCH" }
  );

  return response.data;
}

// --------------------------------------------------
// SUBCATEGORIES
// --------------------------------------------------

export async function getAllSubcategories(signal) {
  const response = await apiRequest("/api/subcategories", {
    signal,
  });

  if (!Array.isArray(response?.data?.subcategories)) {
    throw new Error("Invalid subcategories response from server.");
  }

  return response.data.subcategories;
}

export async function getPaginatedSubcategories(params = {}, signal) {
  const response = await apiRequest(
    `/api/subcategories${buildQueryString(params)}`,
    { signal }
  );

  if (!Array.isArray(response?.data?.subcategories)) {
    throw new Error("Invalid paginated subcategories response from server.");
  }

  return {
    subcategories: response.data.subcategories,
    pagination: response.data.pagination,
  };
}

export async function createSubcategory(data) {
  const response = await apiRequest("/api/subcategories", {
    method: "POST",
    body: data,
  });

  return response.data.subcategory;
}

export async function updateSubcategory(id, data) {
  const response = await apiRequest(`/api/subcategories/${id}`, {
    method: "PATCH",
    body: data,
  });

  return response.data.subcategory;
}

export async function activateSubcategory(id) {
  const response = await apiRequest(
    `/api/subcategories/${id}/activate`,
    { method: "PATCH" }
  );

  return response.data.subcategory;
}

export async function deactivateSubcategory(id) {
  const response = await apiRequest(
    `/api/subcategories/${id}/deactivate`,
    { method: "PATCH" }
  );

  return response.data.subcategory;
}

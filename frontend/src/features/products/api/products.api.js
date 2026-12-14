
import { apiRequest } from "@/services/api";

const BASE_URL = "/api/products";

// --------------------------------------------------
// PRODUCT LIST AND DETAILS
// --------------------------------------------------

export async function getProducts(params = {}, signal) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  const response = await apiRequest(
    `${BASE_URL}${query ? `?${query}` : ""}`,
    { signal }
  );

  return {
    products: response?.data?.products ?? [],
    pagination: response?.pagination ?? {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    },
  };
}

export async function getProductById(id, signal) {
  const response = await apiRequest(`${BASE_URL}/${id}`, { signal });
  return response?.data?.product ?? null;
}

// --------------------------------------------------
// PRODUCT CREATE / UPDATE
// --------------------------------------------------

export async function createProduct(data) {
  const response = await apiRequest(BASE_URL, {
    method: "POST",
    body: data,
  });

  return response?.data?.product ?? response?.data;
}

export async function updateProduct(id, data) {
  const response = await apiRequest(`${BASE_URL}/${id}`, {
    method: "PATCH",
    body: data,
  });

  return response?.data?.product ?? response?.data;
}

// --------------------------------------------------
// PRODUCT ACTIVATION
// --------------------------------------------------

export async function deactivateProduct(id) {
  return apiRequest(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });
}

export async function reactivateProduct(id) {
  return apiRequest(`${BASE_URL}/${id}/activate`, {
    method: "PATCH",
  });
}

// --------------------------------------------------
// PRODUCT UNIT MANAGEMENT
// --------------------------------------------------

export async function createProductUnit(productId, data) {
  const response = await apiRequest(`${BASE_URL}/${productId}/units`, {
    method: "POST",
    body: data,
  });

  return response?.data?.unit ?? response?.data;
}

export async function updateProductUnit(productId, unitId, data) {
  const response = await apiRequest(
    `${BASE_URL}/${productId}/units/${unitId}`,
    {
      method: "PATCH",
      body: data,
    }
  );

  return response?.data?.unit ?? response?.data;
}

export async function deactivateProductUnit(productId, unitId) {
  return apiRequest(
    `${BASE_URL}/${productId}/units/${unitId}/deactivate`,
    { method: "DELETE" }
  );
}

export async function reactivateProductUnit(productId, unitId) {
  return apiRequest(
    `${BASE_URL}/${productId}/units/${unitId}/activate`,
    { method: "PATCH" }
  );
}

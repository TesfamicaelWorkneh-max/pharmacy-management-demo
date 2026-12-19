
import { apiRequest } from "@/services/api";

const BASE_URL = "/api/brands";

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
// GET PAGINATED BRANDS
// --------------------------------------------------

export async function getPaginatedBrands(params = {}, signal) {
  const response = await apiRequest(
    `${BASE_URL}${buildQueryString(params)}`,
    { signal }
  );

  if (!Array.isArray(response?.data?.brands)) {
    throw new Error("Invalid paginated brands response from server.");
  }

  return {
    brands: response.data.brands,
    pagination: response.data.pagination,
  };
}

// --------------------------------------------------
// CREATE BRAND
// --------------------------------------------------

export async function createBrand(data) {
  const response = await apiRequest(BASE_URL, {
    method: "POST",
    body: data,
  });

  return response.data.brand;
}

// --------------------------------------------------
// UPDATE BRAND
// --------------------------------------------------

export async function updateBrand(brandId, data) {
  const response = await apiRequest(`${BASE_URL}/${brandId}`, {
    method: "PATCH",
    body: data,
  });

  return response.data.brand;
}

// --------------------------------------------------
// DEACTIVATE BRAND
// --------------------------------------------------

export async function deactivateBrand(brandId) {
  const response = await apiRequest(
    `${BASE_URL}/${brandId}/deactivate`,
    {
      method: "PATCH",
    }
  );

  return response.data.brand;
}

// --------------------------------------------------
// ACTIVATE BRAND
// --------------------------------------------------

export async function activateBrand(brandId) {
  const response = await apiRequest(
    `${BASE_URL}/${brandId}/activate`,
    {
      method: "PATCH",
    }
  );

  return response.data.brand;
}

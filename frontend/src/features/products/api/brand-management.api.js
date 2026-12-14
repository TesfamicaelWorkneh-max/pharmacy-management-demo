
import { apiRequest } from "@/services/api";

const BASE_URL = "/api/brands";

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

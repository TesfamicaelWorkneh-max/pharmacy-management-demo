
import { apiRequest } from "@/services/api";

const BASE_URL = "/api/suppliers";

// --------------------------------------------------
// SUPPLIER LIST
// --------------------------------------------------

export async function getSuppliers(params = {}, signal) {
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

  const suppliers =
    response?.data?.suppliers ??
    (Array.isArray(response?.data) ? response.data : []);

  if (!Array.isArray(suppliers)) {
    throw new Error("Invalid suppliers response from server.");
  }

  return suppliers;
}

// --------------------------------------------------
// CREATE
// --------------------------------------------------

export async function createSupplier(data) {
  const response = await apiRequest(BASE_URL, {
    method: "POST",
    body: data,
  });

  return response?.data?.supplier ?? response?.data;
}

// --------------------------------------------------
// UPDATE
// --------------------------------------------------

export async function updateSupplier(id, data) {
  const response = await apiRequest(`${BASE_URL}/${id}`, {
    method: "PATCH",
    body: data,
  });

  return response?.data?.supplier ?? response?.data;
}

// --------------------------------------------------
// ACTIVATE / DEACTIVATE
// --------------------------------------------------

export async function activateSupplier(id) {
  const response = await apiRequest(`${BASE_URL}/${id}/activate`, {
    method: "PATCH",
  });

  return response?.data?.supplier ?? response?.data;
}

export async function deactivateSupplier(id) {
  const response = await apiRequest(`${BASE_URL}/${id}/deactivate`, {
    method: "PATCH",
  });

  return response?.data?.supplier ?? response?.data;
}

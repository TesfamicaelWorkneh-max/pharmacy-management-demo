
import { apiRequest } from "@/services/api";

export async function getCategories(signal) {
  const response = await apiRequest("/api/categories", { signal });

  if (!Array.isArray(response?.data)) {
    throw new Error("Invalid categories response from server.");
  }

  return response.data;
}

export async function getSubcategories(categoryId, signal) {
  if (!categoryId) return [];

  const params = new URLSearchParams({ categoryId });

  const response = await apiRequest(
    `/api/subcategories?${params.toString()}`,
    { signal }
  );

  if (!Array.isArray(response?.data?.subcategories)) {
    throw new Error("Invalid subcategories response from server.");
  }

  return response.data.subcategories;
}

export async function getBrands(signal) {
  const response = await apiRequest("/api/brands", { signal });

  if (!Array.isArray(response?.data?.brands)) {
    throw new Error("Invalid brands response from server.");
  }

  return response.data.brands;
}

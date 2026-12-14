
"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getCategories,
  getSubcategories,
  getBrands,
} from "../api/product-reference.api";

// --------------------------------------------------
// QUERY KEYS
// --------------------------------------------------

export const productReferenceKeys = {
  all: ["product-references"],

  categories: () => [...productReferenceKeys.all, "categories"],

  subcategories: (categoryId) => [
    ...productReferenceKeys.all,
    "subcategories",
    categoryId,
  ],

  brands: () => [...productReferenceKeys.all, "brands"],
};

// --------------------------------------------------
// CATEGORIES
// --------------------------------------------------

export function useCategories() {
  return useQuery({
   // Inside useCategories()
    queryKey: productReferenceKeys.categories(),
    queryFn: ({ signal }) => getCategories(signal),
    staleTime: 5 * 60 * 1000,
  });
}

// --------------------------------------------------
// SUBCATEGORIES
// --------------------------------------------------

export function useSubcategories(categoryId) {
  return useQuery({
    queryKey: productReferenceKeys.subcategories(categoryId),

    queryFn: ({ signal }) => getSubcategories(categoryId, signal),

    enabled: Boolean(categoryId),

    staleTime: 5 * 60 * 1000,
  });
}

// --------------------------------------------------
// BRANDS
// --------------------------------------------------

export function useBrands() {
  return useQuery({
  
    queryKey: productReferenceKeys.brands(),
    queryFn: ({ signal }) => getBrands(signal),
    staleTime: 5 * 60 * 1000,
  });
}

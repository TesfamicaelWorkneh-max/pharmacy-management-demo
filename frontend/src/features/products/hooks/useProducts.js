"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getProducts,
  getProductById,
  getAllProducts,
} from "../api/products.api";

// --------------------------------------------------
// QUERY KEYS
// --------------------------------------------------

export const productKeys = {
  all: ["products"],

  lists: () => [...productKeys.all, "list"],

  list: (params) => [...productKeys.lists(), params],

  details: () => [...productKeys.all, "detail"],

  detail: (id) => [...productKeys.details(), id],
};

// --------------------------------------------------
// PAGINATED PRODUCT LIST
// --------------------------------------------------

export function useProducts(params = {}, enabled = true) {
  return useQuery({
    queryKey: productKeys.list(params),

    queryFn: ({ signal }) => getProducts(params, signal),

    enabled,

    placeholderData: (previousData) => previousData,
  });
}

// --------------------------------------------------
// ALL PRODUCTS - STOCK RECEIVING / DROPDOWNS
// --------------------------------------------------

export function useAllProducts(enabled = true) {
  return useQuery({
    queryKey: [...productKeys.all, "all"],

    queryFn: ({ signal }) => getAllProducts(signal),

    enabled,

    staleTime: 5 * 60 * 1000,

    refetchOnWindowFocus: false,
  });
}

// --------------------------------------------------
// SINGLE PRODUCT
// --------------------------------------------------

export function useProduct(productId) {
  return useQuery({
    queryKey: productKeys.detail(productId),

    queryFn: ({ signal }) => getProductById(productId, signal),

    enabled: Boolean(productId),
  });
}
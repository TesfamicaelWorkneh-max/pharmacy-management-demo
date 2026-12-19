
"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getProducts,
  getProductById,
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
// PRODUCT LIST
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
// SINGLE PRODUCT
// --------------------------------------------------

export function useProduct(productId) {
  return useQuery({
    queryKey: productKeys.detail(productId),

    queryFn: ({ signal }) => getProductById(productId, signal),

    enabled: Boolean(productId),
  });
}

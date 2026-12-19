
"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createProductRequest,
  getProductRequests,
  getProductDemandAnalytics,
} from "../api/product-demand.api";

// ==================================================
// QUERY KEYS
// ==================================================

export const productDemandKeys = {
  all: ["product-demand"],

  lists: () => [
    ...productDemandKeys.all,
    "list",
  ],

  list: (params = {}) => [
    ...productDemandKeys.lists(),
    params,
  ],

  analytics: () => [
    ...productDemandKeys.all,
    "analytics",
  ],

  analyticsList: (params = {}) => [
    ...productDemandKeys.analytics(),
    params,
  ],
};

// ==================================================
// CACHE INVALIDATION
// ==================================================

const invalidateProductDemand = async (queryClient) => {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: productDemandKeys.lists(),
    }),

    queryClient.invalidateQueries({
      queryKey: productDemandKeys.analytics(),
    }),
  ]);
};

// ==================================================
// PRODUCT DEMAND HISTORY
// MANAGER
// ==================================================

export function useProductRequests(params = {}) {
  return useQuery({
    queryKey: productDemandKeys.list(params),

    queryFn: ({ signal }) =>
      getProductRequests(params, signal),

    placeholderData: (previousData) =>
      previousData,
  });
}

// ==================================================
// PRODUCT DEMAND ANALYTICS
// MANAGER
// ==================================================

export function useProductDemandAnalytics(params = {}) {
  return useQuery({
    queryKey: productDemandKeys.analyticsList(params),

    queryFn: ({ signal }) =>
      getProductDemandAnalytics(params, signal),

    placeholderData: (previousData) =>
      previousData,
  });
}

// ==================================================
// REGISTER PRODUCT DEMAND
// ==================================================

export function useCreateProductRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      createProductRequest(payload),

    onSuccess: async () => {
      await invalidateProductDemand(queryClient);
    },
  });
}

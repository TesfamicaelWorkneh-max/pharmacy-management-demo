
"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getPaginatedBrands,
  createBrand,
  updateBrand,
  activateBrand,
  deactivateBrand,
} from "../api/brand-management.api";

import { productReferenceKeys } from "./useProductReferences";

// --------------------------------------------------
// QUERY KEYS
// --------------------------------------------------

export const brandManagementKeys = {
  all: ["brand-management"],

  lists: () => [
    ...brandManagementKeys.all,
    "list",
  ],

  list: (params = {}) => [
    ...brandManagementKeys.lists(),
    params,
  ],
};

// --------------------------------------------------
// PAGINATED BRAND QUERY
// --------------------------------------------------

export function usePaginatedBrands(params = {}) {
  return useQuery({
    queryKey: brandManagementKeys.list(params),

    queryFn: ({ signal }) =>
      getPaginatedBrands(params, signal),

    placeholderData: (previousData) => previousData,

    staleTime: 30 * 1000,
  });
}

// --------------------------------------------------
// CACHE INVALIDATION
// --------------------------------------------------

function invalidateBrandReferences(queryClient) {
  queryClient.invalidateQueries({
    queryKey: productReferenceKeys.all,
  });

  queryClient.invalidateQueries({
    queryKey: brandManagementKeys.all,
  });

  queryClient.invalidateQueries({
    queryKey: ["products"],
  });
}

// --------------------------------------------------
// BRAND MUTATIONS
// --------------------------------------------------

export function useBrandMutations() {
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: createBrand,
    onSuccess: () => invalidateBrandReferences(queryClient),
  });

  const update = useMutation({
    mutationFn: ({ id, data }) => updateBrand(id, data),
    onSuccess: () => invalidateBrandReferences(queryClient),
  });

  const activate = useMutation({
    mutationFn: activateBrand,
    onSuccess: () => invalidateBrandReferences(queryClient),
  });

  const deactivate = useMutation({
    mutationFn: deactivateBrand,
    onSuccess: () => invalidateBrandReferences(queryClient),
  });

  return {
    create,
    update,
    activate,
    deactivate,
  };
}

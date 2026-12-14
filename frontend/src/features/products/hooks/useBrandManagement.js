
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createBrand,
  updateBrand,
  activateBrand,
  deactivateBrand,
} from "../api/brand-management.api";

import { productReferenceKeys } from "./useProductReferences";

// --------------------------------------------------
// CACHE INVALIDATION
// --------------------------------------------------

function invalidateBrandReferences(queryClient) {
  queryClient.invalidateQueries({
    queryKey: productReferenceKeys.all,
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

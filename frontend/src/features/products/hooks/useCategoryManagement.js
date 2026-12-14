
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import {
  getAllSubcategories,
  createCategory,
  updateCategory,
  activateCategory,
  deactivateCategory,
  createSubcategory,
  updateSubcategory,
  activateSubcategory,
  deactivateSubcategory,
} from "../api/category-management.api";

import { productReferenceKeys } from "./useProductReferences";

// --------------------------------------------------
// QUERY KEYS
// --------------------------------------------------

export const categoryManagementKeys = {
  all: ["category-management"],
  subcategories: () => [
    ...categoryManagementKeys.all,
    "subcategories",
  ],
};

// --------------------------------------------------
// SUBCATEGORY QUERY
// --------------------------------------------------

export function useAllSubcategories() {
  return useQuery({
    queryKey: categoryManagementKeys.subcategories(),
    queryFn: ({ signal }) => getAllSubcategories(signal),
    staleTime: 5 * 60 * 1000,
  });
}

// --------------------------------------------------
// CACHE INVALIDATION
// --------------------------------------------------

function invalidateReferences(queryClient) {
  queryClient.invalidateQueries({
    queryKey: productReferenceKeys.all,
  });

  queryClient.invalidateQueries({
    queryKey: categoryManagementKeys.all,
  });

  queryClient.invalidateQueries({
    queryKey: ["products"],
  });
}

// --------------------------------------------------
// CATEGORY MUTATIONS
// --------------------------------------------------

export function useCategoryMutations() {
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: () => invalidateReferences(queryClient),
  });

  const update = useMutation({
    mutationFn: ({ id, data }) => updateCategory(id, data),
    onSuccess: () => invalidateReferences(queryClient),
  });

  const activate = useMutation({
    mutationFn: activateCategory,
    onSuccess: () => invalidateReferences(queryClient),
  });

  const deactivate = useMutation({
    mutationFn: deactivateCategory,
    onSuccess: () => invalidateReferences(queryClient),
  });

  return {
    create,
    update,
    activate,
    deactivate,
  };
}

// --------------------------------------------------
// SUBCATEGORY MUTATIONS
// --------------------------------------------------

export function useSubcategoryMutations() {
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: createSubcategory,
    onSuccess: () => invalidateReferences(queryClient),
  });

  const update = useMutation({
    mutationFn: ({ id, data }) => updateSubcategory(id, data),
    onSuccess: () => invalidateReferences(queryClient),
  });

  const activate = useMutation({
    mutationFn: activateSubcategory,
    onSuccess: () => invalidateReferences(queryClient),
  });

  const deactivate = useMutation({
    mutationFn: deactivateSubcategory,
    onSuccess: () => invalidateReferences(queryClient),
  });

  return {
    create,
    update,
    activate,
    deactivate,
  };
}


"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import {
  getAllCategories,
  getPaginatedCategories,
  getAllSubcategories,
  getPaginatedSubcategories,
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

  categories: () => [
    ...categoryManagementKeys.all,
    "categories",
  ],

  categoryLists: () => [
    ...categoryManagementKeys.categories(),
    "list",
  ],

  categoryList: (params = {}) => [
    ...categoryManagementKeys.categoryLists(),
    params,
  ],

  categoryOptions: () => [
    ...categoryManagementKeys.categories(),
    "options",
  ],

  subcategories: () => [
    ...categoryManagementKeys.all,
    "subcategories",
  ],

  subcategoryLists: () => [
    ...categoryManagementKeys.subcategories(),
    "list",
  ],

  subcategoryList: (params = {}) => [
    ...categoryManagementKeys.subcategoryLists(),
    params,
  ],

  subcategoryOptions: () => [
    ...categoryManagementKeys.subcategories(),
    "options",
  ],
};

// --------------------------------------------------
// CATEGORY LOOKUP QUERY
// --------------------------------------------------

export function useAllCategories() {
  return useQuery({
    queryKey: categoryManagementKeys.categoryOptions(),
    queryFn: ({ signal }) => getAllCategories(signal),
    staleTime: 5 * 60 * 1000,
  });
}

// --------------------------------------------------
// PAGINATED CATEGORY QUERY
// --------------------------------------------------

export function usePaginatedCategories(params = {}) {
  return useQuery({
    queryKey: categoryManagementKeys.categoryList(params),
    queryFn: ({ signal }) => getPaginatedCategories(params, signal),
    placeholderData: (previousData) => previousData,
    staleTime: 30 * 1000,
  });
}

// --------------------------------------------------
// SUBCATEGORY LOOKUP QUERY
// --------------------------------------------------

export function useAllSubcategories() {
  return useQuery({
    queryKey: categoryManagementKeys.subcategoryOptions(),
    queryFn: ({ signal }) => getAllSubcategories(signal),
    staleTime: 5 * 60 * 1000,
  });
}

// --------------------------------------------------
// PAGINATED SUBCATEGORY QUERY
// --------------------------------------------------

export function usePaginatedSubcategories(params = {}) {
  return useQuery({
    queryKey: categoryManagementKeys.subcategoryList(params),
    queryFn: ({ signal }) => getPaginatedSubcategories(params, signal),
    placeholderData: (previousData) => previousData,
    staleTime: 30 * 1000,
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

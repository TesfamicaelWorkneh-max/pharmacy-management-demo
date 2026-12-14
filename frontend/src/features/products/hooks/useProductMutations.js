
"use client";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createProduct,
  updateProduct,
  deactivateProduct,
  reactivateProduct,
  createProductUnit,
  updateProductUnit,
  deactivateProductUnit,
  reactivateProductUnit,
} from "../api/products.api";

import { productKeys } from "./useProducts";

// --------------------------------------------------
// PRODUCT MUTATIONS
// --------------------------------------------------

export function useProductMutations() {
  const queryClient = useQueryClient();

  const refreshProducts = async (productId) => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: productKeys.lists(),
      }),

      ...(productId
        ? [
            queryClient.invalidateQueries({
              queryKey: productKeys.detail(productId),
            }),
          ]
        : []),
    ]);
  };

  const create = useMutation({
    mutationFn: createProduct,
    onSuccess: () => refreshProducts(),
  });

  const update = useMutation({
    mutationFn: ({ id, data }) =>
      updateProduct(id, data),
    onSuccess: (_, variables) =>
      refreshProducts(variables.id),
  });

  const deactivate = useMutation({
    mutationFn: deactivateProduct,
    onSuccess: (_, productId) =>
      refreshProducts(productId),
  });

  const reactivate = useMutation({
    mutationFn: reactivateProduct,
    onSuccess: (_, productId) =>
      refreshProducts(productId),
  });

  return {
    create,
    update,
    deactivate,
    reactivate,
  };
}

// --------------------------------------------------
// PRODUCT UNIT MUTATIONS
// --------------------------------------------------

export function useProductUnitMutations(productId) {
  const queryClient = useQueryClient();

  const refreshProduct = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: productKeys.detail(productId),
      }),

      queryClient.invalidateQueries({
        queryKey: productKeys.lists(),
      }),
    ]);
  };

  const create = useMutation({
    mutationFn: (data) =>
      createProductUnit(productId, data),
    onSuccess: refreshProduct,
  });

  const update = useMutation({
    mutationFn: ({ unitId, data }) =>
      updateProductUnit(productId, unitId, data),
    onSuccess: refreshProduct,
  });

  const deactivate = useMutation({
    mutationFn: (unitId) =>
      deactivateProductUnit(productId, unitId),
    onSuccess: refreshProduct,
  });

  const reactivate = useMutation({
    mutationFn: (unitId) =>
      reactivateProductUnit(productId, unitId),
    onSuccess: refreshProduct,
  });

  return {
    create,
    update,
    deactivate,
    reactivate,
  };
}

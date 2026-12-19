
"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getSaleReturns,
  getSaleReturnById,
  getEligibleReturnItems,
  createSaleReturn,
  approveSaleReturn,
  rejectSaleReturn,
  recordSaleReturnRefund,
} from "../api/returns.api";

// ==================================================
// QUERY KEYS
// ==================================================

export const returnsKeys = {
  all: ["returns"],

  lists: () => [
    ...returnsKeys.all,
    "list",
  ],

  list: (params = {}) => [
    ...returnsKeys.lists(),
    params,
  ],

  details: () => [
    ...returnsKeys.all,
    "detail",
  ],

  detail: (returnId) => [
    ...returnsKeys.details(),
    returnId,
  ],

  eligible: () => [
    ...returnsKeys.all,
    "eligible",
  ],

  eligibleSale: (saleId) => [
    ...returnsKeys.eligible(),
    saleId,
  ],
};

// ==================================================
// CACHE INVALIDATION
// ==================================================

const invalidateReturns = async (
  queryClient,
  returnId,
) => {
  const invalidations = [
    queryClient.invalidateQueries({
      queryKey: returnsKeys.lists(),
    }),
  ];

  if (returnId) {
    invalidations.push(
      queryClient.invalidateQueries({
        queryKey: returnsKeys.detail(returnId),
      }),
    );
  }

  await Promise.all(invalidations);
};

// ==================================================
// RETURNS REGISTER
// ==================================================

export function useSaleReturns(params = {}) {
  return useQuery({
    queryKey: returnsKeys.list(params),

    queryFn: ({ signal }) =>
      getSaleReturns(params, signal),

    placeholderData: (previousData) =>
      previousData,
  });
}

// ==================================================
// RETURN DETAILS
// ==================================================

export function useSaleReturn(returnId) {
  return useQuery({
    queryKey: returnsKeys.detail(returnId),

    queryFn: ({ signal }) =>
      getSaleReturnById(returnId, signal),

    enabled: Boolean(returnId),
  });
}

// ==================================================
// ELIGIBLE ITEMS
// ==================================================

export function useEligibleReturnItems(saleId) {
  return useQuery({
    queryKey: returnsKeys.eligibleSale(saleId),

    queryFn: ({ signal }) =>
      getEligibleReturnItems(saleId, signal),

    enabled: Boolean(saleId),
  });
}

// ==================================================
// CREATE RETURN
// ==================================================

export function useCreateSaleReturn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ saleId, payload }) =>
      createSaleReturn(saleId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        invalidateReturns(queryClient),

        queryClient.invalidateQueries({
          queryKey: returnsKeys.eligibleSale(
            variables.saleId,
          ),
        }),
      ]);
    },
  });
}

// ==================================================
// APPROVE RETURN
// ==================================================

export function useApproveSaleReturn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ returnId, payload }) =>
      approveSaleReturn(returnId, payload),

    onSuccess: async (_, variables) => {
      await invalidateReturns(
        queryClient,
        variables.returnId,
      );

      await queryClient.invalidateQueries({
        queryKey: ["inventory"],
      });
    },
  });
}

// ==================================================
// REJECT RETURN
// ==================================================

export function useRejectSaleReturn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ returnId, payload }) =>
      rejectSaleReturn(returnId, payload),

    onSuccess: async (_, variables) => {
      await invalidateReturns(
        queryClient,
        variables.returnId,
      );
    },
  });
}

// ==================================================
// RECORD REFUND
// ==================================================

export function useRecordSaleReturnRefund() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ returnId, payload }) =>
      recordSaleReturnRefund(
        returnId,
        payload,
      ),

    onSuccess: async (_, variables) => {
      await invalidateReturns(
        queryClient,
        variables.returnId,
      );
    },
  });
}

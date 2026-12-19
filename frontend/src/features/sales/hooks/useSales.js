
"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getSalesOrders,
  getSalesOrderById,
  createSalesOrder,
  addSalesOrderItem,
  updateSalesOrderItem,
  removeSalesOrderItem,
  updateSalesOrderNotes,
  submitSalesOrder,
  claimSalesOrder,
  returnSalesOrderToSeller,
  cancelSalesOrder,
  getCheckoutQuote,
  finalizeCheckout,
  getPaymentsForOrder,
  createPayment,
  confirmPayment,
  failPayment,
  voidPayment,
} from "../api/sales.api";

// ==================================================
// QUERY KEYS
// ==================================================

export const salesKeys = {
  all: ["sales"],

  orders: () => [
    ...salesKeys.all,
    "orders",
  ],

  lists: () => [
    ...salesKeys.orders(),
    "list",
  ],

  list: (params = {}) => [
    ...salesKeys.lists(),
    params,
  ],

  details: () => [
    ...salesKeys.orders(),
    "detail",
  ],

  detail: (orderId) => [
    ...salesKeys.details(),
    orderId,
  ],

  checkout: () => [
    ...salesKeys.all,
    "checkout",
  ],

  quote: (orderId) => [
    ...salesKeys.checkout(),
    "quote",
    orderId,
  ],

  payments: () => [
    ...salesKeys.all,
    "payments",
  ],

  orderPayments: (orderId) => [
    ...salesKeys.payments(),
    orderId,
  ],
};

// ==================================================
// CACHE INVALIDATION HELPERS
// ==================================================

const invalidateSalesOrder = async (
  queryClient,
  orderId,
) => {
  const invalidations = [
    queryClient.invalidateQueries({
      queryKey: salesKeys.lists(),
    }),
  ];

  if (orderId) {
    invalidations.push(
      queryClient.invalidateQueries({
        queryKey: salesKeys.detail(orderId),
      }),
    );
  }

  await Promise.all(invalidations);
};

const invalidateCheckout = async (
  queryClient,
  orderId,
) => {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: salesKeys.quote(orderId),
    }),

    queryClient.invalidateQueries({
      queryKey: salesKeys.orderPayments(orderId),
    }),

    queryClient.invalidateQueries({
      queryKey: salesKeys.detail(orderId),
    }),

    queryClient.invalidateQueries({
      queryKey: salesKeys.lists(),
    }),
  ]);
};

// ==================================================
// SALES ORDER QUERIES
// ==================================================

export function useSalesOrders(params = {}, options = {}) {
  return useQuery({
    queryKey: salesKeys.list(params),

    queryFn: ({ signal }) =>
      getSalesOrders(params, signal),

    enabled: options.enabled ?? true,

    placeholderData: (previousData) => previousData,
  });
}

export function useSalesOrder(orderId) {
  return useQuery({
    queryKey: salesKeys.detail(orderId),

    queryFn: ({ signal }) =>
      getSalesOrderById(orderId, signal),

    enabled: Boolean(orderId),
  });
}

// ==================================================
// CREATE SALES ORDER
// ==================================================

export function useCreateSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSalesOrder,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: salesKeys.lists(),
      });
    },
  });
}

// ==================================================
// SALES ORDER ITEM MUTATIONS
// ==================================================

export function useAddSalesOrderItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, payload }) =>
      addSalesOrderItem(orderId, payload),

    onSuccess: async (_, variables) => {
      await invalidateSalesOrder(
        queryClient,
        variables.orderId,
      );
    },
  });
}

export function useUpdateSalesOrderItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderId,
      itemId,
      payload,
    }) =>
      updateSalesOrderItem(
        orderId,
        itemId,
        payload,
      ),

    onSuccess: async (_, variables) => {
      await invalidateSalesOrder(
        queryClient,
        variables.orderId,
      );
    },
  });
}

export function useRemoveSalesOrderItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, itemId }) =>
      removeSalesOrderItem(orderId, itemId),

    onSuccess: async (_, variables) => {
      await invalidateSalesOrder(
        queryClient,
        variables.orderId,
      );
    },
  });
}

// ==================================================
// SALES ORDER NOTES
// ==================================================

export function useUpdateSalesOrderNotes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, payload }) =>
      updateSalesOrderNotes(orderId, payload),

    onSuccess: async (_, variables) => {
      await invalidateSalesOrder(
        queryClient,
        variables.orderId,
      );
    },
  });
}

// ==================================================
// SALES ORDER WORKFLOW MUTATIONS
// ==================================================

export function useSubmitSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: submitSalesOrder,

    onSuccess: async (_, orderId) => {
      await invalidateSalesOrder(
        queryClient,
        orderId,
      );
    },
  });
}

export function useClaimSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: claimSalesOrder,

    onSuccess: async (_, orderId) => {
      await invalidateSalesOrder(
        queryClient,
        orderId,
      );
    },
  });
}

export function useReturnSalesOrderToSeller() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, payload }) =>
      returnSalesOrderToSeller(orderId, payload),

    onSuccess: async (_, variables) => {
      await invalidateSalesOrder(
        queryClient,
        variables.orderId,
      );
    },
  });
}

export function useCancelSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, payload }) =>
      cancelSalesOrder(orderId, payload),

    onSuccess: async (_, variables) => {
      await invalidateSalesOrder(
        queryClient,
        variables.orderId,
      );
    },
  });
}

// ==================================================
// CHECKOUT QUOTATION
// ==================================================

export function useCheckoutQuote(orderId) {
  return useQuery({
    queryKey: salesKeys.quote(orderId),

    queryFn: ({ signal }) =>
      getCheckoutQuote(orderId, signal),

    enabled: Boolean(orderId),

    // The quote is authoritative and should be refreshed
    // when its query is invalidated.
    staleTime: 0,
  });
}

// ==================================================
// PAYMENT HISTORY
// ==================================================

export function usePaymentsForOrder(orderId) {
  return useQuery({
    queryKey: salesKeys.orderPayments(orderId),

    queryFn: ({ signal }) =>
      getPaymentsForOrder(orderId, signal),

    enabled: Boolean(orderId),
  });
}

// ==================================================
// PAYMENT MUTATIONS
// ==================================================

export function useCreatePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, payload }) =>
      createPayment(orderId, payload),

    onSuccess: async (_, variables) => {
      await invalidateCheckout(
        queryClient,
        variables.orderId,
      );
    },
  });
}

export function useConfirmPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, paymentId }) =>
      confirmPayment(orderId, paymentId),

    onSuccess: async (_, variables) => {
      await invalidateCheckout(
        queryClient,
        variables.orderId,
      );
    },
  });
}

export function useFailPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderId,
      paymentId,
      payload,
    }) =>
      failPayment(
        orderId,
        paymentId,
        payload,
      ),

    onSuccess: async (_, variables) => {
      await invalidateCheckout(
        queryClient,
        variables.orderId,
      );
    },
  });
}

export function useVoidPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderId,
      paymentId,
      payload,
    }) =>
      voidPayment(
        orderId,
        paymentId,
        payload,
      ),

    onSuccess: async (_, variables) => {
      await invalidateCheckout(
        queryClient,
        variables.orderId,
      );
    },
  });
}

// ==================================================
// FINALIZE CHECKOUT
// ==================================================

export function useFinalizeCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: finalizeCheckout,

    onSuccess: async (_, orderId) => {
      await Promise.all([
        invalidateCheckout(
          queryClient,
          orderId,
        ),

        queryClient.invalidateQueries({
          queryKey: ["inventory"],
        }),
      ]);
    },
  });
}

"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import {
  getStockReceipts,
  getStockReceiptById,
  createStockReceipt,
  updateStockReceipt,
  deleteStockReceipt,
  postStockReceipt,
} from "../api/stock-receipt.api";

// --------------------------------------------------
// QUERY KEYS
// --------------------------------------------------

export const stockReceiptKeys = {
  all: ["stock-receipts"],
  lists: () => [...stockReceiptKeys.all, "list"],
  list: (params) => [...stockReceiptKeys.lists(), params],
  details: () => [...stockReceiptKeys.all, "detail"],
  detail: (id) => [...stockReceiptKeys.details(), id],
};

// --------------------------------------------------
// ERROR MESSAGE
// --------------------------------------------------

const getErrorMessage = (error) =>
  error?.message || "Something went wrong. Please try again.";

// --------------------------------------------------
// RECEIPT QUERIES
// --------------------------------------------------

export const useStockReceipts = (params = {}) => {
  return useQuery({
    queryKey: stockReceiptKeys.list(params),
    queryFn: ({ signal }) => getStockReceipts(params, signal),
  });
};

export const useStockReceipt = (receiptId, options = {}) => {
  return useQuery({
    queryKey: stockReceiptKeys.detail(receiptId),
    queryFn: ({ signal }) =>
      getStockReceiptById(receiptId, signal),
    enabled: Boolean(receiptId) && (options.enabled ?? true),
  });
};

// --------------------------------------------------
// RECEIPT MUTATIONS
// --------------------------------------------------

export const useStockReceiptMutations = () => {
  const queryClient = useQueryClient();

  const invalidateReceipts = async (receiptId) => {
    await queryClient.invalidateQueries({
      queryKey: stockReceiptKeys.all,
    });

    if (receiptId) {
      await queryClient.invalidateQueries({
        queryKey: stockReceiptKeys.detail(receiptId),
      });
    }
  };

  // CREATE

  const createMutation = useMutation({
    mutationFn: createStockReceipt,
    onSuccess: async (receipt) => {
      await invalidateReceipts(receipt?.id);
      toast.success("Stock receipt draft created successfully.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  // UPDATE

  const updateMutation = useMutation({
    mutationFn: ({ receiptId, data }) =>
      updateStockReceipt(receiptId, data),
    onSuccess: async (receipt, variables) => {
      await invalidateReceipts(
        receipt?.id ?? variables.receiptId
      );

      toast.success("Stock receipt draft updated successfully.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  // DELETE

  const deleteMutation = useMutation({
    mutationFn: deleteStockReceipt,
    onSuccess: async (_, receiptId) => {
      await invalidateReceipts(receiptId);

      toast.success("Draft purchase request deleted successfully.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  // POST

  const postMutation = useMutation({
    mutationFn: postStockReceipt,
    onSuccess: async (receipt, receiptId) => {
      await invalidateReceipts(receipt?.id ?? receiptId);

      await queryClient.invalidateQueries({
        queryKey: ["inventory"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      toast.success(
        "Stock receipt posted successfully. Inventory updated."
      );
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  return {
    createReceipt: createMutation.mutateAsync,
    updateReceipt: updateMutation.mutateAsync,
    deleteReceipt: deleteMutation.mutateAsync,
    postReceipt: postMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isPosting: postMutation.isPending,

    isMutating:
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      postMutation.isPending,
  };
};
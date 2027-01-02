
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import {
  getSupplierInvoices,
  getSupplierInvoiceById,
  getSupplierInvoicePayments,
  createSupplierInvoice,
  updateSupplierInvoice,
  attachStockReceipt,
  detachStockReceipt,
  createSupplierInvoicePayment,
  finalizeSupplierInvoice,
  voidSupplierInvoice,
} from "../api/supplier-invoice.api";

// ==================================================
// QUERY KEYS
// ==================================================

export const supplierInvoiceKeys = {
  all: ["supplier-invoices"],

  lists: () => [...supplierInvoiceKeys.all, "list"],
  list: (params) => [...supplierInvoiceKeys.lists(), params],

  details: () => [...supplierInvoiceKeys.all, "detail"],
  detail: (invoiceId) => [
    ...supplierInvoiceKeys.details(),
    invoiceId,
  ],

  payments: () => [...supplierInvoiceKeys.all, "payments"],
  payment: (invoiceId) => [
    ...supplierInvoiceKeys.payments(),
    invoiceId,
  ],
};

// ==================================================
// QUERIES
// ==================================================

export function useSupplierInvoices(params = {}, options = {}) {
  return useQuery({
    queryKey: supplierInvoiceKeys.list(params),
    queryFn: ({ signal }) => getSupplierInvoices(params, signal),
    ...options,
  });
}

export function useSupplierInvoice(invoiceId, options = {}) {
  return useQuery({
    queryKey: supplierInvoiceKeys.detail(invoiceId),
    queryFn: ({ signal }) =>
      getSupplierInvoiceById(invoiceId, signal),
    enabled: Boolean(invoiceId) && options.enabled !== false,
    ...options,
  });
}

export function useSupplierInvoicePayments(invoiceId, options = {}) {
  return useQuery({
    queryKey: supplierInvoiceKeys.payment(invoiceId),
    queryFn: ({ signal }) =>
      getSupplierInvoicePayments(invoiceId, signal),
    enabled: Boolean(invoiceId) && options.enabled !== false,
    ...options,
  });
}

// ==================================================
// MUTATIONS
// ==================================================

export function useSupplierInvoiceMutations() {
  const queryClient = useQueryClient();

  const refreshInvoices = async (invoiceId) => {
    const tasks = [
      queryClient.invalidateQueries({
        queryKey: supplierInvoiceKeys.all,
      }),
    ];

    if (invoiceId) {
      tasks.push(
        queryClient.invalidateQueries({
          queryKey: supplierInvoiceKeys.detail(invoiceId),
        }),
        queryClient.invalidateQueries({
          queryKey: supplierInvoiceKeys.payment(invoiceId),
        })
      );
    }

    await Promise.all(tasks);
  };

  const refreshReceipts = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["stock-receipts"],
    });
  };

  // CREATE

  
const createMutation = useMutation({
  mutationFn: createSupplierInvoice,

  onSuccess: async (invoice) => {
    await refreshInvoices();

    if (invoice?.reusedExisting) {
      toast.success(
        "Existing supplier invoice found. Reusing it for additional stock receipts."
      );
    } else {
      toast.success(
        "Supplier invoice created successfully."
      );
    }
  },

  onError: (error) => {
    toast.error(
      error?.message || "Failed to create supplier invoice."
    );
  },
});


  // UPDATE

  const updateMutation = useMutation({
    mutationFn: ({ invoiceId, data }) =>
      updateSupplierInvoice(invoiceId, data),

    onSuccess: async (invoice, variables) => {
      await refreshInvoices(
        variables.invoiceId ?? invoice?.id
      );

      toast.success("Supplier invoice updated successfully.");
    },

    onError: (error) => {
      toast.error(
        error?.message || "Failed to update supplier invoice."
      );
    },
  });

  // ATTACH RECEIPT

  const attachMutation = useMutation({
    mutationFn: ({ invoiceId, receiptId }) =>
      attachStockReceipt(invoiceId, receiptId),

    onSuccess: async (invoice, variables) => {
      const invoiceId =
        variables.invoiceId ?? invoice?.id;

      await Promise.all([
        refreshInvoices(invoiceId),
        refreshReceipts(),
      ]);

      toast.success("Stock receipt attached successfully.");
    },

    onError: (error) => {
      toast.error(
        error?.message || "Failed to attach stock receipt."
      );
    },
  });

  // DETACH RECEIPT

  const detachMutation = useMutation({
    mutationFn: ({ invoiceId, receiptId }) =>
      detachStockReceipt(invoiceId, receiptId),

    onSuccess: async (invoice, variables) => {
      const invoiceId =
        variables.invoiceId ?? invoice?.id;

      await Promise.all([
        refreshInvoices(invoiceId),
        refreshReceipts(),
      ]);

      toast.success("Stock receipt detached successfully.");
    },

    onError: (error) => {
      toast.error(
        error?.message || "Failed to detach stock receipt."
      );
    },
  });

  // RECORD PAYMENT

  const paymentMutation = useMutation({
    mutationFn: ({ invoiceId, data }) =>
      createSupplierInvoicePayment(invoiceId, data),

    onSuccess: async (result, variables) => {
      await refreshInvoices(variables.invoiceId);

      toast.success("Supplier payment recorded successfully.");
    },

    onError: (error) => {
      toast.error(
        error?.message || "Failed to record supplier payment."
      );
    },
  });

  // FINALIZE

  const finalizeMutation = useMutation({
    mutationFn: finalizeSupplierInvoice,

    onSuccess: async (invoice, invoiceId) => {
      await refreshInvoices(invoiceId ?? invoice?.id);

      toast.success("Supplier invoice finalized successfully.");
    },

    onError: (error) => {
      toast.error(
        error?.message || "Failed to finalize supplier invoice."
      );
    },
  });

  // VOID

  const voidMutation = useMutation({
    mutationFn: ({ invoiceId, reason }) =>
      voidSupplierInvoice(invoiceId, reason),

    onSuccess: async (invoice, variables) => {
      await refreshInvoices(
        variables.invoiceId ?? invoice?.id
      );

      toast.success("Supplier invoice voided successfully.");
    },

    onError: (error) => {
      toast.error(
        error?.message || "Failed to void supplier invoice."
      );
    },
  });

  return {
    createInvoice: createMutation.mutateAsync,
    updateInvoice: updateMutation.mutateAsync,
    attachReceipt: attachMutation.mutateAsync,
    detachReceipt: detachMutation.mutateAsync,
    recordPayment: paymentMutation.mutateAsync,
    finalizeInvoice: finalizeMutation.mutateAsync,
    voidInvoice: voidMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isAttaching: attachMutation.isPending,
    isDetaching: detachMutation.isPending,
    isRecordingPayment: paymentMutation.isPending,
    isFinalizing: finalizeMutation.isPending,
    isVoiding: voidMutation.isPending,
  };
}

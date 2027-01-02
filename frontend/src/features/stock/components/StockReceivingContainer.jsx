
"use client";

import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import StockReceivingPage from "./StockReceivingPage";

import {
  useStockReceipts,
  useStockReceiptMutations,
  stockReceiptKeys,
} from "../hooks/useStockReceipts";

import {
  getStockReceiptById,
  previewStockReceiptImport,
} from "../api/stock-receipt.api";

import {
  useSuppliers,
  useSupplierMutations,
  supplierKeys,
} from "@/features/suppliers/hooks/useSuppliers";

import {
  useAllProducts,
  productKeys,
} from "@/features/products/hooks/useProducts";

import {
  useSupplierInvoices,
  useSupplierInvoiceMutations,
  supplierInvoiceKeys,
} from "@/features/supplier-invoices/hooks/useSupplierInvoices";

import {
  findSupplierInvoiceByReference,
  reopenSupplierInvoice,
} from "@/features/supplier-invoices/api/supplier-invoice.api";

// --------------------------------------------------
// RESPONSE HELPERS
// --------------------------------------------------

const extractList = (response, key) => {
  if (Array.isArray(response)) return response;

  return (
    response?.[key] ??
    response?.data?.[key] ??
    response?.items ??
    response?.data?.items ??
    []
  );
};

const extractInvoice = (response) => {
  if (!response) return null;

  if (response.invoice) return response.invoice;
  if (response.data?.invoice) return response.data.invoice;

  if (response.data?.data?.invoice) {
    return response.data.data.invoice;
  }

  if (response.data?.id) return response.data;
  if (response.id) return response;

  return null;
};

// --------------------------------------------------
// CONTAINER
// --------------------------------------------------

export default function StockReceivingContainer({
  canManagePrices = false,
}) {
  const queryClient = useQueryClient();

  // --------------------------------------------------
  // QUERIES
  // --------------------------------------------------

  const receiptsQuery = useStockReceipts();

  const suppliersQuery = useSuppliers({
    includeInactive: true,
  });

  const productsQuery = useAllProducts();

  const invoicesQuery = useSupplierInvoices({
    limit: 100,
  });

  // --------------------------------------------------
  // MUTATIONS
  // --------------------------------------------------

  const {
    createReceipt,
    updateReceipt,
    deleteReceipt,
    postReceipt,
    isCreating: isCreatingReceipt,
    isUpdating: isUpdatingReceipt,
    isDeleting: isDeletingReceipt,
    isPosting,
  } = useStockReceiptMutations();

  const {
    createSupplier,
    isCreating: isCreatingSupplier,
  } = useSupplierMutations();

  const {
    createInvoice,
    attachReceipt,
    isCreating: isCreatingInvoice,
    isAttaching: isAttachingInvoice,
  } = useSupplierInvoiceMutations();

  // --------------------------------------------------
  // NORMALIZED DATA
  // --------------------------------------------------

  const receipts = extractList(
    receiptsQuery.data,
    "receipts"
  );

  const suppliers = extractList(
    suppliersQuery.data,
    "suppliers"
  );

  const products = useMemo(() => {
    const data = productsQuery.data;

    if (Array.isArray(data)) {
      return data;
    }

    return extractList(data, "products");
  }, [productsQuery.data]);

  const invoices = extractList(
    invoicesQuery.data,
    "invoices"
  );

  const openInvoices = useMemo(
    () =>
      invoices.filter(
        (invoice) =>
          String(invoice.status ?? "").toUpperCase() === "OPEN"
      ),
    [invoices]
  );

  // --------------------------------------------------
  // RECEIPT ACTIONS
  // --------------------------------------------------

  const handleCreate = async (payload) => {
    return createReceipt(payload);
  };

  const handleUpdate = async (receiptId, payload) => {
    return updateReceipt({
      receiptId,
      data: payload,
    });
  };

  const handleDelete = async (receiptId) => {
    if (!receiptId) {
      throw new Error("Stock receipt ID is required.");
    }

    const result = await deleteReceipt(receiptId);

    await queryClient.removeQueries({
      queryKey: stockReceiptKeys.detail(receiptId),
      exact: true,
    });

    await queryClient.invalidateQueries({
      queryKey: stockReceiptKeys.all,
    });

    return result;
  };

  // --------------------------------------------------
  // BULK IMPORT PREVIEW
  // --------------------------------------------------

  const handlePreviewImport = async (file, signal) => {
    if (!file) {
      throw new Error("Please select an Excel or PDF document.");
    }

    return previewStockReceiptImport(file, signal);
  };

  // --------------------------------------------------
  // QUICK SUPPLIER CREATION
  // --------------------------------------------------

  const handleCreateSupplier = async (payload) => {
    const result = await createSupplier(payload);

    await queryClient.invalidateQueries({
      queryKey: supplierKeys.all,
    });

    return result;
  };

  // --------------------------------------------------
  // SUPPLIER INVOICE ACTIONS
  // --------------------------------------------------

  const refreshInvoices = async () => {
    await queryClient.invalidateQueries({
      queryKey: supplierInvoiceKeys.all,
    });
  };

  const handleCreateInvoice = async (payload) => {
    const result = await createInvoice(payload);

    await refreshInvoices();

    return result;
  };

  // --------------------------------------------------
  // FIND EXISTING INVOICE BY SUPPLIER + REFERENCE
  // --------------------------------------------------

  const handleFindInvoiceByReference = async ({
    supplierId,
    supplierInvoiceNumber,
  }) => {
    if (!supplierId || !supplierInvoiceNumber?.trim()) {
      return null;
    }

    const response = await findSupplierInvoiceByReference({
      supplierId,
      supplierInvoiceNumber: supplierInvoiceNumber.trim(),
    });

    return extractInvoice(response);
  };

  // --------------------------------------------------
  // REOPEN FINALIZED INVOICE
  // --------------------------------------------------

  const handleReopenInvoice = async (invoiceId, reason) => {
    if (!invoiceId) {
      throw new Error("Supplier invoice ID is required.");
    }

    if (!reason?.trim() || reason.trim().length < 5) {
      throw new Error(
        "Please provide a reopening reason of at least 5 characters."
      );
    }

    const response = await reopenSupplierInvoice(
      invoiceId,
      reason.trim()
    );

    await refreshInvoices();

    toast.success(
      "Supplier invoice reopened. Existing payment records have been preserved."
    );

    return extractInvoice(response) || response;
  };

  // --------------------------------------------------
  // ATTACH POSTED RECEIPT TO INVOICE
  // --------------------------------------------------

  const handleAttachReceipt = async (invoiceId, receiptId) => {
    if (!invoiceId || !receiptId) {
      throw new Error(
        "A supplier invoice and stock receipt are required."
      );
    }

    const result = await attachReceipt({
      invoiceId,
      receiptId,
    });

    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: supplierInvoiceKeys.all,
      }),
      queryClient.invalidateQueries({
        queryKey: stockReceiptKeys.all,
      }),
    ]);

    return result;
  };

  // --------------------------------------------------
  // POST RECEIPT + ATTACH TO INVOICE
  // --------------------------------------------------

  const handlePost = async (receiptId, invoiceId = null) => {
    if (!receiptId) {
      throw new Error("Stock receipt ID is required.");
    }

    if (!invoiceId) {
      throw new Error(
        "Select an open supplier invoice before posting this receipt."
      );
    }

    // Post the receipt exactly once.
    const result = await postReceipt(receiptId);

    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["inventory"],
      }),
      queryClient.invalidateQueries({
        queryKey: productKeys.all,
      }),
      queryClient.invalidateQueries({
        queryKey: stockReceiptKeys.all,
      }),
    ]);

    // Attach the already-posted receipt.
    try {
      await handleAttachReceipt(invoiceId, receiptId);

      toast.success(
        "Stock received and attached to supplier invoice."
      );

      return {
        receipt: result,
        invoiceAttached: true,
      };
    } catch (error) {
      toast.error(
        `Stock was received, but invoice attachment failed: ${
          error?.message || "Please retry the attachment."
        }`
      );

      return {
        receipt: result,
        invoiceAttached: false,
        attachmentError: error?.message || null,
      };
    }
  };

  // --------------------------------------------------
  // FETCH RECEIPT DETAILS
  // --------------------------------------------------

  const handleFetchReceipt = async (receiptId) => {
    return queryClient.fetchQuery({
      queryKey: stockReceiptKeys.detail(receiptId),

      queryFn: ({ signal }) =>
        getStockReceiptById(receiptId, signal),

      staleTime: 0,
    });
  };

  // --------------------------------------------------
  // PRICE UPDATES
  // --------------------------------------------------

  const handlePricesUpdated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: stockReceiptKeys.all,
      }),
      queryClient.invalidateQueries({
        queryKey: productKeys.all,
      }),
      queryClient.invalidateQueries({
        queryKey: ["inventory"],
      }),
    ]);
  };

  // --------------------------------------------------
  // LOADING / ERROR / RETRY
  // --------------------------------------------------

  const isLoading =
    receiptsQuery.isLoading ||
    suppliersQuery.isLoading ||
    productsQuery.isLoading ||
    invoicesQuery.isLoading;

  const error =
    receiptsQuery.error ||
    suppliersQuery.error ||
    productsQuery.error ||
    invoicesQuery.error;

  const retry = async () => {
    await Promise.all([
      receiptsQuery.refetch(),
      suppliersQuery.refetch(),
      productsQuery.refetch(),
      invoicesQuery.refetch(),
    ]);
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <StockReceivingPage
      receipts={receipts}
      suppliers={suppliers}
      products={products}
      invoices={invoices}
      openInvoices={openInvoices}
      isLoading={isLoading}
      isSaving={isCreatingReceipt || isUpdatingReceipt}
      isPosting={isPosting}
      isDeleting={isDeletingReceipt}
      isCreatingSupplier={isCreatingSupplier}
      isCreatingInvoice={isCreatingInvoice}
      isAttachingInvoice={isAttachingInvoice}
      error={error}
      canManagePrices={canManagePrices}
      onCreate={handleCreate}
      onUpdate={handleUpdate}
      onDelete={handleDelete}
      onPost={handlePost}
      onCreateSupplier={handleCreateSupplier}
      onCreateInvoice={handleCreateInvoice}
      onFindInvoiceByReference={handleFindInvoiceByReference}
      onReopenInvoice={handleReopenInvoice}
      onAttachReceipt={handleAttachReceipt}
      onFetchReceipt={handleFetchReceipt}
      onPricesUpdated={handlePricesUpdated}
      onPreviewImport={handlePreviewImport}
      onRetry={retry}
    />
  );
}

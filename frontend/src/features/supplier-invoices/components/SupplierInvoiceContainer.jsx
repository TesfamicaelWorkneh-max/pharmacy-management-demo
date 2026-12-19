
"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  useSupplierInvoices,
  useSupplierInvoice,
  useSupplierInvoicePayments,
  useSupplierInvoiceMutations,
} from "../hooks/useSupplierInvoices";

import {
  useStockReceipts,
  stockReceiptKeys,
} from "@/features/stock/hooks/useStockReceipts";

import { getStockReceiptById } from "@/features/stock/api/stock-receipt.api";

import { useSuppliers } from "@/features/suppliers/hooks/useSuppliers";

import SupplierInvoiceManagement from "./SupplierInvoiceManagement";

export default function SupplierInvoiceContainer() {
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    search: "",
    status: "",
    supplierId: "",
  });

  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);

  // ==================================================
  // QUERIES
  // ==================================================

  const invoicesQuery = useSupplierInvoices(filters);

  const invoiceQuery = useSupplierInvoice(selectedInvoiceId, {
    enabled: Boolean(selectedInvoiceId),
  });

  const paymentsQuery = useSupplierInvoicePayments(selectedInvoiceId, {
    enabled: Boolean(selectedInvoiceId),
  });

  const receiptsQuery = useStockReceipts();

  const suppliersQuery = useSuppliers({
    includeInactive: true,
  });

  // ==================================================
  // MUTATIONS
  // ==================================================

  const mutations = useSupplierInvoiceMutations();

  // ==================================================
  // NORMALIZED DATA
  // ==================================================

  const invoices = invoicesQuery.data?.invoices ?? [];

  const pagination = invoicesQuery.data?.pagination ?? {
    page: filters.page,
    limit: filters.limit,
    total: invoicesQuery.data?.total ?? invoices.length,
    totalPages: Math.max(
      1,
      Math.ceil(
        (invoicesQuery.data?.total ?? invoices.length) /
          filters.limit
      )
    ),
  };

  const receipts = Array.isArray(receiptsQuery.data)
    ? receiptsQuery.data
    : receiptsQuery.data?.receipts ?? [];

  const suppliers = Array.isArray(suppliersQuery.data)
    ? suppliersQuery.data
    : suppliersQuery.data?.suppliers ?? [];

  const selectedInvoice = invoiceQuery.data ?? null;

  const payments = paymentsQuery.data?.payments ?? [];

  // The backend returns payment summary fields at the top level,
  // not necessarily inside a `summary` property.
  const paymentSummary = useMemo(() => {
    const paymentData = paymentsQuery.data;

    if (paymentData?.summary) {
      return paymentData.summary;
    }

    if (
      paymentData &&
      (
        paymentData.paidAmount !== undefined ||
        paymentData.outstandingAmount !== undefined ||
        paymentData.paymentStatus !== undefined ||
        paymentData.paymentCount !== undefined
      )
    ) {
      return paymentData;
    }

    return selectedInvoice?.paymentSummary ?? null;
  }, [paymentsQuery.data, selectedInvoice]);

  // ==================================================
  // RECEIPT AVAILABILITY
  // ==================================================

  // Only posted receipts that have not already been attached
  // to another supplier invoice can be selected.
  const availableReceipts = useMemo(
    () =>
      receipts.filter(
        (receipt) =>
          receipt.status === "POSTED" &&
          !receipt.supplierInvoiceId
      ),
    [receipts]
  );

  // A supplier invoice can only receive receipts from its supplier.
  const eligibleReceipts = useMemo(() => {
    if (!selectedInvoice?.supplierId) {
      return [];
    }

    return availableReceipts.filter(
      (receipt) =>
        receipt.supplierId === selectedInvoice.supplierId
    );
  }, [availableReceipts, selectedInvoice?.supplierId]);

  // ==================================================
  // FILTERS
  // ==================================================

  const handleFiltersChange = (nextFilters) => {
    setFilters((current) => ({
      ...current,
      ...nextFilters,
      page:
        nextFilters.page !== undefined
          ? nextFilters.page
          : 1,
    }));
  };

  // ==================================================
  // INVOICE ACTIONS
  // ==================================================

  const handleCreateInvoice = async (data) => {
    const invoice = await mutations.createInvoice(data);

    if (invoice?.id) {
      setSelectedInvoiceId(invoice.id);
    }

    return invoice;
  };

  const handleUpdateInvoice = async (invoiceId, data) => {
    return mutations.updateInvoice({
      invoiceId,
      data,
    });
  };

  const handleAttachReceipt = async (receiptId) => {
    if (!selectedInvoiceId || !receiptId) {
      return;
    }

    return mutations.attachReceipt({
      invoiceId: selectedInvoiceId,
      receiptId,
    });
  };

  const handleDetachReceipt = async (receiptId) => {
    if (!selectedInvoiceId || !receiptId) {
      return;
    }

    return mutations.detachReceipt({
      invoiceId: selectedInvoiceId,
      receiptId,
    });
  };

  const handleRecordPayment = async (data) => {
    if (!selectedInvoiceId) {
      return;
    }

    return mutations.recordPayment({
      invoiceId: selectedInvoiceId,
      data,
    });
  };

  const handleFinalizeInvoice = async () => {
    if (!selectedInvoiceId) {
      return;
    }

    return mutations.finalizeInvoice(selectedInvoiceId);
  };

  const handleVoidInvoice = async (reason) => {
    if (!selectedInvoiceId) {
      return;
    }

    return mutations.voidInvoice({
      invoiceId: selectedInvoiceId,
      reason,
    });
  };

  // ==================================================
  // DETAIL ACTIONS
  // ==================================================

  const handleOpenInvoice = (invoiceId) => {
    setSelectedInvoiceId(invoiceId);
  };

  const handleCloseInvoice = () => {
    setSelectedInvoiceId(null);
  };

  const handleFetchReceipt = async (receiptId) => {
    return queryClient.fetchQuery({
      queryKey: stockReceiptKeys.detail(receiptId),
      queryFn: ({ signal }) =>
        getStockReceiptById(receiptId, signal),
      staleTime: 0,
    });
  };

  // ==================================================
  // RETRY
  // ==================================================

  const handleRetry = async () => {
    const requests = [
      invoicesQuery.refetch(),
      receiptsQuery.refetch(),
      suppliersQuery.refetch(),
    ];

    if (selectedInvoiceId) {
      requests.push(
        invoiceQuery.refetch(),
        paymentsQuery.refetch()
      );
    }

    await Promise.all(requests);
  };

  // ==================================================
  // LOADING AND ERROR STATES
  // ==================================================

  const isLoading =
    invoicesQuery.isLoading ||
    receiptsQuery.isLoading ||
    suppliersQuery.isLoading;

  const error =
    invoicesQuery.error ||
    receiptsQuery.error ||
    suppliersQuery.error;

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <SupplierInvoiceManagement
      invoices={invoices}
      pagination={pagination}
      filters={filters}
      suppliers={suppliers}
      availableReceipts={availableReceipts}
      eligibleReceipts={eligibleReceipts}
      selectedInvoice={selectedInvoice}
      payments={payments}
      paymentSummary={paymentSummary}
      isLoading={isLoading}
      isLoadingDetails={invoiceQuery.isLoading}
      isLoadingPayments={paymentsQuery.isLoading}
      isError={Boolean(error)}
      error={error}
      isCreating={mutations.isCreating}
      isUpdating={mutations.isUpdating}
      isAttaching={mutations.isAttaching}
      isDetaching={mutations.isDetaching}
      isRecordingPayment={mutations.isRecordingPayment}
      isFinalizing={mutations.isFinalizing}
      isVoiding={mutations.isVoiding}
      onFiltersChange={handleFiltersChange}
      onCreateInvoice={handleCreateInvoice}
      onUpdateInvoice={handleUpdateInvoice}
      onOpenInvoice={handleOpenInvoice}
      onCloseInvoice={handleCloseInvoice}
      onAttachReceipt={handleAttachReceipt}
      onDetachReceipt={handleDetachReceipt}
      onRecordPayment={handleRecordPayment}
      onFinalizeInvoice={handleFinalizeInvoice}
      onVoidInvoice={handleVoidInvoice}
      onFetchReceipt={handleFetchReceipt}
      onRetry={handleRetry}
    />
  );
}

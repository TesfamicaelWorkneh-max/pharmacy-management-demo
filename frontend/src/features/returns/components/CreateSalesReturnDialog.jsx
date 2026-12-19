
"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  X,
  RotateCcw,
  Search,
  Package,
  ShoppingCart,
  CheckCircle2,
  Plus,
  Trash2,
  Loader2,
  ClipboardList,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";

import {
  useEligibleReturnItems,
  useCreateSaleReturn,
} from "../hooks/useReturns";

import { useSalesOrders } from "@/features/sales/hooks/useSales";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const CONDITIONS = [
  { value: "SEALED", label: "Sealed" },
  { value: "OPENED", label: "Opened" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "DEFECTIVE", label: "Defective" },
  { value: "EXPIRED", label: "Expired" },
  { value: "OTHER", label: "Other" },
];

const COMPLETED_SALES_PARAMS = {
  page: 1,
  limit: 100,
  status: "CONVERTED_TO_SALE",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Addis_Ababa",
  }).format(new Date(date));
};

const formatCurrency = (amount) => {
  const value = Number(amount ?? 0);

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
};

// Each product can have multiple batch allocations.
// Each allocation is independently returnable.
const getEligibleAllocations = (items) =>
  items.flatMap((item) =>
    (item.allocations ?? [])
      .filter(
        (allocation) =>
          Number(allocation.returnableBaseQuantity ?? 0) > 0
      )
      .map((allocation) => ({
        allocationId: allocation.allocationId,
        saleItemId: item.saleItemId,
        productName: item.productName ?? "Product",
        sku: item.sku ?? "",
        unitName: item.unitName ?? "",
        unitAbbreviation: item.unitAbbreviation ?? "",
        productBatchId: allocation.productBatchId,
        batchNumber: allocation.batchNumber ?? "—",
        batchStatus: allocation.batchStatus,
        expiryDate: allocation.expiryDate,
        allocatedBaseQuantity: Number(
          allocation.allocatedBaseQuantity ?? 0
        ),
        previouslyReservedBaseQuantity: Number(
          allocation.previouslyReservedBaseQuantity ?? 0
        ),
        returnableBaseQuantity: Number(
          allocation.returnableBaseQuantity ?? 0
        ),
        sellingPricePerSaleUnit: Number(
          allocation.sellingPricePerSaleUnit ?? 0
        ),
        lineAmount: Number(allocation.lineAmount ?? 0),
      }))
  );

const getReturnableQuantity = (allocation) =>
  Number(allocation.returnableBaseQuantity ?? 0);

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function CreateSalesReturnDialog({ open, onClose }) {
  const [saleId, setSaleId] = useState("");
  const [loadedSaleId, setLoadedSaleId] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);

  const completedSalesQuery = useSalesOrders(COMPLETED_SALES_PARAMS);

  const eligibleQuery = useEligibleReturnItems(loadedSaleId);
  const createMutation = useCreateSaleReturn();

  const completedResponse =
    completedSalesQuery.data?.data ?? completedSalesQuery.data;

  const completedOrders = Array.isArray(completedResponse?.orders)
    ? completedResponse.orders
    : [];

  // Use actual Sale IDs, not SalesOrder IDs.
  const saleOptions = completedOrders
    .filter(
      (order) =>
        order.status === "CONVERTED_TO_SALE" &&
        order.sale?.id
    )
    .map((order) => ({
      value: order.sale.id,
      label: `${order.sale.saleNumber} · ${formatDate(
        order.sale.soldAt
      )} · ${formatCurrency(order.sale.totalAmount)}`,
      sale: order.sale,
      order,
    }));

  const selectedSale =
    saleOptions.find((option) => option.value === saleId) ?? null;

  const result = eligibleQuery.data?.data;
  const sale = result?.sale ?? null;

  const saleItems = Array.isArray(result?.items) ? result.items : [];

  // Flatten product allocations into individual returnable rows.
  const eligibleItems = getEligibleAllocations(saleItems);

  if (!open) return null;

  // --------------------------------------------------
  // CLOSE
  // --------------------------------------------------

  const handleClose = () => {
    if (createMutation.isPending) return;
    onClose();
  };

  // --------------------------------------------------
  // SALE SELECTION
  // --------------------------------------------------

  const handleSaleChange = (option) => {
    const nextSaleId = option?.value ?? "";

    setSaleId(nextSaleId);

    if (nextSaleId !== loadedSaleId) {
      setLoadedSaleId("");
      setSelectedItems([]);
      setProductSearch("");
    }
  };

  const handleLoadSale = () => {
    if (!saleId) {
      toast.error("Select a completed sale first.");
      return;
    }

    if (saleId === loadedSaleId) {
      eligibleQuery.refetch();
      return;
    }

    setSelectedItems([]);
    setProductSearch("");
    setLoadedSaleId(saleId);
  };

  // --------------------------------------------------
  // ITEM MANAGEMENT
  // --------------------------------------------------

  const addItem = (allocation) => {
    const allocationId = allocation.allocationId;
    const maxQuantity = getReturnableQuantity(allocation);

    if (!allocationId) {
      toast.error(
        "This batch is missing its allocation reference. Please refresh and try again."
      );
      return;
    }

    if (selectedItems.some(
      (selected) => selected.allocationId === allocationId
    )) {
      toast.info("Item already added.");
      return;
    }

    if (maxQuantity <= 0) {
      toast.error("No returnable quantity available.");
      return;
    }

    setSelectedItems((previous) => [
      ...previous,
      {
        allocationId,
        quantity: "1",
        itemCondition: "SEALED",
        maxQuantity,
        label: allocation.productName,
        sku: allocation.sku,
        batchNumber: allocation.batchNumber,
        unitName: allocation.unitName,
        unitAbbreviation: allocation.unitAbbreviation,
      },
    ]);
  };

  const updateItem = (allocationId, changes) => {
    setSelectedItems((previous) =>
      previous.map((item) =>
        item.allocationId === allocationId
          ? { ...item, ...changes }
          : item
      )
    );
  };

  const removeItem = (allocationId) => {
    setSelectedItems((previous) =>
      previous.filter((item) => item.allocationId !== allocationId)
    );
  };

  // --------------------------------------------------
  // SUBMIT
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!loadedSaleId || !sale) {
      toast.error("Load a valid sale first.");
      return;
    }

    if (!reason.trim()) {
      toast.error("Return reason is required.");
      return;
    }

    if (!selectedItems.length) {
      toast.error("Select at least one item.");
      return;
    }

    if (selectedItems.some((item) => !item.allocationId)) {
      toast.error(
        "One or more selected items have an invalid allocation reference."
      );
      return;
    }

    const invalidQuantity = selectedItems.some((item) => {
      const quantity = Number(item.quantity);

      return (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        quantity > item.maxQuantity
      );
    });

    if (invalidQuantity) {
      toast.error("Check the return quantities.");
      return;
    }

    try {
      await createMutation.mutateAsync({
        saleId: loadedSaleId,
        payload: {
          reason: reason.trim(),
          notes: notes.trim() || undefined,
          items: selectedItems.map((item) => ({
            allocationId: item.allocationId,
            quantity: item.quantity,
            itemCondition: item.itemCondition,
          })),
        },
      });

      toast.success(
        "Return request submitted for manager approval."
      );

      setSaleId("");
      setLoadedSaleId("");
      setReason("");
      setNotes("");
      setProductSearch("");
      setSelectedItems([]);

      onClose();
    } catch (error) {
      toast.error(
        error?.message || "Failed to submit return request."
      );
    }
  };

  // --------------------------------------------------
  // DERIVED DATA
  // --------------------------------------------------

  const selectedIds = new Set(
    selectedItems.map((item) => item.allocationId)
  );

  const filteredItems = eligibleItems.filter((item) => {
    const search = productSearch.trim().toLowerCase();

    if (!search) return true;

    return [
      item.productName,
      item.sku,
      item.batchNumber,
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(search)
    );
  });

  const selectedQuantity = selectedItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const canSubmit =
    !!sale &&
    !!selectedItems.length &&
    !!reason.trim() &&
    !createMutation.isPending &&
    selectedItems.every((item) => {
      const quantity = Number(item.quantity);

      return (
        !!item.allocationId &&
        Number.isFinite(quantity) &&
        quantity > 0 &&
        quantity <= item.maxQuantity
      );
    });

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5"
      onClick={handleClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
      >
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
              <RotateCcw size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Register Sales Return
              </h2>

              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Create a return request from a completed sale.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={createMutation.isPending}
            title="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* BODY */}

          <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
            {/* SALE LOOKUP */}

            <Section
              title="Find Original Sale"
              description="Select a completed sale to retrieve its returnable products."
              icon={Search}
            >
              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/20">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="min-w-0 flex-1">
                    <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                      Completed Sale
                    </label>

                    <Select
                      options={saleOptions}
                      value={selectedSale}
                      onChange={handleSaleChange}
                      isClearable
                      isSearchable
                      isLoading={completedSalesQuery.isLoading}
                      isDisabled={completedSalesQuery.isLoading}
                      placeholder={
                        completedSalesQuery.isLoading
                          ? "Loading completed sales..."
                          : "Search sale number..."
                      }
                      noOptionsMessage={() =>
                        completedSalesQuery.isError
                          ? "Could not load completed sales"
                          : "No completed sales found"
                      }
                      className="text-sm"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleLoadSale}
                    disabled={!saleId || eligibleQuery.isFetching}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {eligibleQuery.isFetching ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Search size={16} />
                    )}

                    {eligibleQuery.isFetching
                      ? "Loading..."
                      : "Load Sale"}
                  </button>
                </div>

                {completedSalesQuery.isError && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    <span>
                      {completedSalesQuery.error?.message ||
                        "Unable to load completed sales."}
                    </span>
                  </div>
                )}

                {!completedSalesQuery.isLoading &&
                  !completedSalesQuery.isError &&
                  saleOptions.length === 0 && (
                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                      No completed sales are available for your account.
                    </p>
                  )}

                {eligibleQuery.isError && loadedSaleId && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    <span>
                      {eligibleQuery.error?.message ||
                        "Unable to load eligible sale items."}
                    </span>
                  </div>
                )}

                {sale && (
                  <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/30 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400">
                        <CheckCircle2 size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-green-800 dark:text-green-400">
                          Sale loaded successfully
                        </p>

                        <p className="mt-0.5 text-xs text-green-700/80 dark:text-green-500">
                          {sale.saleNumber || sale.id}
                          {sale.soldAt
                            ? ` · ${formatDate(sale.soldAt)}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <span className="self-start rounded-lg bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-800 dark:bg-green-900/50 dark:text-green-400 sm:self-auto">
                      {eligibleItems.length} returnable allocations
                    </span>
                  </div>
                )}
              </div>
            </Section>

            {sale && (
              <>
                {/* PRODUCTS */}

                <div className="grid items-start gap-6 lg:grid-cols-2">
                  {/* ELIGIBLE PRODUCTS */}

                  <Section
                    title="Eligible Products"
                    description="Select a batch allocation being returned."
                    icon={Package}
                  >
                    <div className="space-y-3">
                      <SearchInput
                        value={productSearch}
                        onChange={setProductSearch}
                        placeholder="Search product, SKU or batch..."
                      />

                      <div className="space-y-2">
                        {eligibleQuery.isFetching ? (
                          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-gray-200 dark:border-gray-800">
                            <Loader2
                              size={27}
                              className="animate-spin text-green-600"
                            />
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Loading products...
                            </p>
                          </div>
                        ) : filteredItems.length === 0 ? (
                          <EmptyState
                            icon={Package}
                            title="No eligible products found"
                            description="There are no matching returnable batch allocations."
                          />
                        ) : (
                          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                            {filteredItems.map((item) => {
                              const allocationId = item.allocationId;
                              const added = selectedIds.has(allocationId);
                              const quantity = getReturnableQuantity(item);

                              return (
                                <div
                                  key={allocationId}
                                  className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                                    added
                                      ? "border-green-200 bg-green-50/70 dark:border-green-900 dark:bg-green-950/20"
                                      : "border-gray-200 bg-white hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800/40"
                                  }`}
                                >
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                    <Package size={18} />
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                      {item.productName}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                      SKU: {item.sku || "—"} · Batch:{" "}
                                      {item.batchNumber}
                                    </p>

                                    <p className="mt-1 text-xs font-medium text-green-700 dark:text-green-400">
                                      Returnable: {quantity} base units
                                    </p>

                                    {item.expiryDate && (
                                      <p className="mt-1 text-xs text-gray-400">
                                        Expires: {formatDate(item.expiryDate)}
                                      </p>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => addItem(item)}
                                    disabled={added || quantity <= 0 || !allocationId}
                                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                                      added
                                        ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400"
                                        : "border border-gray-200 text-gray-700 hover:border-green-500 hover:bg-green-50 hover:text-green-700 dark:border-gray-700 dark:text-gray-300 dark:hover:border-green-700 dark:hover:bg-green-950/30 dark:hover:text-green-400"
                                    } disabled:cursor-not-allowed disabled:opacity-50`}
                                  >
                                    {added ? (
                                      <CheckCircle2 size={14} />
                                    ) : (
                                      <Plus size={14} />
                                    )}
                                    {added ? "Added" : "Add"}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </Section>

                  {/* SELECTED ITEMS */}

                  <Section
                    title="Selected Return Items"
                    description="Set return quantities and item conditions."
                    icon={ShoppingCart}
                    trailing={
                      <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-green-100 px-2 text-xs font-bold text-green-700 dark:bg-green-950/50 dark:text-green-400">
                        {selectedItems.length}
                      </span>
                    }
                  >
                    {selectedItems.length === 0 ? (
                      <EmptyState
                        icon={ShoppingCart}
                        title="No items selected"
                        description="Add products from the eligible products list."
                      />
                    ) : (
                      <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
                        {selectedItems.map((item, index) => {
                          const invalid =
                            !Number.isFinite(Number(item.quantity)) ||
                            Number(item.quantity) <= 0 ||
                            Number(item.quantity) > item.maxQuantity;

                          return (
                            <div
                              key={item.allocationId}
                              className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                            >
                              <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/30">
                                <div className="flex min-w-0 items-center gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-green-50 text-xs font-bold text-green-700 dark:bg-green-950/50 dark:text-green-400">
                                    {index + 1}
                                  </div>

                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                      {item.label}
                                    </p>
                                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                      Batch: {item.batchNumber}
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    removeItem(item.allocationId)
                                  }
                                  title="Remove item"
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>

                              <div className="grid gap-3 p-3 sm:grid-cols-2">
                                <div>
                                  <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-400">
                                    Return Quantity (base units)
                                  </label>

                                  <input
                                    type="number"
                                    min="0.001"
                                    max={item.maxQuantity}
                                    step="0.001"
                                    value={item.quantity}
                                    onChange={(event) =>
                                      updateItem(item.allocationId, {
                                        quantity: event.target.value,
                                      })
                                    }
                                    className={`h-10 w-full rounded-lg border bg-white px-3 text-sm text-gray-900 outline-none transition focus:ring-2 dark:bg-gray-900 dark:text-white ${
                                      invalid
                                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/10 dark:border-red-800"
                                        : "border-gray-200 focus:border-green-500 focus:ring-green-500/10 dark:border-gray-700"
                                    }`}
                                  />

                                  <p
                                    className={`mt-1 text-xs ${
                                      invalid
                                        ? "text-red-500"
                                        : "text-gray-400"
                                    }`}
                                  >
                                    Maximum: {item.maxQuantity}
                                  </p>
                                </div>

                                <div>
                                  <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-400">
                                    Item Condition
                                  </label>

                                  <Select
                                    options={CONDITIONS}
                                    value={
                                      CONDITIONS.find(
                                        (option) =>
                                          option.value === item.itemCondition
                                      ) || CONDITIONS[0]
                                    }
                                    onChange={(option) =>
                                      updateItem(item.allocationId, {
                                        itemCondition:
                                          option?.value || "SEALED",
                                      })
                                    }
                                    isSearchable={false}
                                    className="text-sm"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Section>
                </div>

                {/* RETURN INFORMATION */}

                <Section
                  title="Return Information"
                  description="Provide the reason and any additional information."
                  icon={ClipboardList}
                >
                  <div className="grid gap-4 rounded-xl border border-gray-200 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-800/20 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                        Return Reason
                        <span className="ml-1 text-red-500">*</span>
                      </label>

                      <input
                        required
                        value={reason}
                        onChange={(event) =>
                          setReason(event.target.value)
                        }
                        placeholder="Reason for customer return..."
                        className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                        Additional Notes
                        <span className="ml-1 font-normal text-gray-400">
                          (Optional)
                        </span>
                      </label>

                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(event) =>
                          setNotes(event.target.value)
                        }
                        placeholder="Optional return information..."
                        className="min-h-11 w-full resize-y rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
                      />
                    </div>
                  </div>
                </Section>
              </>
            )}
          </div>

          {/* FOOTER */}

          <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/70 px-5 py-4 dark:border-gray-800 dark:bg-gray-800/20 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {selectedItems.length} product
                {selectedItems.length === 1 ? "" : "s"} selected
              </p>

              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Total quantity:{" "}
                <span className="font-semibold text-gray-700 dark:text-gray-300">
                  {selectedQuantity.toLocaleString()}
                </span>
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleClose}
                disabled={createMutation.isPending}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                <X size={16} />
                Cancel
              </button>

              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit Return Request
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// --------------------------------------------------
// SECTION
// --------------------------------------------------

function Section({
  title,
  description,
  icon: Icon,
  trailing,
  children,
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {Icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              <Icon size={17} />
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              {title}
            </h3>

            {description && (
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {description}
              </p>
            )}
          </div>
        </div>

        {trailing}
      </div>

      {children}
    </section>
  );
}

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 px-5 py-8 text-center dark:border-gray-800">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-400 dark:bg-gray-800">
        <Icon size={21} />
      </div>

      <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
        {title}
      </p>

      <p className="mt-1 max-w-xs text-xs leading-5 text-gray-500 dark:text-gray-400">
        {description}
      </p>
    </div>
  );
}


"use client";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  X,
  Save,
  History,
  RefreshCw,
  Package,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

import BatchPriceSelectorDialog from "./BatchPriceSelectorDialog";

import {
  getBatchCurrentPrices,
  getBatchPriceHistory,
  updateBatchPrices,
} from "../api/batch-price.api";

import { formatCurrency } from "../utils/stock-receipt.utils";

export default function BatchPriceManagementDialog({
  open,
  onOpenChange,
  batch,
  receipt,
  onUpdated,
}) {
  // --------------------------------------------------
  // BATCH SELECTION
  // --------------------------------------------------

  const [batchSelectorOpen, setBatchSelectorOpen] =
    useState(false);

  const [selectedBatch, setSelectedBatch] = useState(null);

  // --------------------------------------------------
  // PRICE MANAGEMENT STATE
  // --------------------------------------------------

  const [currentData, setCurrentData] = useState(null);
  const [prices, setPrices] = useState({});
  const [reason, setReason] = useState("");

  const [history, setHistory] = useState([]);
  const [historyPagination, setHistoryPagination] = useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [showHistory, setShowHistory] = useState(false);

  const batchId = selectedBatch?.id;

  // --------------------------------------------------
  // CHECK WHETHER A UNIT PRICE IS CONFIGURED
  // --------------------------------------------------

  const isUnitPriceConfigured = (item) => {
    return (
      item.sellingPrice !== null &&
      item.sellingPrice !== undefined &&
      Number(item.sellingPrice) > 0
    );
  };

  // --------------------------------------------------
  // RESET PRICE MANAGEMENT
  // --------------------------------------------------

  const resetPriceManagement = () => {
    setCurrentData(null);
    setPrices({});
    setReason("");
    setHistory([]);
    setHistoryPagination(null);
    setShowHistory(false);
  };

  // --------------------------------------------------
  // HANDLE OPEN / CLOSE
  // --------------------------------------------------

  useEffect(() => {
    if (!open) {
      setBatchSelectorOpen(false);
      setSelectedBatch(null);
      resetPriceManagement();
      return;
    }

    if (batch?.id) {
      setSelectedBatch(batch);
      setBatchSelectorOpen(false);
      resetPriceManagement();
      return;
    }

    if (receipt) {
      setSelectedBatch(null);
      resetPriceManagement();
      setBatchSelectorOpen(true);
    }
  }, [open, batch?.id, receipt?.id]);

  // --------------------------------------------------
  // LOAD CURRENT PRICES
  // --------------------------------------------------

  const loadCurrentPrices = async (id = batchId) => {
    if (!id) return;

    setLoading(true);

    try {
      const data = await getBatchCurrentPrices(id);

      setCurrentData(data);

      const initialPrices = {};

      data.unitPrices.forEach((item) => {
        initialPrices[item.productUnitId] =
          item.sellingPrice == null
            ? ""
            : String(item.sellingPrice);
      });

      setPrices(initialPrices);
    } catch (error) {
      setCurrentData(null);

      toast.error(
        error.message || "Unable to load current batch prices."
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // LOAD PRICE HISTORY
  // --------------------------------------------------

  const loadHistory = async (page = 1) => {
    if (!batchId) return;

    setLoadingHistory(true);

    try {
      const data = await getBatchPriceHistory(batchId, {
        page,
        limit: 20,
      });

      setHistory(data.history || []);
      setHistoryPagination(data.pagination || null);
    } catch (error) {
      toast.error(
        error.message || "Unable to load price history."
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  // --------------------------------------------------
  // LOAD PRICES WHEN BATCH IS SELECTED
  // --------------------------------------------------

  useEffect(() => {
    if (open && batchId) {
      resetPriceManagement();
      loadCurrentPrices(batchId);
    }
  }, [open, batchId]);

  // --------------------------------------------------
  // HANDLE BATCH SELECTION
  // --------------------------------------------------

  const handleSelectBatch = ({ receipt, item, batch }) => {
    const nextBatch = {
      id: batch.id,
      batchNumber: batch.batchNumber || item.batchNumber,
      status: batch.status,
      productName:
        item.product?.name || item.productName || "",
      sku: item.product?.sku || "",
      receiptId: receipt.id,
    };

    setBatchSelectorOpen(false);
    setSelectedBatch(nextBatch);
  };

  // --------------------------------------------------
  // PRICE INPUT
  // --------------------------------------------------

  const handlePriceChange = (unitId, value) => {
    setPrices((current) => ({
      ...current,
      [unitId]: value,
    }));
  };

  // --------------------------------------------------
  // SAVE PRICES
  // --------------------------------------------------

  const handleSave = async (event) => {
    event.preventDefault();

    if (!currentData?.unitPrices?.length) {
      toast.error("No sellable units are available.");
      return;
    }

    const unitPrices = [];

    for (const item of currentData.unitPrices) {
      const value = String(
        prices[item.productUnitId] ?? ""
      ).trim();

      // Determine configuration using the actual API price.
      const isConfigured = isUnitPriceConfigured(item);

      // A missing price must be entered before saving.
      if (!isConfigured && value === "") {
        toast.error(
          `Enter a selling price for ${
            item.productUnit?.name || "the missing unit price"
          }.`
        );
        return;
      }

      // Existing prices cannot be cleared.
      if (isConfigured && value === "") {
        toast.error(
          `Selling price is required for ${
            item.productUnit?.name || "each configured unit"
          }.`
        );
        return;
      }

      if (
        !/^\d+(\.\d{1,2})?$/.test(value) ||
        Number(value) <= 0
      ) {
        toast.error(
          "Enter a valid positive price with up to 2 decimal places."
        );
        return;
      }

      const currentPrice =
        item.sellingPrice == null
          ? null
          : Number(item.sellingPrice);

      const newPrice = Number(value);

      // Avoid submitting unchanged configured prices.
      if (
        isConfigured &&
        currentPrice !== null &&
        Math.round(currentPrice * 100) ===
          Math.round(newPrice * 100)
      ) {
        continue;
      }

      unitPrices.push({
        productUnitId: item.productUnitId,
        sellingPrice: value,
      });
    }

    if (unitPrices.length === 0) {
      toast.info("There are no price changes to save.");
      return;
    }

    setSaving(true);

    try {
      const result = await updateBatchPrices(batchId, {
        reason: reason.trim() || null,
        unitPrices,
      });

      toast.success(
        result.message ||
          "Batch selling prices updated successfully."
      );

      await loadCurrentPrices(batchId);

      if (showHistory) {
        await loadHistory(1);
      }

      onUpdated?.(result);
    } catch (error) {
      toast.error(
        error.message || "Unable to update batch selling prices."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // HISTORY
  // --------------------------------------------------

  const toggleHistory = async () => {
    const next = !showHistory;

    setShowHistory(next);

    if (next && history.length === 0) {
      await loadHistory(1);
    }
  };

  const changeHistoryPage = async (page) => {
    await loadHistory(page);
  };

  // --------------------------------------------------
  // FORMAT DATE
  // --------------------------------------------------

  const formatDateTime = (value) => {
    if (!value) return "—";

    return new Intl.DateTimeFormat("en-ET", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  };

  // --------------------------------------------------
  // SUMMARY
  // --------------------------------------------------

  const configuredCount =
    currentData?.unitPrices?.filter(
      isUnitPriceConfigured
    ).length || 0;

  const missingCount =
    currentData?.unitPrices?.filter(
      (item) => !isUnitPriceConfigured(item)
    ).length || 0;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <>
      <Dialog.Root
        open={open && Boolean(selectedBatch)}
        onOpenChange={onOpenChange}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[130] bg-black/50 backdrop-blur-sm" />

          <Dialog.Content className="fixed left-1/2 top-1/2 z-[131] flex max-h-[92vh] w-[calc(100%-1rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900 sm:w-[calc(100%-2rem)]">
            {/* HEADER */}

            <div className="flex items-start justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <div>
                <Dialog.Title className="text-lg font-bold text-gray-900 dark:text-white">
                  Manage selling prices
                </Dialog.Title>

                <Dialog.Description className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Configure missing prices and update existing
                  prices for this specific batch.
                </Dialog.Description>
              </div>

              <Dialog.Close className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800">
                <X size={19} />
              </Dialog.Close>
            </div>

            {/* CONTENT */}

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
              {/* BATCH INFORMATION */}

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                <div className="flex items-center gap-2">
                  <Package
                    size={17}
                    className="text-green-700 dark:text-green-400"
                  />

                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    {currentData?.batch?.productName ||
                      selectedBatch?.productName ||
                      "Product"}
                  </h3>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">
                      Batch number
                    </p>

                    <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                      {currentData?.batch?.batchNumber ||
                        selectedBatch?.batchNumber ||
                        "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500 dark:text-gray-400">
                      SKU
                    </p>

                    <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                      {currentData?.batch?.sku ||
                        selectedBatch?.sku ||
                        "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* LOADING */}

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
                  <RefreshCw
                    size={17}
                    className="animate-spin"
                  />
                  Loading current prices...
                </div>
              ) : currentData ? (
                <form
                  id="batch-price-form"
                  onSubmit={handleSave}
                >
                  {/* PRICE SUMMARY */}

                  <div className="mb-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/30">
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          size={15}
                          className="text-green-700 dark:text-green-400"
                        />

                        <p className="text-xs text-green-800 dark:text-green-300">
                          Configured
                        </p>
                      </div>

                      <p className="mt-2 text-xl font-bold text-green-800 dark:text-green-300">
                        {configuredCount}
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                      <div className="flex items-center gap-2">
                        <AlertCircle
                          size={15}
                          className="text-amber-700 dark:text-amber-400"
                        />

                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          Missing prices
                        </p>
                      </div>

                      <p className="mt-2 text-xl font-bold text-amber-800 dark:text-amber-300">
                        {missingCount}
                      </p>
                    </div>
                  </div>

                  {/* PRICE LIST */}

                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Selling prices by unit
                      </h3>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Each batch must have a configured price
                        for every unit used during checkout.
                      </p>
                    </div>

                    {currentData.unitPrices.map((item) => {
                      const configured =
                        isUnitPriceConfigured(item);

                      return (
                        <div
                          key={item.productUnitId}
                          className={`grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_180px] ${
                            configured
                              ? "border-gray-200 dark:border-gray-800"
                              : "border-amber-300 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20"
                          }`}
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                {item.productUnit?.name || "Unit"}
                              </p>

                              {item.productUnit?.isBaseUnit && (
                                <span className="rounded-md bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">
                                  Base unit
                                </span>
                              )}

                              {configured ? (
                                <span className="rounded-md bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">
                                  Configured
                                </span>
                              ) : (
                                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                  Not configured
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {item.productUnit?.abbreviation || "—"}
                              {" · "}
                              Current:{" "}
                              {configured
                                ? formatCurrency(item.sellingPrice)
                                : "No price"}
                            </p>
                          </div>

                          <div>
                            <label
                              htmlFor={`price-${item.productUnitId}`}
                              className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300"
                            >
                              {configured
                                ? "Selling price"
                                : "Set selling price"}
                            </label>

                            <input
                              id={`price-${item.productUnitId}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              required
                              value={
                                prices[item.productUnitId] ?? ""
                              }
                              onChange={(event) =>
                                handlePriceChange(
                                  item.productUnitId,
                                  event.target.value
                                )
                              }
                              placeholder={
                                configured
                                  ? "Enter price"
                                  : "Configure price"
                              }
                              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 dark:bg-gray-900 dark:text-white ${
                                configured
                                  ? "border-gray-200 focus:border-green-600 focus:ring-green-100 dark:border-gray-700 dark:focus:ring-green-950"
                                  : "border-amber-300 focus:border-amber-600 focus:ring-amber-100 dark:border-amber-800 dark:focus:ring-amber-950"
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* REASON */}

                  <div className="mt-5">
                    <label
                      htmlFor="batch-price-reason"
                      className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300"
                    >
                      Reason for price change (optional)
                    </label>

                    <textarea
                      id="batch-price-reason"
                      rows={3}
                      maxLength={500}
                      value={reason}
                      onChange={(event) =>
                        setReason(event.target.value)
                      }
                      placeholder="Example: Supplier cost changed or initial unit price configuration..."
                      className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-green-950"
                    />
                  </div>
                </form>
              ) : (
                <p className="py-8 text-center text-sm text-gray-500">
                  Current batch prices could not be loaded.
                </p>
              )}

              {/* HISTORY */}

              <div className="border-t border-gray-200 pt-4 dark:border-gray-800">
                <button
                  type="button"
                  onClick={toggleHistory}
                  className="flex w-full items-center justify-between rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <span className="flex items-center gap-2">
                    <History size={17} />
                    Price change history
                  </span>

                  <span>{showHistory ? "Hide" : "Show"}</span>
                </button>

                {showHistory && (
                  <div className="mt-3 space-y-3">
                    {loadingHistory ? (
                      <p className="py-5 text-center text-xs text-gray-500">
                        Loading price history...
                      </p>
                    ) : history.length === 0 ? (
                      <p className="rounded-xl bg-gray-50 p-5 text-center text-xs text-gray-500 dark:bg-gray-950">
                        No price changes have been recorded for this batch.
                      </p>
                    ) : (
                      <>
                        {history.map((entry) => (
                          <div
                            key={entry.id}
                            className="rounded-xl border border-gray-200 p-3 dark:border-gray-800"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {entry.productUnit?.name || "Unit"}
                                </p>

                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  {formatCurrency(entry.oldSellingPrice)}
                                  {" → "}
                                  <span className="font-semibold text-green-700 dark:text-green-400">
                                    {formatCurrency(entry.newSellingPrice)}
                                  </span>
                                </p>
                              </div>

                              <span className="text-[11px] text-gray-500">
                                {formatDateTime(entry.createdAt)}
                              </span>
                            </div>

                            {entry.reason && (
                              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                                Reason: {entry.reason}
                              </p>
                            )}

                            <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">
                              Changed by:{" "}
                              {entry.changedBy?.username || "—"}
                            </p>
                          </div>
                        ))}

                        {historyPagination?.totalPages > 1 && (
                          <div className="flex items-center justify-between pt-2">
                            <button
                              type="button"
                              disabled={
                                historyPagination.page <= 1
                              }
                              onClick={() =>
                                changeHistoryPage(
                                  historyPagination.page - 1
                                )
                              }
                              className="rounded-lg border border-gray-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-gray-700"
                            >
                              Previous
                            </button>

                            <span className="text-xs text-gray-500">
                              Page {historyPagination.page} of{" "}
                              {historyPagination.totalPages}
                            </span>

                            <button
                              type="button"
                              disabled={
                                historyPagination.page >=
                                historyPagination.totalPages
                              }
                              onClick={() =>
                                changeHistoryPage(
                                  historyPagination.page + 1
                                )
                              }
                              className="rounded-lg border border-gray-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-gray-700"
                            >
                              Next
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* FOOTER */}

            <div className="flex flex-col-reverse gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:justify-end dark:border-gray-800">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Close
                </button>
              </Dialog.Close>

              <button
                type="submit"
                form="batch-price-form"
                disabled={loading || saving || !currentData}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw
                    size={16}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={16} />
                )}

                {saving ? "Saving..." : "Save prices"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* BATCH SELECTOR */}

      <BatchPriceSelectorDialog
        open={batchSelectorOpen}
        onOpenChange={(nextOpen) => {
          setBatchSelectorOpen(nextOpen);

          if (!nextOpen && !selectedBatch) {
            onOpenChange(false);
          }
        }}
        receipt={receipt}
        onSelectBatch={handleSelectBatch}
      />
    </>
  );
}

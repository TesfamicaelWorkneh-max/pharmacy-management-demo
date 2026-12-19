
"use client";

import {
  Package,
  Tags,
  CalendarDays,
  X,
} from "lucide-react";

const formatQuantity = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });

const formatDate = (value) => {
  if (!value) return "Not specified";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not specified"
    : date.toLocaleDateString();
};

const getProductName = (item) =>
  item?.product?.name ||
  item?.productName ||
  "Unnamed product";

const getProductSku = (item) =>
  item?.product?.sku ||
  item?.sku ||
  "No SKU";

const getBatchNumber = (item) =>
  item?.productBatch?.batchNumber ||
  item?.batchNumber ||
  "Unnamed batch";

export default function BatchPriceSelectorDialog({
  open,
  onOpenChange,
  receipt,
  onSelectBatch,
}) {
  if (!open) return null;

  const items = (receipt?.items || []).filter(
    (item) => item?.productBatch?.id
  );

  const close = () => onOpenChange?.(false);

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 p-3 sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900">
        {/* HEADER */}

        <div className="flex items-start justify-between gap-4 border-b border-gray-200 p-5 dark:border-gray-800">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-green-100 p-2 text-green-700 dark:bg-green-950/50 dark:text-green-400">
                <Tags size={20} />
              </div>

              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Select Product Batch
              </h2>
            </div>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Choose the exact product batch whose selling prices
              you want to manage.
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Receipt: {receipt?.receiptNumber || "Stock receipt"}
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Close batch selector"
          >
            <X size={18} />
          </button>
        </div>

        {/* BATCH LIST */}

        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
              <Package size={28} className="mx-auto text-gray-400" />

              <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                No batches found
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                This receipt has no linked product batches.
              </p>
            </div>
          ) : (
            items.map((item, index) => {
              const batch = item.productBatch;

              const status = batch.status || "UNKNOWN";

              const isActive = status === "ACTIVE";

              return (
                <article
                  key={`${batch.id}-${item.id || index}`}
                  className="rounded-xl border border-gray-200 p-4 transition hover:border-green-300 dark:border-gray-700 dark:hover:border-green-800"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                          <Package size={18} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {getProductName(item)}
                          </h3>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            SKU: {getProductSku(item)}
                          </p>

                          <p className="mt-2 text-sm font-semibold text-green-700 dark:text-green-400">
                            Batch: {getBatchNumber(item)}
                          </p>

                          <p className="mt-1 break-all text-[11px] text-gray-400">
                            Batch ID: {batch.id}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <div>
                          <p className="text-xs text-gray-400">
                            Received quantity
                          </p>

                          <p className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-200">
                            {formatQuantity(
                              item.receivedQuantity ??
                              batch.receivedQuantity
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-400">
                            Remaining quantity
                          </p>

                          <p className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-200">
                            {formatQuantity(
                              batch.remainingQuantity ??
                              batch.quantityRemaining
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-400">
                            Expiry date
                          </p>

                          <p className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-gray-800 dark:text-gray-200">
                            <CalendarDays size={13} />

                            {formatDate(batch.expiryDate)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            isActive
                              ? "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!isActive}
                      onClick={() => onSelectBatch?.({
                        receipt,
                        item,
                        batch,
                      })}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700"
                    >
                      <Tags size={16} />
                      Manage Prices
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* FOOTER */}

        <div className="border-t border-gray-200 px-5 py-4 dark:border-gray-800">
          <button
            type="button"
            onClick={close}
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

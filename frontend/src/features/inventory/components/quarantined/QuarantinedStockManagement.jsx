"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  Package,
  CalendarDays,
  Boxes,
  Banknote,
} from "lucide-react";
import { toast } from "sonner";

import Select from "@/components/ui/Select";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

import {
  useInventory,
  useQuarantinedStockReport,
  useQuarantineBatch,
  useQuarantineStockBatch,
  useReleaseQuarantinedBatch,
} from "../../hooks/useInventory";

// ==================================================
// HELPERS
// ==================================================

const getBatches = (response) =>
  response?.data?.batches ?? response?.batches ?? [];

const getBatch = (response) =>
  response?.data?.batch ?? response?.batch ?? null;

const getProducts = (response) =>
  response?.data?.inventory ??
  response?.data?.products ??
  response?.inventory ??
  response?.products ??
  [];

const getPagination = (response) =>
  response?.data?.pagination ?? response?.pagination ?? {};

const getBatchHistory = (response) =>
  getBatch(response)?.statusHistory ?? [];

const getErrorMessage = (error) =>
  error?.response?.data?.message ??
  error?.data?.message ??
  error?.message ??
  "Something went wrong. Please try again.";

const formatCurrency = (value) => {
  const amount = Number(value ?? 0);

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
};

const formatQuantity = (value) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 3,
  }).format(Number(value ?? 0));

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const getStatusLabel = (status) => {
  const labels = {
    ACTIVE: "Active",
    QUARANTINED: "Quarantined",
    EXPIRED: "Expired",
    RECALLED: "Recalled",
  };

  return labels[status] ?? status ?? "Unknown";
};

const getHistoryActionLabel = (action) => {
  const labels = {
    QUARANTINED: "Batch quarantined",
    RELEASED: "Batch released",
  };

  return labels[action] ?? action ?? "Status changed";
};

// ==================================================
// ACTIVE BATCH OPTIONS
// ==================================================

const getActiveBatchOptions = (response) => {
  const products = getProducts(response);

  return products.flatMap((product) =>
    (product.batches ?? [])
      .filter((batch) => {
        const quantity = Number(batch.remainingQuantity ?? 0);

        return (
          batch.status === "ACTIVE" &&
          quantity > 0 &&
          !batch.isExpired
        );
      })
      .map((batch) => ({
        ...batch,
        product: {
          id: product.id,
          name: product.name,
          sku: product.sku,
        },
      })),
  );
};

// ==================================================
// SKELETONS
// ==================================================

function QuarantinedStockSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex items-start justify-between">
              <div className="w-full space-y-3">
                <div className="h-3 w-28 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
                <div className="h-8 w-36 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700" />
                <div className="h-3 w-40 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800" />
              </div>

              <div className="h-11 w-11 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="h-11 w-full max-w-xl animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
      </div>

      {/* DESKTOP TABLE SKELETON */}

      <div className="hidden overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 md:block">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div className="h-5 w-40 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
          <div className="mt-2 h-3 w-28 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        </div>

        <div className="grid grid-cols-8 gap-4 bg-gray-50 px-5 py-4 dark:bg-gray-800/70">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"
            />
          ))}
        </div>

        <div className="p-4">
          <LoadingSkeleton rows={6} />
        </div>
      </div>

      {/* MOBILE CARD SKELETON */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />

              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
              </div>
            </div>

            <div className="h-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />

            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, itemIndex) => (
                <div
                  key={itemIndex}
                  className="h-16 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"
                />
              ))}
            </div>

            <div className="h-10 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ==================================================
// SMALL COMPONENTS
// ==================================================

function StatCard({ label, value, icon: Icon, description }) {
  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            {value}
          </p>

          {description && (
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
              {description}
            </p>
          )}
        </div>

        <div className="rounded-xl bg-amber-50 p-3 text-amber-700 transition group-hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:group-hover:bg-amber-500/20">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    QUARANTINED:
      "bg-amber-100 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
    EXPIRED:
      "bg-red-100 text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20",
    RECALLED:
      "bg-red-100 text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20",
    ACTIVE:
      "bg-green-100 text-green-700 ring-1 ring-green-200 dark:bg-green-500/10 dark:text-green-300 dark:ring-green-500/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] ??
        "bg-gray-100 text-gray-700 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700"
      }`}
    >
      {getStatusLabel(status)}
    </span>
  );
}

// ==================================================
// QUARANTINED MOBILE CARD
// ==================================================

function QuarantinedBatchCard({
  batch,
  onHistory,
  onRelease,
  isReleasePending,
}) {
  const quantity = Number(batch.remainingQuantity ?? 0);
  const purchasePrice = Number(batch.purchasePrice ?? 0);
  const inventoryValue = quantity * purchasePrice;

  const isExpired =
    batch.isExpired || batch.status === "EXPIRED";

  const canRelease =
    batch.status === "QUARANTINED" &&
    !isExpired &&
    quantity > 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      {/* CARD HEADER */}

      <div className="border-b border-gray-100 p-4 dark:border-gray-800">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
            <Package size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="break-words text-sm font-bold text-gray-900 dark:text-white">
              {batch.product?.name ?? "Unknown product"}
            </h3>

            <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
              SKU: {batch.product?.sku ?? "—"}
            </p>

            <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
              Batch: {batch.batchNumber ?? "—"}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <StatusBadge status={batch.status} />

          {isExpired && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-400">
              <AlertTriangle size={12} />
              Expired
            </span>
          )}
        </div>
      </div>

      {/* CARD DETAILS */}

      <div className="grid grid-cols-2 gap-3 p-4">
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
          <div className="flex items-center gap-1.5 text-gray-400">
            <Boxes size={13} />

            <span className="text-[10px] font-semibold uppercase tracking-wide">
              Remaining
            </span>
          </div>

          <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
            {formatQuantity(quantity)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
          <div className="flex items-center gap-1.5 text-gray-400">
            <CalendarDays size={13} />

            <span className="text-[10px] font-semibold uppercase tracking-wide">
              Expiry date
            </span>
          </div>

          <p
            className={`mt-2 text-sm font-bold ${
              isExpired
                ? "text-red-600 dark:text-red-400"
                : "text-gray-900 dark:text-white"
            }`}
          >
            {formatDate(batch.expiryDate)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
          <div className="flex items-center gap-1.5 text-gray-400">
            <Banknote size={13} />

            <span className="text-[10px] font-semibold uppercase tracking-wide">
              Purchase price
            </span>
          </div>

          <p className="mt-2 text-sm font-bold text-gray-900 dark:text-white">
            {formatCurrency(purchasePrice)}
          </p>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <FileText size={13} />

            <span className="text-[10px] font-semibold uppercase tracking-wide">
              Stock value
            </span>
          </div>

          <p className="mt-2 break-words text-sm font-bold text-amber-800 dark:text-amber-300">
            {formatCurrency(inventoryValue)}
          </p>
        </div>
      </div>

      {/* CARD ACTIONS */}

      <div className="flex gap-2 border-t border-gray-100 p-4 dark:border-gray-800">
        <button
          type="button"
          onClick={() => onHistory(batch.id)}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <Clock3 size={15} />
          History
        </button>

        <button
          type="button"
          onClick={() => onRelease(batch)}
          disabled={!canRelease || isReleasePending}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ShieldCheck size={15} />
          Release
        </button>
      </div>
    </div>
  );
}

// ==================================================
// QUARANTINE BATCH DIALOG
// ==================================================

function QuarantineBatchDialog({
  open,
  onClose,
  batches,
  isLoading,
  isError,
  error,
  onRetry,
  onSubmit,
  isPending,
}) {
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  const batchOptions = useMemo(
    () =>
      batches.map((batch) => ({
        value: batch.id,
        label: [
          batch.product?.name ?? "Unknown product",
          `SKU: ${batch.product?.sku ?? "—"}`,
          `Batch: ${batch.batchNumber ?? "—"}`,
          `Available: ${formatQuantity(batch.remainingQuantity)}`,
        ].join(" · "),
      })),
    [batches],
  );

  const selectedBatchOption =
    batchOptions.find((option) => option.value === selectedBatchId) ??
    null;

  const selectedBatch =
    batches.find((batch) => batch.id === selectedBatchId) ?? null;

  if (!open) return null;

  const resetForm = () => {
    setSelectedBatchId("");
    setReason("");
    setNotes("");
  };

  const handleClose = () => {
    if (isPending) return;

    resetForm();
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedBatchId) {
      toast.error("Please select a batch.");
      return;
    }

    const trimmedReason = reason.trim();
    const trimmedNotes = notes.trim();

    if (trimmedReason.length < 3) {
      toast.error("Please enter a reason of at least 3 characters.");
      return;
    }

    if (trimmedReason.length > 500) {
      toast.error("The reason cannot exceed 500 characters.");
      return;
    }

    if (trimmedNotes.length > 1000) {
      toast.error("Notes cannot exceed 1000 characters.");
      return;
    }

    const success = await onSubmit({
      batchId: selectedBatchId,
      payload: {
        reason: trimmedReason,
        notes: trimmedNotes || null,
      },
    });

    if (success) resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-amber-50 p-2 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                <ShieldCheck size={19} />
              </div>

              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Quarantine a batch
              </h2>
            </div>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Select an active batch and provide a reason.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:hover:bg-gray-800 dark:hover:text-white"
            aria-label="Close quarantine dialog"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 overflow-y-auto p-5">
          <div>
            <Select
              label="Batch"
              options={batchOptions}
              value={selectedBatchOption}
              onChange={(option) =>
                setSelectedBatchId(option?.value ?? "")
              }
              placeholder={
                isLoading
                  ? "Loading active batches..."
                  : "Search and select a batch..."
              }
              isSearchable
              isClearable
              isDisabled={
                isPending ||
                isLoading ||
                isError ||
                batches.length === 0
              }
              isLoading={isLoading}
              noOptionsMessage={() =>
                batches.length === 0
                  ? "No active batches available"
                  : "No matching batches found"
              }
            />

            {isError && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                <p className="text-sm text-red-700 dark:text-red-300">
                  {getErrorMessage(error)}
                </p>

                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 text-sm font-semibold text-red-700 hover:underline dark:text-red-300"
                >
                  Try again
                </button>
              </div>
            )}

            {!isLoading && !isError && batches.length === 0 && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                No active batches with available stock were found.
              </p>
            )}
          </div>

          {selectedBatch && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/60">
              <p className="font-semibold text-gray-900 dark:text-white">
                {selectedBatch.product?.name ?? "Unknown product"}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    SKU
                  </p>
                  <p className="mt-1 font-medium text-gray-800 dark:text-gray-200">
                    {selectedBatch.product?.sku ?? "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Batch number
                  </p>
                  <p className="mt-1 font-medium text-gray-800 dark:text-gray-200">
                    {selectedBatch.batchNumber ?? "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Available quantity
                  </p>
                  <p className="mt-1 font-medium text-gray-800 dark:text-gray-200">
                    {formatQuantity(selectedBatch.remainingQuantity)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Expiry date
                  </p>
                  <p className="mt-1 font-medium text-gray-800 dark:text-gray-200">
                    {formatDate(selectedBatch.expiryDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Status
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={selectedBatch.status} />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
            This action quarantines the entire batch. Its remaining
            quantity will not be changed, but it will no longer be
            eligible for normal stock operations.
          </div>

          <div>
            <label
              htmlFor="quarantine-reason"
              className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300"
            >
              Quarantine reason <span className="text-red-500">*</span>
            </label>

            <textarea
              id="quarantine-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={500}
              required
              placeholder="Explain why this batch needs to be quarantined..."
              disabled={isPending}
              className="w-full resize-y rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />

            <p className="mt-1.5 text-right text-xs text-gray-400">
              {reason.length}/500
            </p>
          </div>

          <div>
            <label
              htmlFor="quarantine-notes"
              className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300"
            >
              Additional notes
            </label>

            <textarea
              id="quarantine-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="Optional additional information..."
              disabled={isPending}
              className="w-full resize-y rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />

            <p className="mt-1.5 text-right text-xs text-gray-400">
              {notes.length}/1000
            </p>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-200 pt-4 dark:border-gray-800">
            <button
              type="button"
              onClick={handleClose}
              disabled={isPending}
              className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isPending ||
                isLoading ||
                isError ||
                !selectedBatchId ||
                reason.trim().length < 3
              }
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Quarantining...
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  Quarantine batch
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================================================
// HISTORY DIALOG
// ==================================================

function BatchHistoryDialog({ batchId, onClose }) {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuarantineBatch(batchId);

  const batch = getBatch(data);
  const history = getBatchHistory(data);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-amber-50 p-2 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                <Clock3 size={18} />
              </div>

              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Batch status history
              </h2>
            </div>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {batch?.batchNumber ?? "Loading batch details..."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:hover:bg-gray-800 dark:hover:text-white"
            aria-label="Close history"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {isLoading ? (
            <div className="space-y-4 py-2">
              <LoadingSkeleton rows={4} />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
              <p className="text-sm text-red-700 dark:text-red-300">
                {getErrorMessage(error)}
              </p>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:underline disabled:opacity-50 dark:text-red-300"
              >
                <RefreshCw
                  size={14}
                  className={isFetching ? "animate-spin" : ""}
                />
                Retry
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-gray-800">
                <Clock3 size={27} />
              </div>

              <p className="mt-4 font-semibold text-gray-800 dark:text-gray-200">
                No status history available
              </p>

              <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
                There are no recorded quarantine or release actions
                for this batch.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="relative border-l-2 border-amber-200 pl-5 dark:border-amber-900"
                >
                  <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-white bg-amber-500 dark:border-gray-900" />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {getHistoryActionLabel(entry.action)}
                    </p>

                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDateTime(entry.performedAt)}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                    {getStatusLabel(entry.previousStatus)}
                    {" → "}
                    {getStatusLabel(entry.newStatus)}
                  </p>

                  <div className="mt-3 space-y-2 rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/60">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      <span className="font-semibold">Reason:</span>{" "}
                      {entry.reason || "—"}
                    </p>

                    {entry.notes && (
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-semibold">Notes:</span>{" "}
                        {entry.notes}
                      </p>
                    )}

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Performed by:{" "}
                      {entry.performedBy?.username ?? "Unknown user"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-gray-200 px-5 py-4 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function QuarantinedStockManagement() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const limit = 20;

  const [historyBatchId, setHistoryBatchId] = useState(null);
  const [releaseBatch, setReleaseBatch] = useState(null);

  const [releaseReason, setReleaseReason] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");

  const [isQuarantineDialogOpen, setIsQuarantineDialogOpen] =
    useState(false);

  // --------------------------------------------------
  // QUERIES
  // --------------------------------------------------

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: search.trim() || undefined,
    }),
    [page, limit, search],
  );

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuarantinedStockReport(queryParams);

  const {
    data: inventoryData,
    isLoading: isInventoryLoading,
    isError: isInventoryError,
    error: inventoryError,
    refetch: refetchInventory,
  } = useInventory();

  const releaseMutation = useReleaseQuarantinedBatch();
  const quarantineMutation = useQuarantineStockBatch();

  const batches = getBatches(data);

  const activeBatchOptions = useMemo(
    () => getActiveBatchOptions(inventoryData),
    [inventoryData],
  );

  const pagination = getPagination(data);

  const currentPage = Number(pagination.page ?? page);
  const totalPages = Number(pagination.totalPages ?? 1);

  const totalBatches = Number(
    pagination.total ?? pagination.totalCount ?? batches.length,
  );

  const totalQuantity = batches.reduce(
    (sum, batch) =>
      sum + Number(batch.remainingQuantity ?? 0),
    0,
  );

  const totalValue = batches.reduce(
    (sum, batch) =>
      sum +
      Number(batch.remainingQuantity ?? 0) *
        Number(batch.purchasePrice ?? 0),
    0,
  );

  // --------------------------------------------------
  // QUARANTINE ACTION
  // --------------------------------------------------

  const handleQuarantine = async ({ batchId, payload }) => {
    try {
      await quarantineMutation.mutateAsync({
        batchId,
        payload,
      });

      toast.success("Batch quarantined successfully.");

      setIsQuarantineDialogOpen(false);

      await Promise.all([refetch(), refetchInventory()]);

      return true;
    } catch (mutationError) {
      toast.error(getErrorMessage(mutationError));
      return false;
    }
  };

  // --------------------------------------------------
  // RELEASE ACTION
  // --------------------------------------------------

  const closeReleaseDialog = () => {
    if (releaseMutation.isPending) return;

    setReleaseBatch(null);
    setReleaseReason("");
    setReleaseNotes("");
  };

  const openReleaseDialog = (batch) => {
    setReleaseBatch(batch);
    setReleaseReason("");
    setReleaseNotes("");
  };

  const handleRelease = async () => {
    if (!releaseBatch?.id) {
      toast.error("The selected batch could not be identified.");
      return;
    }

    const reason = releaseReason.trim();
    const notes = releaseNotes.trim();

    if (reason.length < 3) {
      toast.error(
        "Please enter a release reason of at least 3 characters.",
      );
      return;
    }

    if (reason.length > 500) {
      toast.error("The release reason cannot exceed 500 characters.");
      return;
    }

    if (notes.length > 1000) {
      toast.error("Notes cannot exceed 1000 characters.");
      return;
    }

    try {
      await releaseMutation.mutateAsync({
        batchId: releaseBatch.id,
        payload: {
          reason,
          notes: notes || null,
        },
      });

      toast.success("Quarantined batch released successfully.");

      setReleaseBatch(null);
      setReleaseReason("");
      setReleaseNotes("");

      await Promise.all([refetch(), refetchInventory()]);
    } catch (mutationError) {
      toast.error(getErrorMessage(mutationError));
    }
  };

  // --------------------------------------------------
  // SEARCH / PAGINATION
  // --------------------------------------------------

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
              <ShieldCheck size={22} />
            </div>

            <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
              Quarantined Stock
            </h1>
          </div>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Review quarantined batches, inspect their history, and
            release eligible stock.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Loader2 size={13} className="animate-spin" />
              Updating...
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsQuarantineDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 focus:outline-none focus:ring-4 focus:ring-amber-500/20"
          >
            <Plus size={17} />
            Quarantine batch
          </button>
        </div>
      </div>

      {/* INITIAL LOADING */}

      {isLoading ? (
        <QuarantinedStockSkeleton />
      ) : (
        <>
          {/* SUMMARY */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Quarantined batches"
              value={totalBatches}
              icon={ShieldCheck}
              description="Total matching batches"
            />

            <StatCard
              label="Quantity on this page"
              value={formatQuantity(totalQuantity)}
              icon={AlertTriangle}
              description="Remaining quarantined units"
            />

            <StatCard
              label="Value on this page"
              value={formatCurrency(totalValue)}
              icon={FileText}
              description="Based on purchase price"
            />
          </div>

          {/* SEARCH */}

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Search quarantined stock
              </h2>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Find batches by product name, SKU, or batch number.
              </p>
            </div>

            <div className="relative w-full max-w-xl">
              <Search
                size={19}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  handleSearchChange(event.target.value)
                }
                placeholder="Search product, SKU, or batch number..."
                className="h-11 w-full rounded-xl border border-gray-300 bg-white py-2 pl-10 pr-10 text-sm text-gray-900 outline-none focus:border-amber-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />

              {search.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {search.trim() && (
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                Searching for:{" "}
                <span className="font-semibold text-gray-700 dark:text-gray-200">
                  {search.trim()}
                </span>
              </p>
            )}
          </div>

          {/* ERROR */}

          {isError && (
            <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-900 dark:bg-red-950/30">
              <div>
                <p className="font-semibold text-red-800 dark:text-red-300">
                  Could not load quarantined stock
                </p>

                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {getErrorMessage(error)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="inline-flex items-center gap-2 self-start rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950"
              >
                <RefreshCw
                  size={14}
                  className={isFetching ? "animate-spin" : ""}
                />
                Retry
              </button>
            </div>
          )}

          {/* RESULTS */}

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col justify-between gap-2 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center dark:border-gray-800">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  Quarantined batches
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {totalBatches} matching batch
                  {totalBatches === 1 ? "" : "es"}
                </p>
              </div>

              {isFetching && (
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  Updating results...
                </span>
              )}
            </div>

            {!isError && batches.length === 0 ? (
              <div className="px-4 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-gray-800">
                  <ShieldCheck size={32} />
                </div>

                <p className="mt-4 font-semibold text-gray-800 dark:text-gray-200">
                  No quarantined batches found
                </p>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {search.trim()
                    ? "Try another search term."
                    : "There are currently no batches in quarantine."}
                </p>

                {!search.trim() && (
                  <button
                    type="button"
                    onClick={() => setIsQuarantineDialogOpen(true)}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
                  >
                    <Plus size={16} />
                    Quarantine a batch
                  </button>
                )}
              </div>
            ) : !isError ? (
              <>
                {/* DESKTOP TABLE */}

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[1050px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                      <tr>
                        <th className="px-5 py-4 font-semibold">
                          Product
                        </th>

                        <th className="px-4 py-4 font-semibold">
                          Batch number
                        </th>

                        <th className="px-4 py-4 font-semibold">
                          Expiry date
                        </th>

                        <th className="px-4 py-4 text-right font-semibold">
                          Remaining
                        </th>

                        <th className="px-4 py-4 text-right font-semibold">
                          Purchase price
                        </th>

                        <th className="px-4 py-4 text-right font-semibold">
                          Inventory value
                        </th>

                        <th className="px-4 py-4 font-semibold">
                          Status
                        </th>

                        <th className="px-5 py-4 text-right font-semibold">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {batches.map((batch) => {
                        const quantity = Number(
                          batch.remainingQuantity ?? 0,
                        );

                        const purchasePrice = Number(
                          batch.purchasePrice ?? 0,
                        );

                        const inventoryValue =
                          quantity * purchasePrice;

                        const isExpired =
                          batch.isExpired ||
                          batch.status === "EXPIRED";

                        const canRelease =
                          batch.status === "QUARANTINED" &&
                          !isExpired &&
                          quantity > 0;

                        return (
                          <tr
                            key={batch.id}
                            className="transition-colors hover:bg-amber-50/40 dark:hover:bg-gray-800/50"
                          >
                            <td className="px-5 py-4">
                              <p className="font-semibold text-gray-900 dark:text-white">
                                {batch.product?.name ??
                                  "Unknown product"}
                              </p>

                              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                SKU: {batch.product?.sku ?? "—"}
                              </p>
                            </td>

                            <td className="px-4 py-4 font-medium text-gray-700 dark:text-gray-300">
                              {batch.batchNumber ?? "—"}
                            </td>

                            <td className="px-4 py-4 text-gray-600 dark:text-gray-300">
                              {formatDate(batch.expiryDate)}

                              {isExpired && (
                                <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400">
                                  Expired
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-4 text-right font-medium tabular-nums text-gray-700 dark:text-gray-300">
                              {formatQuantity(quantity)}
                            </td>

                            <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                              {formatCurrency(purchasePrice)}
                            </td>

                            <td className="px-4 py-4 text-right font-semibold tabular-nums text-gray-900 dark:text-white">
                              {formatCurrency(inventoryValue)}
                            </td>

                            <td className="px-4 py-4">
                              <StatusBadge status={batch.status} />
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setHistoryBatchId(batch.id)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                >
                                  <Clock3 size={14} />
                                  History
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    openReleaseDialog(batch)
                                  }
                                  disabled={
                                    !canRelease ||
                                    releaseMutation.isPending
                                  }
                                  title={
                                    canRelease
                                      ? "Release this batch"
                                      : "This batch cannot be released"
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <ShieldCheck size={14} />
                                  Release
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE / TABLET CARDS */}

                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 md:hidden">
                  {batches.map((batch) => (
                    <QuarantinedBatchCard
                      key={batch.id}
                      batch={batch}
                      onHistory={setHistoryBatchId}
                      onRelease={openReleaseDialog}
                      isReleasePending={releaseMutation.isPending}
                    />
                  ))}
                </div>

                {/* PAGINATION */}

                <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Page {currentPage} of {Math.max(totalPages, 1)}
                    {" · "}
                    {totalBatches} total batches
                  </p>

                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setPage((current) =>
                          Math.max(1, current - 1),
                        )
                      }
                      disabled={!canGoPrevious || isFetching}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 sm:px-4"
                    >
                      <ChevronLeft size={16} />
                      Previous
                    </button>

                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 sm:hidden">
                      {currentPage}/{Math.max(totalPages, 1)}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setPage((current) =>
                          Math.min(totalPages, current + 1),
                        )
                      }
                      disabled={!canGoNext || isFetching}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 sm:px-4"
                    >
                      Next
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </>
      )}

      {/* QUARANTINE DIALOG */}

      <QuarantineBatchDialog
        open={isQuarantineDialogOpen}
        onClose={() => setIsQuarantineDialogOpen(false)}
        batches={activeBatchOptions}
        isLoading={isInventoryLoading}
        isError={isInventoryError}
        error={inventoryError}
        onRetry={() => refetchInventory()}
        onSubmit={handleQuarantine}
        isPending={quarantineMutation.isPending}
      />

      {/* HISTORY */}

      {historyBatchId && (
        <BatchHistoryDialog
          batchId={historyBatchId}
          onClose={() => setHistoryBatchId(null)}
        />
      )}

      {/* RELEASE CONFIRMATION */}

      <ConfirmDialog
        open={Boolean(releaseBatch)}
        onOpenChange={(open) => {
          if (!open) closeReleaseDialog();
        }}
        title="Release quarantined batch?"
        description={
          releaseBatch
            ? `You are about to release batch ${releaseBatch.batchNumber} for ${
                releaseBatch.product?.name ?? "this product"
              }. The batch will become active and eligible for normal stock operations.`
            : "Release this quarantined batch?"
        }
        confirmText="Release batch"
        cancelText="Keep quarantined"
        onConfirm={handleRelease}
        isPending={releaseMutation.isPending}
        variant="default"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
            Only release this batch after confirming that the reason
            for quarantine has been resolved. Expired batches cannot
            be released.
          </div>

          <div>
            <label
              htmlFor="quarantine-release-reason"
              className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300"
            >
              Release reason <span className="text-red-500">*</span>
            </label>

            <textarea
              id="quarantine-release-reason"
              value={releaseReason}
              onChange={(event) =>
                setReleaseReason(event.target.value)
              }
              rows={3}
              maxLength={500}
              placeholder="Explain why this batch is safe to release..."
              disabled={releaseMutation.isPending}
              className="w-full resize-y rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />

            <p className="mt-1.5 text-right text-xs text-gray-400">
              {releaseReason.length}/500
            </p>
          </div>

          <div>
            <label
              htmlFor="quarantine-release-notes"
              className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300"
            >
              Additional notes
            </label>

            <textarea
              id="quarantine-release-notes"
              value={releaseNotes}
              onChange={(event) =>
                setReleaseNotes(event.target.value)
              }
              rows={2}
              maxLength={1000}
              placeholder="Optional notes..."
              disabled={releaseMutation.isPending}
              className="w-full resize-y rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
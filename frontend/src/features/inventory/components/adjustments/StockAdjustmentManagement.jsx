
"use client";

import { useMemo, useState } from "react";
import {
  ClipboardList,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  User,
  CalendarDays,
  Package,
  Eye,
  X,
  CheckCircle2,
  Clock,
  TrendingUp,
  TrendingDown,
  Layers3,
  FileText,
  Filter,
  Plus,
  Pencil,
  Send,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

import {
  useStockAdjustmentReport,
  useStockAdjustment,
  usePostStockAdjustment,
} from "../../hooks/useInventory";

import StockAdjustmentForm from "./StockAdjustmentForm";

import {
  formatQuantity,
  formatInventoryDateTime,
  getInventoryErrorMessage,
} from "../../utils/inventory.utils";

const PAGE_SIZE = 10;

// ==================================================
// RESPONSE HELPERS
// ==================================================

const getAdjustments = (response) =>
  response?.data?.adjustments ??
  response?.adjustments ??
  [];

const getPagination = (response) =>
  response?.pagination ??
  response?.data?.pagination ??
  {};

const getAdjustment = (response) =>
  response?.data?.adjustment ??
  response?.adjustment ??
  null;

const getAdjustmentItemCount = (adjustment) =>
  adjustment?._count?.items ??
  adjustment?.items?.length ??
  0;

// ==================================================
// STATUS HELPERS
// ==================================================

const getStatusStyle = (status) => {
  switch (status) {
    case "POSTED":
      return {
        label: "Posted",
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400",
        icon: CheckCircle2,
      };

    case "DRAFT":
      return {
        label: "Draft",
        className:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400",
        icon: Clock,
      };

    default:
      return {
        label: status || "Unknown",
        className:
          "border-gray-200 bg-gray-100 text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300",
        icon: ClipboardList,
      };
  }
};

// ==================================================
// SHARED BUTTON STYLES
// ==================================================

const actionButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

// ==================================================
// STAT CARD
// ==================================================

function AdjustmentStatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
  iconBackground,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:mt-3 sm:text-3xl dark:text-white">
            {value}
          </p>

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${iconBackground}`}
        >
          <Icon size={20} className={iconClass} />
        </div>
      </div>
    </div>
  );
}

// ==================================================
// STATUS BADGE
// ==================================================

function AdjustmentStatusBadge({ status }) {
  const style = getStatusStyle(status);
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${style.className}`}
    >
      <Icon size={13} />
      {style.label}
    </span>
  );
}

// ==================================================
// ADJUSTMENT MOBILE CARD
// ==================================================

function AdjustmentMobileCard({
  adjustment,
  selectedAdjustmentId,
  postingAdjustmentId,
  onSelect,
  onEdit,
  onPost,
}) {
  const isSelected = selectedAdjustmentId === adjustment.id;
  const isPosting = postingAdjustmentId === adjustment.id;
  const items = adjustment.items ?? [];

  const totalDelta = items.reduce(
    (total, item) => total + Number(item.quantityDelta || 0),
    0
  );

  const itemCount = getAdjustmentItemCount(adjustment);

  return (
    <div
      className={`rounded-2xl border p-4 transition ${
        isSelected
          ? "border-blue-300 bg-blue-50/60 shadow-sm dark:border-blue-500/40 dark:bg-blue-500/5"
          : "border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <ClipboardList size={17} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                {adjustment.adjustmentNumber}
              </p>

              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Stock adjustment
              </p>
            </div>
          </div>
        </div>

        <AdjustmentStatusBadge status={adjustment.status} />
      </div>

      <div className="mt-3 rounded-xl bg-gray-50 px-3 py-2.5 dark:bg-gray-900/50">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Reason
        </p>

        <p className="mt-1 break-words text-sm text-gray-700 dark:text-gray-300">
          {adjustment.reason || "No reason provided"}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-gray-100 p-3 dark:border-gray-700">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <Package size={14} />
            Items
          </div>

          <p className="mt-1.5 text-lg font-bold text-gray-900 dark:text-white">
            {itemCount}
          </p>

          <p className="text-xs text-gray-400">
            {itemCount === 1 ? "product item" : "product items"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-100 p-3 dark:border-gray-700">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <Layers3 size={14} />
            Quantity change
          </div>

          {items.length > 0 ? (
            <>
              <p
                className={`mt-1.5 text-lg font-bold ${
                  totalDelta > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : totalDelta < 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-gray-700 dark:text-gray-300"
                }`}
              >
                {totalDelta > 0 ? "+" : ""}
                {formatQuantity(totalDelta)}
              </p>

              <p className="text-xs text-gray-400">
                Combined difference
              </p>
            </>
          ) : (
            <>
              <p className="mt-1.5 text-lg font-bold text-gray-400">
                —
              </p>

              <p className="text-xs text-gray-400">
                Available after posting
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2 border-t border-gray-100 pt-3 dark:border-gray-700">
        <div className="flex items-start gap-2">
          <CalendarDays
            size={14}
            className="mt-0.5 shrink-0 text-gray-400"
          />

          <div className="min-w-0">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created
            </p>

            <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
              {formatInventoryDateTime(adjustment.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <User size={14} className="shrink-0 text-gray-400" />

          <p className="min-w-0 truncate text-xs text-gray-500 dark:text-gray-400">
            Created by{" "}
            <span className="font-semibold text-gray-700 dark:text-gray-300">
              {adjustment.createdBy?.username || "Unknown"}
            </span>
          </p>
        </div>

        {adjustment.postedAt && (
          <div className="flex items-start gap-2">
            <CheckCircle2
              size={14}
              className="mt-0.5 shrink-0 text-emerald-500"
            />

            <div className="min-w-0">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Posted
              </p>

              <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {formatInventoryDateTime(adjustment.postedAt)}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                By {adjustment.postedBy?.username || "Unknown"}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
        <button
          type="button"
          onClick={() => onSelect(adjustment.id)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
            isSelected
              ? "border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/20 dark:text-blue-300"
              : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          }`}
        >
          <Eye size={16} />
          View details
        </button>

        {adjustment.status === "DRAFT" ? (
          <button
            type="button"
            onClick={() => onEdit(adjustment.id)}
            disabled={isPosting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Pencil size={16} />
            Edit draft
          </button>
        ) : (
          <div className="flex items-center justify-center rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <CheckCircle2 size={15} className="mr-1.5" />
            Completed
          </div>
        )}

        {adjustment.status === "DRAFT" && (
          <button
            type="button"
            onClick={() => onPost(adjustment)}
            disabled={isPosting}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-3 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPosting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Posting adjustment...
              </>
            ) : (
              <>
                <Send size={16} />
                Post adjustment
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

// ==================================================
// ADJUSTMENT TABLE - DESKTOP
// ==================================================

function AdjustmentTable({
  adjustments,
  selectedAdjustmentId,
  postingAdjustmentId,
  onSelect,
  onEdit,
  onPost,
}) {
  if (!adjustments.length) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-700">
          <ClipboardList size={30} className="text-gray-400" />
        </div>

        <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
          No adjustments found
        </h3>

        <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
          No stock adjustments match your current search and filters.
        </p>
      </div>
    );
  }

  return (
    <div className="hidden overflow-x-auto lg:block">
      <table className="w-full min-w-[1250px] text-left text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50/80 text-xs uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
            <th className="px-5 py-4 font-semibold">Adjustment</th>
            <th className="px-5 py-4 font-semibold">Created</th>
            <th className="px-5 py-4 font-semibold">Items</th>
            <th className="px-5 py-4 font-semibold">Quantity change</th>
            <th className="px-5 py-4 font-semibold">Status</th>
            <th className="px-5 py-4 font-semibold">Created by</th>
            <th className="px-5 py-4 font-semibold">Posted by</th>
            <th className="px-5 py-4 text-right font-semibold">Actions</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {adjustments.map((adjustment) => {
            const isSelected = selectedAdjustmentId === adjustment.id;
            const items = adjustment.items ?? [];

            const totalDelta = items.reduce(
              (total, item) =>
                total + Number(item.quantityDelta || 0),
              0
            );

            const isPosting = postingAdjustmentId === adjustment.id;

            return (
              <tr
                key={adjustment.id}
                className={`transition ${
                  isSelected
                    ? "bg-blue-50/70 dark:bg-blue-500/5"
                    : "hover:bg-gray-50 dark:hover:bg-gray-700/30"
                }`}
              >
                <td className="px-5 py-4">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {adjustment.adjustmentNumber}
                  </p>

                  <p className="mt-1 max-w-[220px] truncate text-xs text-gray-500 dark:text-gray-400">
                    {adjustment.reason || "No reason provided"}
                  </p>
                </td>

                <td className="whitespace-nowrap px-5 py-4">
                  <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                    <CalendarDays size={15} className="text-gray-400" />
                    {formatInventoryDateTime(adjustment.createdAt)}
                  </div>

                  {adjustment.postedAt && (
                    <p className="mt-1 pl-6 text-xs text-gray-400">
                      Posted:{" "}
                      {formatInventoryDateTime(adjustment.postedAt)}
                    </p>
                  )}
                </td>

                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                    <Package size={14} />
                    {getAdjustmentItemCount(adjustment)}{" "}
                    {getAdjustmentItemCount(adjustment) === 1
                      ? "item"
                      : "items"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  {items.length > 0 ? (
                    <>
                      <span
                        className={`font-bold ${
                          totalDelta > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : totalDelta < 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-gray-600 dark:text-gray-300"
                        }`}
                      >
                        {totalDelta > 0 ? "+" : ""}
                        {formatQuantity(totalDelta)}
                      </span>

                      <p className="mt-1 text-xs text-gray-400">
                        Combined quantity difference
                      </p>
                    </>
                  ) : (
                    <span className="text-xs text-gray-400">
                      Available after posting
                    </span>
                  )}
                </td>

                <td className="px-5 py-4">
                  <AdjustmentStatusBadge status={adjustment.status} />
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                      <User size={15} />
                    </div>

                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {adjustment.createdBy?.username || "Unknown"}
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {adjustment.postedBy?.username || "—"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelect(adjustment.id)}
                      className={`${actionButtonClass} ${
                        isSelected
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                          : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                      }`}
                    >
                      <Eye size={14} />
                      View
                    </button>

                    {adjustment.status === "DRAFT" && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(adjustment.id)}
                          disabled={isPosting}
                          className={`${actionButtonClass} text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10`}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => onPost(adjustment)}
                          disabled={isPosting}
                          className={`${actionButtonClass} bg-green-600 text-white hover:bg-green-700`}
                        >
                          {isPosting ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              Posting
                            </>
                          ) : (
                            <>
                              <Send size={14} />
                              Post
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ==================================================
// MOBILE ADJUSTMENT LIST
// ==================================================

function AdjustmentMobileList({
  adjustments,
  selectedAdjustmentId,
  postingAdjustmentId,
  onSelect,
  onEdit,
  onPost,
}) {
  if (!adjustments.length) {
    return (
      <div className="flex flex-col items-center justify-center px-5 py-12 text-center lg:hidden">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-700">
          <ClipboardList size={26} className="text-gray-400" />
        </div>

        <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
          No adjustments found
        </h3>

        <p className="mt-1 max-w-xs text-xs leading-5 text-gray-500 dark:text-gray-400">
          Try changing your search or status filter.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3 sm:p-4 lg:hidden">
      {adjustments.map((adjustment) => (
        <AdjustmentMobileCard
          key={adjustment.id}
          adjustment={adjustment}
          selectedAdjustmentId={selectedAdjustmentId}
          postingAdjustmentId={postingAdjustmentId}
          onSelect={onSelect}
          onEdit={onEdit}
          onPost={onPost}
        />
      ))}
    </div>
  );
}

// ==================================================
// ADJUSTMENT DETAILS CONTENT
// ==================================================

function AdjustmentDetails({
  adjustment,
  isLoading,
  isError,
  error,
  onRetry,
}) {
  if (isLoading) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20 sm:m-6">
        <div className="flex items-start gap-3">
          <AlertTriangle
            size={19}
            className="mt-0.5 text-red-600 dark:text-red-400"
          />

          <div>
            <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
              Could not load adjustment details
            </h3>

            <p className="mt-1 text-xs text-red-600 dark:text-red-300">
              {getInventoryErrorMessage(error)}
            </p>

            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!adjustment) {
    return (
      <div className="p-10 text-center">
        <Package size={30} className="mx-auto text-gray-400" />

        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          Adjustment details are unavailable.
        </p>
      </div>
    );
  }

  const items = adjustment.items ?? [];

  return (
    <div className="bg-gray-50/80 p-4 sm:p-6 dark:bg-gray-900/40">
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500" />

            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Reason
            </p>
          </div>

          <p className="mt-2 break-words text-sm leading-6 text-gray-600 dark:text-gray-300">
            {adjustment.reason || "No reason provided."}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-blue-500" />

            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Notes
            </p>
          </div>

          <p className="mt-2 break-words text-sm leading-6 text-gray-600 dark:text-gray-300">
            {adjustment.notes || "No additional notes."}
          </p>
        </div>
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 sm:block">
        <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
            Adjusted products ({items.length})
          </h4>
        </div>

        {items.length === 0 ? (
          <p className="p-5 text-sm text-gray-500 dark:text-gray-400">
            No adjustment items were returned.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900/40 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Batch</th>
                  <th className="px-4 py-3 font-semibold">Counted quantity</th>
                  <th className="px-4 py-3 font-semibold">Previous quantity</th>
                  <th className="px-4 py-3 font-semibold">Difference</th>
                  <th className="px-4 py-3 font-semibold">Item notes</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {items.map((item) => {
                  const delta = Number(item.quantityDelta || 0);

                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {item.product?.name || "Unknown product"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {item.product?.sku || "—"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-medium text-gray-800 dark:text-gray-200">
                          {item.productBatch?.batchNumber || "—"}
                        </p>

                        {item.productBatch?.status && (
                          <p className="mt-1 text-xs text-gray-400">
                            {item.productBatch.status}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 font-semibold text-gray-900 dark:text-white">
                        {formatQuantity(item.countedQuantity)}
                      </td>

                      <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                        {item.quantityBefore === null ||
                        item.quantityBefore === undefined
                          ? "Not posted"
                          : formatQuantity(item.quantityBefore)}
                      </td>

                      <td className="px-4 py-4">
                        {item.quantityDelta === null ||
                        item.quantityDelta === undefined ? (
                          <span className="text-xs text-gray-400">
                            Pending
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 font-bold ${
                              delta > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : delta < 0
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-gray-600 dark:text-gray-300"
                            }`}
                          >
                            {delta > 0 ? (
                              <TrendingUp size={15} />
                            ) : delta < 0 ? (
                              <TrendingDown size={15} />
                            ) : null}

                            {delta > 0 ? "+" : ""}
                            {formatQuantity(delta)}
                          </span>
                        )}
                      </td>

                      <td className="max-w-[220px] px-4 py-4 text-gray-600 dark:text-gray-300">
                        {item.notes || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="space-y-3 sm:hidden">
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
            Adjusted products ({items.length})
          </h4>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
            No adjustment items were returned.
          </div>
        ) : (
          items.map((item) => {
            const delta = Number(item.quantityDelta || 0);

            return (
              <div
                key={item.id}
                className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    <Package size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold text-gray-900 dark:text-white">
                      {item.product?.name || "Unknown product"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      SKU: {item.product?.sku || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-900/50">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Batch number
                  </p>

                  <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {item.productBatch?.batchNumber || "—"}
                  </p>

                  {item.productBatch?.status && (
                    <p className="mt-1 text-xs text-gray-400">
                      Batch status: {item.productBatch.status}
                    </p>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Counted quantity
                    </p>

                    <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                      {formatQuantity(item.countedQuantity)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Previous quantity
                    </p>

                    <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                      {item.quantityBefore === null ||
                      item.quantityBefore === undefined
                        ? "Not posted"
                        : formatQuantity(item.quantityBefore)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3 dark:border-gray-700">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Quantity difference
                  </p>

                  {item.quantityDelta === null ||
                  item.quantityDelta === undefined ? (
                    <span className="text-xs font-semibold text-gray-400">
                      Pending
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 text-sm font-bold ${
                        delta > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : delta < 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-gray-600 dark:text-gray-300"
                      }`}
                    >
                      {delta > 0 ? (
                        <TrendingUp size={15} />
                      ) : delta < 0 ? (
                        <TrendingDown size={15} />
                      ) : null}

                      {delta > 0 ? "+" : ""}
                      {formatQuantity(delta)}
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Item notes
                  </p>

                  <p className="mt-1 break-words text-sm text-gray-700 dark:text-gray-300">
                    {item.notes || "No item notes"}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Created by
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {adjustment.createdBy?.username || "Unknown"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Posted by
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {adjustment.postedBy?.username || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Created at
          </p>

          <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white">
            {formatInventoryDateTime(adjustment.createdAt)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Posted at
          </p>

          <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white">
            {adjustment.postedAt
              ? formatInventoryDateTime(adjustment.postedAt)
              : "Not posted"}
          </p>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// ADJUSTMENT DETAILS MODAL
// ==================================================

function AdjustmentDetailsModal({
  adjustment,
  isLoading,
  isError,
  error,
  onRetry,
  onClose,
}) {
  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-2 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjustment-details-title"
        className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-950"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-4 sm:px-6 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <ClipboardList size={20} />
            </div>

            <div className="min-w-0">
              <h2
                id="adjustment-details-title"
                className="truncate text-base font-bold text-gray-900 dark:text-white sm:text-lg"
              >
                Adjustment details
              </h2>

              <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                {adjustment?.adjustmentNumber || "Stock adjustment record"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {adjustment && (
              <div className="hidden sm:block">
                <AdjustmentStatusBadge status={adjustment.status} />
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
              aria-label="Close adjustment details"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {adjustment && (
          <div className="border-b border-gray-100 px-4 py-3 sm:hidden dark:border-gray-800">
            <AdjustmentStatusBadge status={adjustment.status} />
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <AdjustmentDetails
            adjustment={adjustment}
            isLoading={isLoading}
            isError={isError}
            error={error}
            onRetry={onRetry}
          />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 sm:px-6">
          <p className="hidden text-xs text-gray-500 dark:text-gray-400 sm:block">
            Inventory adjustment audit details
          </p>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 sm:w-auto"
          >
            <X size={16} />
            Close details
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// ADJUSTMENT FORM MODAL
// ==================================================

function AdjustmentFormModal({
  adjustment,
  isLoading,
  isError,
  error,
  onRetry,
  onClose,
  onSuccess,
}) {
  const isEditing = Boolean(adjustment?.id);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjustment-form-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-gray-50 shadow-2xl dark:bg-gray-950"
      >
        <div className="flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900">
          <div>
            <h2
              id="adjustment-form-title"
              className="text-base font-bold text-gray-900 dark:text-white"
            >
              {isEditing ? "Edit stock adjustment" : "New stock adjustment"}
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {isEditing
                ? adjustment.adjustmentNumber
                : "Create a physical stock count correction."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
            aria-label="Close form"
          >
            <X size={19} />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6">
          {isEditing && isLoading ? (
            <LoadingSkeleton rows={5} />
          ) : isEditing && isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  size={19}
                  className="mt-0.5 text-red-600 dark:text-red-400"
                />

                <div>
                  <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
                    Could not load this adjustment
                  </h3>

                  <p className="mt-1 text-sm text-red-600 dark:text-red-300">
                    {getInventoryErrorMessage(error)}
                  </p>

                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-3 text-sm font-semibold text-red-700 underline dark:text-red-400"
                  >
                    Try again
                  </button>
                </div>
              </div>
            </div>
          ) : isEditing && !adjustment ? (
            <p className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
              Adjustment details are unavailable.
            </p>
          ) : (
            <StockAdjustmentForm
              key={adjustment?.id || "new-adjustment"}
              adjustment={adjustment}
              onCancel={onClose}
              onSuccess={onSuccess}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function StockAdjustmentManagement() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");

  const [selectedAdjustmentId, setSelectedAdjustmentId] = useState(null);

  const [editingAdjustmentId, setEditingAdjustmentId] = useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [postingAdjustmentId, setPostingAdjustmentId] = useState(null);

  const [actionError, setActionError] = useState("");

  const [adjustmentToPost, setAdjustmentToPost] = useState(null);

  const [isPostDialogOpen, setIsPostDialogOpen] = useState(false);

  const queryParams = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      ...(status !== "ALL" && { status }),
    }),
    [page, status]
  );

  // ------------------------------------------------
  // REPORT QUERY
  // ------------------------------------------------

  const {
    data,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useStockAdjustmentReport(queryParams);

  // ------------------------------------------------
  // DETAIL QUERY
  // ------------------------------------------------

  const detailId = editingAdjustmentId || selectedAdjustmentId;

  const {
    data: detailResponse,
    isPending: detailLoading,
    isError: detailError,
    error: detailQueryError,
    refetch: refetchDetail,
  } = useStockAdjustment(detailId);

  const detailedAdjustment = useMemo(
    () => getAdjustment(detailResponse),
    [detailResponse]
  );

  // ------------------------------------------------
  // POST MUTATION
  // ------------------------------------------------

  const postMutation = usePostStockAdjustment();

  // ------------------------------------------------
  // REPORT DATA
  // ------------------------------------------------

  const adjustments = useMemo(() => getAdjustments(data), [data]);

  const pagination = useMemo(() => getPagination(data), [data]);

  const filteredAdjustments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return adjustments;

    return adjustments.filter((adjustment) => {
      const searchableValues = [
        adjustment.adjustmentNumber,
        adjustment.status,
        adjustment.reason,
        adjustment.notes,
        adjustment.createdBy?.username,
        adjustment.postedBy?.username,
        ...(adjustment.items ?? []).flatMap((item) => [
          item.product?.name,
          item.product?.sku,
          item.productBatch?.batchNumber,
          item.notes,
        ]),
      ];

      return searchableValues.some((value) =>
        String(value ?? "").toLowerCase().includes(normalizedSearch)
      );
    });
  }, [adjustments, search]);

  // ------------------------------------------------
  // SUMMARY
  // ------------------------------------------------

  const totalAdjustments =
    pagination.total ??
    pagination.totalItems ??
    filteredAdjustments.length;

  const totalPages =
    pagination.totalPages ??
    Math.max(1, Math.ceil(totalAdjustments / PAGE_SIZE));

  const currentPage = pagination.page ?? page;

  const postedCount = adjustments.filter(
    (adjustment) => adjustment.status === "POSTED"
  ).length;

  const draftCount = adjustments.filter(
    (adjustment) => adjustment.status === "DRAFT"
  ).length;

  const totalItems = adjustments.reduce(
    (total, adjustment) => total + getAdjustmentItemCount(adjustment),
    0
  );

  // ------------------------------------------------
  // FILTER ACTIONS
  // ------------------------------------------------

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
    setSelectedAdjustmentId(null);
    setEditingAdjustmentId(null);
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setSelectedAdjustmentId(null);
  };

  // ------------------------------------------------
  // CREATE
  // ------------------------------------------------

  const handleCreate = () => {
    setActionError("");
    setSelectedAdjustmentId(null);
    setEditingAdjustmentId(null);
    setIsFormOpen(true);
  };

  // ------------------------------------------------
  // EDIT
  // ------------------------------------------------

  const handleEdit = (adjustmentId) => {
    setActionError("");
    setSelectedAdjustmentId(null);
    setEditingAdjustmentId(adjustmentId);
    setIsFormOpen(true);
  };

  // ------------------------------------------------
  // VIEW
  // ------------------------------------------------

  const handleSelect = (adjustmentId) => {
    setEditingAdjustmentId(null);

    setSelectedAdjustmentId((current) =>
      current === adjustmentId ? null : adjustmentId
    );
  };

  // ------------------------------------------------
  // CLOSE FORM
  // ------------------------------------------------

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingAdjustmentId(null);
  };

  // ------------------------------------------------
  // FORM SUCCESS
  // ------------------------------------------------

  const handleFormSuccess = () => {
    const wasEditing = Boolean(editingAdjustmentId);

    setIsFormOpen(false);
    setEditingAdjustmentId(null);
    setSelectedAdjustmentId(null);
    setActionError("");

    toast.success(
      wasEditing
        ? "Stock adjustment draft updated successfully."
        : "Stock adjustment draft created successfully."
    );
  };

  // ------------------------------------------------
  // OPEN POST CONFIRMATION
  // ------------------------------------------------

  const handlePost = (adjustment) => {
    if (!adjustment?.id || postingAdjustmentId) {
      return;
    }

    setActionError("");
    setAdjustmentToPost(adjustment);
    setIsPostDialogOpen(true);
  };

  // ------------------------------------------------
  // CONFIRM AND POST
  // ------------------------------------------------

  const handleConfirmPost = async () => {
    if (!adjustmentToPost?.id || postingAdjustmentId) {
      return;
    }

    const adjustmentId = adjustmentToPost.id;
    const adjustmentNumber = adjustmentToPost.adjustmentNumber;

    setActionError("");
    setPostingAdjustmentId(adjustmentId);

    try {
      await postMutation.mutateAsync(adjustmentId);

      setSelectedAdjustmentId(adjustmentId);
      setEditingAdjustmentId(null);

      setIsPostDialogOpen(false);
      setAdjustmentToPost(null);

      toast.success(
        `Stock adjustment ${adjustmentNumber} posted successfully.`
      );
    } catch (error) {
      const message =
        getInventoryErrorMessage(error) ||
        "Could not post the stock adjustment.";

      setActionError(message);

      toast.error(message);
    } finally {
      setPostingAdjustmentId(null);
    }
  };

  // ------------------------------------------------
  // CONFIRMATION DIALOG OPEN STATE
  // ------------------------------------------------

  const handlePostDialogOpenChange = (open) => {
    if (postingAdjustmentId) {
      return;
    }

    setIsPostDialogOpen(open);

    if (!open) {
      setAdjustmentToPost(null);
    }
  };

  // ------------------------------------------------
  // FILTER COUNTS
  // ------------------------------------------------

  const filterOptions = [
    {
      value: "ALL",
      label: "All adjustments",
      count: totalAdjustments,
      icon: Layers3,
    },
    {
      value: "DRAFT",
      label: "Draft",
      count: draftCount,
      icon: Clock,
    },
    {
      value: "POSTED",
      label: "Posted",
      count: postedCount,
      icon: CheckCircle2,
    },
  ];

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <ClipboardList size={22} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Stock Adjustments
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage physical stock counts and inventory corrections.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCreate}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 sm:w-auto"
        >
          <Plus size={17} />
          New adjustment
        </button>
      </div>

      {/* ACTION ERROR */}

      {actionError && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />

            <p className="text-sm text-red-700 dark:text-red-400">
              {actionError}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActionError("")}
            className="rounded-lg p-1 text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/30"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* SUMMARY */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
        <AdjustmentStatCard
          title="Total adjustments"
          value={isPending ? "—" : totalAdjustments}
          description="Matching current filters"
          icon={Layers3}
          iconClass="text-blue-600 dark:text-blue-400"
          iconBackground="bg-blue-50 dark:bg-blue-500/10"
        />

        <AdjustmentStatCard
          title="Posted adjustments"
          value={isPending ? "—" : postedCount}
          description="Completed stock corrections"
          icon={CheckCircle2}
          iconClass="text-emerald-600 dark:text-emerald-400"
          iconBackground="bg-emerald-50 dark:bg-emerald-500/10"
        />

        <AdjustmentStatCard
          title="Draft adjustments"
          value={isPending ? "—" : draftCount}
          description="Not yet posted"
          icon={Clock}
          iconClass="text-amber-600 dark:text-amber-400"
          iconBackground="bg-amber-50 dark:bg-amber-500/10"
        />

        <AdjustmentStatCard
          title="Adjusted items"
          value={isPending ? "—" : totalItems}
          description="Items in returned adjustments"
          icon={Package}
          iconClass="text-violet-600 dark:text-violet-400"
          iconBackground="bg-violet-50 dark:bg-violet-500/10"
        />
      </div>

      {/* FILTERS */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <Filter size={17} className="text-blue-500" />

            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Filter adjustments
            </h3>
          </div>

          <span className="text-xs text-gray-500 dark:text-gray-400">
            {totalAdjustments} matching records
          </span>
        </div>

        <div className="space-y-5 p-4 sm:p-5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search adjustment, product, batch, reason or user..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:focus:bg-gray-900"
            />
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Adjustment status
              </p>

              <span className="text-xs text-gray-400">
                {status === "ALL"
                  ? "Showing all"
                  : status === "DRAFT"
                    ? "Draft only"
                    : "Posted only"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {filterOptions.map((filter) => {
                const active = status === filter.value;
                const Icon = filter.icon;

                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => handleStatusChange(filter.value)}
                    aria-pressed={active}
                    className={`group flex min-h-[54px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-200 ${
                      active
                        ? "border-blue-500 bg-blue-50 shadow-sm ring-1 ring-blue-500/20 dark:border-blue-400 dark:bg-blue-500/10 dark:ring-blue-400/20"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:hover:border-gray-500 dark:hover:bg-gray-700/60"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                          active
                            ? filter.value === "DRAFT"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                              : filter.value === "POSTED"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                            : "bg-gray-100 text-gray-500 group-hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:group-hover:bg-gray-600"
                        }`}
                      >
                        <Icon size={17} />
                      </div>

                      <span
                        className={`truncate text-sm font-semibold ${
                          active
                            ? "text-blue-700 dark:text-blue-300"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {filter.label}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`inline-flex min-w-[30px] items-center justify-center rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${
                          active
                            ? "bg-blue-600 text-white dark:bg-blue-500"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {isPending ? "—" : filter.count}
                      </span>

                      {active && (
                        <CheckCircle2
                          size={16}
                          className="text-blue-600 dark:text-blue-400"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ADJUSTMENT HISTORY */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-700">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Adjustment history
            </h3>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Audit trail of inventory corrections.
            </p>
          </div>

          {!isPending && !isError && (
            <span className="w-fit rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              {filteredAdjustments.length} records on this page
            </span>
          )}
        </div>

        {isPending ? (
          <div className="p-4 sm:p-5">
            <LoadingSkeleton rows={8} />
          </div>
        ) : isError ? (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={20}
                className="mt-0.5 text-red-600 dark:text-red-400"
              />

              <div>
                <h3 className="font-semibold text-red-700 dark:text-red-400">
                  Failed to load adjustments
                </h3>

                <p className="mt-1 text-sm text-red-600 dark:text-red-300">
                  {getInventoryErrorMessage(error)}
                </p>

                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-3 text-sm font-semibold text-red-700 underline dark:text-red-400"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <AdjustmentTable
              adjustments={filteredAdjustments}
              selectedAdjustmentId={selectedAdjustmentId}
              postingAdjustmentId={postingAdjustmentId}
              onSelect={handleSelect}
              onEdit={handleEdit}
              onPost={handlePost}
            />

            <AdjustmentMobileList
              adjustments={filteredAdjustments}
              selectedAdjustmentId={selectedAdjustmentId}
              postingAdjustmentId={postingAdjustmentId}
              onSelect={handleSelect}
              onEdit={handleEdit}
              onPost={handlePost}
            />

            {/* PAGINATION */}

            {totalAdjustments > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-700">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Showing{" "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {(currentPage - 1) * PAGE_SIZE + 1}
                  </span>
                  {" - "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {Math.min(currentPage * PAGE_SIZE, totalAdjustments)}
                  </span>
                  {" of "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {totalAdjustments}
                  </span>
                  {" adjustments"}
                </div>

                {/* Always show pagination controls when records exist */}

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    disabled={currentPage <= 1 || isFetching}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <span className="whitespace-nowrap text-sm font-medium text-gray-600 dark:text-gray-300">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages, current + 1)
                      )
                    }
                    disabled={currentPage >= totalPages || isFetching}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {!isPending && !isError && isFetching && (
        <p className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <RefreshCw size={13} className="animate-spin" />
          Updating adjustments...
        </p>
      )}

      {selectedAdjustmentId && (
        <AdjustmentDetailsModal
          adjustment={detailedAdjustment}
          isLoading={detailLoading}
          isError={detailError}
          error={detailQueryError}
          onRetry={() => refetchDetail()}
          onClose={() => setSelectedAdjustmentId(null)}
        />
      )}

      {isFormOpen && (
        <AdjustmentFormModal
          adjustment={editingAdjustmentId ? detailedAdjustment : null}
          isLoading={Boolean(editingAdjustmentId) && detailLoading}
          isError={Boolean(editingAdjustmentId) && detailError}
          error={detailQueryError}
          onRetry={() => refetchDetail()}
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
        />
      )}

      <ConfirmDialog
        open={isPostDialogOpen}
        onOpenChange={handlePostDialogOpenChange}
        title="Post stock adjustment?"
        description="Review the physical count correction before applying it."
        confirmText="Post adjustment"
        cancelText="Keep as draft"
        onConfirm={handleConfirmPost}
        isPending={Boolean(postingAdjustmentId)}
        variant="danger"
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Adjustment reference
            </p>

            <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
              {adjustmentToPost?.adjustmentNumber || "—"}
            </p>

            {adjustmentToPost?.reason && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {adjustmentToPost.reason}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p>
              Posting this adjustment will update the quantities of the affected
              product batches to their recorded physical counts.
            </p>

            <p>
              The system will also record the corresponding stock movements and
              update your inventory reports.
            </p>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/40 dark:bg-red-950/30">
            <p className="text-xs font-semibold text-red-700 dark:text-red-400">
              Important
            </p>

            <p className="mt-1 text-xs leading-5 text-red-600 dark:text-red-300">
              Verify the physical counts carefully. Once posted, this adjustment
              cannot be edited or posted again.
            </p>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}

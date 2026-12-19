"use client";

import { useMemo, useState } from "react";
import {
  Trash2,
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
  useStockWriteOffReport,
  useStockWriteOff,
  usePostStockWriteOff,
} from "../../hooks/useInventory";

import StockWriteOffForm from "./StockWriteOffForm";

import {
  formatQuantity,
  formatInventoryDateTime,
  formatCurrency,
  getInventoryErrorMessage,
} from "../../utils/inventory.utils";

const PAGE_SIZE = 10;

// ==================================================
// RESPONSE HELPERS
// ==================================================

const getWriteOffs = (response) =>
  response?.data?.writeOffs ??
  response?.writeOffs ??
  [];

const getPagination = (response) =>
  response?.pagination ??
  response?.data?.pagination ??
  {};

const getWriteOff = (response) =>
  response?.data?.writeOff ??
  response?.writeOff ??
  null;

const getItemCount = (writeOff) =>
  writeOff?._count?.items ??
  writeOff?.items?.length ??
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
        icon: Trash2,
      };
  }
};

const actionButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

// ==================================================
// STAT CARD
// ==================================================

function WriteOffStatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
  iconBackground,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            {value}
          </p>

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBackground}`}
        >
          <Icon size={22} className={iconClass} />
        </div>
      </div>
    </div>
  );
}

// ==================================================
// STATUS BADGE
// ==================================================

function WriteOffStatusBadge({ status }) {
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
// MOBILE WRITE-OFF CARD
// ==================================================

function WriteOffMobileCard({
  writeOff,
  selectedWriteOffId,
  postingWriteOffId,
  onSelect,
  onEdit,
  onPost,
}) {
  const isSelected = selectedWriteOffId === writeOff.id;
  const isPosting = postingWriteOffId === writeOff.id;

  const items = writeOff.items ?? [];

  const totalQuantity = items.reduce(
    (total, item) =>
      total + Number(item.writeOffQuantity || 0),
    0
  );

  const itemCount = getItemCount(writeOff);

  return (
    <div
      className={`rounded-xl border bg-white p-4 shadow-sm transition dark:bg-gray-800 ${
        isSelected
          ? "border-rose-300 ring-1 ring-rose-200 dark:border-rose-500/40 dark:ring-rose-500/10"
          : "border-gray-200 dark:border-gray-700"
      }`}
    >
      {/* CARD HEADER */}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-all text-sm font-bold text-gray-900 dark:text-white">
            {writeOff.writeOffNumber}
          </p>

          <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
            {writeOff.reason || "No reason provided"}
          </p>
        </div>

        <WriteOffStatusBadge status={writeOff.status} />
      </div>

      {/* CARD INFORMATION */}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900/60">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <Package size={14} />
            Products / batches
          </div>

          <p className="mt-1.5 text-base font-bold text-gray-900 dark:text-white">
            {itemCount}
          </p>
        </div>

        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900/60">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <TrendingDown size={14} />
            Quantity removed
          </div>

          <p className="mt-1.5 text-base font-bold text-rose-600 dark:text-rose-400">
            {items.length > 0
              ? formatQuantity(totalQuantity)
              : "—"}
          </p>
        </div>
      </div>

      {/* DATE AND USERS */}

      <div className="mt-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <CalendarDays
            size={15}
            className="mt-0.5 shrink-0 text-gray-400"
          />

          <div className="min-w-0">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created
            </p>

            <p className="mt-0.5 text-xs font-medium text-gray-800 dark:text-gray-200">
              {formatInventoryDateTime(writeOff.createdAt)}
            </p>

            {writeOff.postedAt && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Posted:{" "}
                {formatInventoryDateTime(writeOff.postedAt)}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <User
            size={15}
            className="shrink-0 text-gray-400"
          />

          <div className="min-w-0 flex-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created by
            </p>

            <p className="truncate text-xs font-medium text-gray-800 dark:text-gray-200">
              {writeOff.createdBy?.username || "Unknown"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <CheckCircle2
            size={15}
            className="shrink-0 text-gray-400"
          />

          <div className="min-w-0 flex-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Posted by
            </p>

            <p className="truncate text-xs font-medium text-gray-800 dark:text-gray-200">
              {writeOff.postedBy?.username || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* CARD ACTIONS */}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4 dark:border-gray-700">
        <button
          type="button"
          onClick={() =>
            onSelect(isSelected ? null : writeOff.id)
          }
          className={`${actionButtonClass} flex-1 ${
            isSelected
              ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
              : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          }`}
        >
          <Eye size={14} />
          View
        </button>

        {writeOff.status === "DRAFT" && (
          <>
            <button
              type="button"
              onClick={() => onEdit(writeOff.id)}
              disabled={isPosting}
              className={`${actionButtonClass} flex-1 border border-gray-200 text-blue-700 hover:bg-blue-50 dark:border-gray-600 dark:text-blue-400 dark:hover:bg-blue-500/10`}
            >
              <Pencil size={14} />
              Edit
            </button>

            <button
              type="button"
              onClick={() => onPost(writeOff)}
              disabled={isPosting}
              className={`${actionButtonClass} flex-1 bg-rose-600 text-white hover:bg-rose-700`}
            >
              {isPosting ? (
                <>
                  <Loader2
                    size={14}
                    className="animate-spin"
                  />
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
    </div>
  );
}

// ==================================================
// WRITE-OFF TABLE
// ==================================================

function WriteOffTable({
  writeOffs,
  selectedWriteOffId,
  postingWriteOffId,
  onSelect,
  onEdit,
  onPost,
}) {
  if (!writeOffs.length) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-700">
          <Trash2 size={30} className="text-gray-400" />
        </div>

        <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
          No write-offs found
        </h3>

        <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
          No stock write-offs match your current search and filters.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* MOBILE CARDS */}

      <div className="space-y-3 p-4 md:hidden">
        {writeOffs.map((writeOff) => (
          <WriteOffMobileCard
            key={writeOff.id}
            writeOff={writeOff}
            selectedWriteOffId={selectedWriteOffId}
            postingWriteOffId={postingWriteOffId}
            onSelect={onSelect}
            onEdit={onEdit}
            onPost={onPost}
          />
        ))}
      </div>

      {/* DESKTOP TABLE */}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1250px] text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/80 text-xs uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
              <th className="px-5 py-4 font-semibold">
                Write-off
              </th>
              <th className="px-5 py-4 font-semibold">
                Created
              </th>
              <th className="px-5 py-4 font-semibold">
                Items
              </th>
              <th className="px-5 py-4 font-semibold">
                Quantity removed
              </th>
              <th className="px-5 py-4 font-semibold">
                Status
              </th>
              <th className="px-5 py-4 font-semibold">
                Created by
              </th>
              <th className="px-5 py-4 font-semibold">
                Posted by
              </th>
              <th className="px-5 py-4 text-right font-semibold">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {writeOffs.map((writeOff) => {
              const isSelected =
                selectedWriteOffId === writeOff.id;

              const items = writeOff.items ?? [];

              const totalQuantity = items.reduce(
                (total, item) =>
                  total + Number(item.writeOffQuantity || 0),
                0
              );

              const itemCount = getItemCount(writeOff);

              const isPosting =
                postingWriteOffId === writeOff.id;

              return (
                <tr
                  key={writeOff.id}
                  className={`transition ${
                    isSelected
                      ? "bg-rose-50/70 dark:bg-rose-500/5"
                      : "hover:bg-gray-50 dark:hover:bg-gray-700/30"
                  }`}
                >
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {writeOff.writeOffNumber}
                    </p>

                    <p className="mt-1 max-w-[220px] truncate text-xs text-gray-500 dark:text-gray-400">
                      {writeOff.reason || "No reason provided"}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <CalendarDays
                        size={15}
                        className="text-gray-400"
                      />
                      {formatInventoryDateTime(writeOff.createdAt)}
                    </div>

                    {writeOff.postedAt && (
                      <p className="mt-1 pl-6 text-xs text-gray-400">
                        Posted:{" "}
                        {formatInventoryDateTime(writeOff.postedAt)}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                      <Package size={14} />
                      {itemCount}{" "}
                      {itemCount === 1 ? "item" : "items"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    {items.length > 0 ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 font-bold text-rose-600 dark:text-rose-400">
                          <TrendingDown size={15} />
                          {formatQuantity(totalQuantity)}
                        </span>

                        <p className="mt-1 text-xs text-gray-400">
                          Total quantity removed
                        </p>
                      </>
                    ) : (
                      <span className="text-xs text-gray-400">
                        View details
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <WriteOffStatusBadge status={writeOff.status} />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                        <User size={15} />
                      </div>

                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {writeOff.createdBy?.username || "Unknown"}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {writeOff.postedBy?.username || "—"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSelect(
                            isSelected ? null : writeOff.id
                          )
                        }
                        className={`${actionButtonClass} ${
                          isSelected
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                        }`}
                      >
                        <Eye size={14} />
                        View
                      </button>

                      {writeOff.status === "DRAFT" && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEdit(writeOff.id)}
                            disabled={isPosting}
                            className={`${actionButtonClass} text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10`}
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => onPost(writeOff)}
                            disabled={isPosting}
                            className={`${actionButtonClass} bg-rose-600 text-white hover:bg-rose-700`}
                          >
                            {isPosting ? (
                              <>
                                <Loader2
                                  size={14}
                                  className="animate-spin"
                                />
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
    </>
  );
}

// ==================================================
// WRITE-OFF DETAILS CONTENT
// ==================================================

function WriteOffDetailsContent({ writeOff }) {
  const items = writeOff.items ?? [];

  const totalQuantity = items.reduce(
    (total, item) =>
      total + Number(item.writeOffQuantity || 0),
    0
  );

  const totalEstimatedCost = items.reduce(
    (total, item) =>
      total +
      Number(item.writeOffQuantity || 0) *
        Number(item.productBatch?.purchasePrice || 0),
    0
  );

  return (
    <div className="space-y-5 p-5 sm:p-6">
      {/* TITLE AND STATUS */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {writeOff.writeOffNumber}
          </h3>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Complete stock write-off record and audit information.
          </p>
        </div>

        <WriteOffStatusBadge status={writeOff.status} />
      </div>

      {/* REASON AND NOTES */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-2">
            <AlertTriangle
              size={16}
              className="text-rose-500"
            />

            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Write-off reason
            </p>
          </div>

          <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
            {writeOff.reason || "No reason provided."}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-2">
            <FileText
              size={16}
              className="text-blue-500"
            />

            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Notes
            </p>
          </div>

          <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
            {writeOff.notes || "No additional notes."}
          </p>
        </div>
      </div>

      {/* SUMMARY */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Products / batches
          </p>

          <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
            {items.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Total quantity removed
          </p>

          <p className="mt-2 text-xl font-bold text-rose-600 dark:text-rose-400">
            {formatQuantity(totalQuantity)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Estimated purchase cost
          </p>

          <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(totalEstimatedCost)}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Based on batch purchase prices
          </p>
        </div>
      </div>

      {/* ITEM DETAILS */}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
        <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
            Written-off products ({items.length})
          </h4>
        </div>

        {items.length === 0 ? (
          <p className="p-5 text-sm text-gray-500 dark:text-gray-400">
            No write-off items were returned.
          </p>
        ) : (
          <>
            {/* MOBILE ITEM CARDS */}

            <div className="space-y-3 p-3 md:hidden">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {item.product?.name || "Unknown product"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        SKU: {item.product?.sku || "—"}
                      </p>
                    </div>

                    <span className="shrink-0 text-sm font-bold text-rose-600 dark:text-rose-400">
                      -{formatQuantity(item.writeOffQuantity)}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Batch
                      </p>

                      <p className="mt-1 break-all text-sm font-medium text-gray-800 dark:text-gray-200">
                        {item.productBatch?.batchNumber || "—"}
                      </p>

                      {item.productBatch?.status && (
                        <p className="mt-1 text-xs text-gray-400">
                          {item.productBatch.status}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Purchase price
                      </p>

                      <p className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-200">
                        {formatCurrency(
                          item.productBatch?.purchasePrice || 0
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Quantity before
                      </p>

                      <p className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-200">
                        {item.quantityBefore === null ||
                        item.quantityBefore === undefined
                          ? "Not posted"
                          : formatQuantity(item.quantityBefore)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Quantity after
                      </p>

                      <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                        {item.quantityAfter === null ||
                        item.quantityAfter === undefined
                          ? "Not posted"
                          : formatQuantity(item.quantityAfter)}
                      </p>
                    </div>
                  </div>

                  {item.notes && (
                    <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Item notes
                      </p>

                      <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        {item.notes}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* DESKTOP ITEM TABLE */}

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900/40 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">
                      Product
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Batch
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Quantity removed
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Before
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      After
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Purchase price
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Item notes
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {items.map((item) => (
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

                      <td className="px-4 py-4 font-bold text-rose-600 dark:text-rose-400">
                        -{formatQuantity(item.writeOffQuantity)}
                      </td>

                      <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                        {item.quantityBefore === null ||
                        item.quantityBefore === undefined
                          ? "Not posted"
                          : formatQuantity(item.quantityBefore)}
                      </td>

                      <td className="px-4 py-4 font-semibold text-gray-900 dark:text-white">
                        {item.quantityAfter === null ||
                        item.quantityAfter === undefined
                          ? "Not posted"
                          : formatQuantity(item.quantityAfter)}
                      </td>

                      <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                        {formatCurrency(
                          item.productBatch?.purchasePrice || 0
                        )}
                      </td>

                      <td className="max-w-[220px] px-4 py-4 text-gray-600 dark:text-gray-300">
                        {item.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* AUDIT INFORMATION */}

      <div>
        <h4 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
          Audit information
        </h4>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created by
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {writeOff.createdBy?.username || "Unknown"}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Posted by
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {writeOff.postedBy?.username || "—"}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created at
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {formatInventoryDateTime(writeOff.createdAt)}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Posted at
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {writeOff.postedAt
                ? formatInventoryDateTime(writeOff.postedAt)
                : "Not posted"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// WRITE-OFF DETAILS MODAL
// ==================================================

function WriteOffDetails({
  writeOff,
  onClose,
  isLoading,
  isError,
  error,
  onRetry,
}) {
  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="write-off-details-title"
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-gray-50 shadow-2xl dark:bg-gray-950"
      >
        {/* MODAL HEADER */}

        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <Trash2 size={20} />
            </div>

            <div className="min-w-0">
              <h2
                id="write-off-details-title"
                className="font-bold text-gray-900 dark:text-white"
              >
                Write-off details
              </h2>

              <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                {writeOff?.writeOffNumber ||
                  "Stock write-off information"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:hover:bg-gray-800 dark:hover:text-white"
            aria-label="Close write-off details"
          >
            <X size={19} />
          </button>
        </div>

        {/* MODAL BODY */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-5 p-5 sm:p-6">
              <LoadingSkeleton rows={3} />
              <LoadingSkeleton rows={4} />
              <LoadingSkeleton rows={6} />
            </div>
          ) : isError ? (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  size={19}
                  className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
                />

                <div>
                  <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
                    Could not load write-off details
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
          ) : !writeOff ? (
            <p className="py-16 text-center text-sm text-gray-500 dark:text-gray-400">
              Write-off details are unavailable.
            </p>
          ) : (
            <WriteOffDetailsContent writeOff={writeOff} />
          )}
        </div>

        {/* MODAL FOOTER */}

        {!isLoading && !isError && writeOff && (
          <div className="flex shrink-0 justify-end border-t border-gray-200 bg-white px-5 py-3 dark:border-gray-800 dark:bg-gray-900">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ==================================================
// WRITE-OFF FORM MODAL
// ==================================================

function WriteOffFormModal({
  writeOff,
  isLoading,
  isError,
  error,
  onRetry,
  onClose,
  onSuccess,
}) {
  const isEditing = Boolean(writeOff?.id);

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
        aria-labelledby="write-off-form-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-gray-50 shadow-2xl dark:bg-gray-950"
      >
        <div className="flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900">
          <div>
            <h2
              id="write-off-form-title"
              className="text-base font-bold text-gray-900 dark:text-white"
            >
              {isEditing
                ? "Edit stock write-off"
                : "New stock write-off"}
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {isEditing
                ? writeOff.writeOffNumber
                : "Create a draft for inventory that must be removed."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Close form"
          >
            <X size={19} />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6">
          {isEditing && isLoading ? (
            <div className="space-y-4 py-4">
              <LoadingSkeleton rows={5} />
              <LoadingSkeleton rows={4} />
            </div>
          ) : isEditing && isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  size={19}
                  className="mt-0.5 text-red-600 dark:text-red-400"
                />

                <div>
                  <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
                    Could not load this write-off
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
          ) : isEditing && !writeOff ? (
            <p className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
              Write-off details are unavailable.
            </p>
          ) : (
            <StockWriteOffForm
              key={writeOff?.id || "new-write-off"}
              writeOff={writeOff}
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

export default function WriteOffManagement() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");

  const [selectedWriteOffId, setSelectedWriteOffId] =
    useState(null);

  const [editingWriteOffId, setEditingWriteOffId] =
    useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [postingWriteOffId, setPostingWriteOffId] =
    useState(null);

  const [actionError, setActionError] = useState("");

  const [writeOffToPost, setWriteOffToPost] =
    useState(null);

  const [isPostDialogOpen, setIsPostDialogOpen] =
    useState(false);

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
  } = useStockWriteOffReport(queryParams);

  // ------------------------------------------------
  // DETAIL QUERY
  // ------------------------------------------------

  const detailId =
    editingWriteOffId || selectedWriteOffId;

  const {
    data: detailResponse,
    isPending: detailLoading,
    isError: detailError,
    error: detailQueryError,
    refetch: refetchDetail,
  } = useStockWriteOff(detailId);

  const detailedWriteOff = useMemo(
    () => getWriteOff(detailResponse),
    [detailResponse]
  );

  // ------------------------------------------------
  // POST MUTATION
  // ------------------------------------------------

  const postMutation = usePostStockWriteOff();

  // ------------------------------------------------
  // REPORT DATA
  // ------------------------------------------------

  const writeOffs = useMemo(
    () => getWriteOffs(data),
    [data]
  );

  const pagination = useMemo(
    () => getPagination(data),
    [data]
  );

  const filteredWriteOffs = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return writeOffs;

    return writeOffs.filter((writeOff) => {
      const searchableValues = [
        writeOff.writeOffNumber,
        writeOff.status,
        writeOff.reason,
        writeOff.notes,
        writeOff.createdBy?.username,
        writeOff.postedBy?.username,
        ...(writeOff.items ?? []).flatMap((item) => [
          item.product?.name,
          item.product?.sku,
          item.productBatch?.batchNumber,
          item.notes,
        ]),
      ];

      return searchableValues.some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(normalizedSearch)
      );
    });
  }, [writeOffs, search]);

  // ------------------------------------------------
  // SUMMARY
  // ------------------------------------------------

  const totalWriteOffs =
    pagination.total ??
    pagination.totalItems ??
    filteredWriteOffs.length;

  const totalPages =
    pagination.totalPages ??
    Math.max(
      1,
      Math.ceil(totalWriteOffs / PAGE_SIZE)
    );

  const currentPage = pagination.page ?? page;

  const postedCount = writeOffs.filter(
    (writeOff) => writeOff.status === "POSTED"
  ).length;

  const draftCount = writeOffs.filter(
    (writeOff) => writeOff.status === "DRAFT"
  ).length;

  const totalQuantity = writeOffs.reduce(
    (total, writeOff) =>
      total +
      (writeOff.items ?? []).reduce(
        (itemTotal, item) =>
          itemTotal + Number(item.writeOffQuantity || 0),
        0
      ),
    0
  );

  // ------------------------------------------------
  // FILTER ACTIONS
  // ------------------------------------------------

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
    setSelectedWriteOffId(null);
    setEditingWriteOffId(null);
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setSelectedWriteOffId(null);
  };

  // ------------------------------------------------
  // CREATE
  // ------------------------------------------------

  const handleCreate = () => {
    setActionError("");
    setSelectedWriteOffId(null);
    setEditingWriteOffId(null);
    setIsFormOpen(true);
  };

  // ------------------------------------------------
  // EDIT
  // ------------------------------------------------

  const handleEdit = (writeOffId) => {
    setActionError("");
    setSelectedWriteOffId(null);
    setEditingWriteOffId(writeOffId);
    setIsFormOpen(true);
  };

  // ------------------------------------------------
  // VIEW
  // ------------------------------------------------

  const handleSelect = (writeOffId) => {
    setEditingWriteOffId(null);
    setSelectedWriteOffId(writeOffId);
  };

  // ------------------------------------------------
  // CLOSE DETAILS MODAL
  // ------------------------------------------------

  const handleCloseDetails = () => {
    setSelectedWriteOffId(null);
  };

  // ------------------------------------------------
  // CLOSE FORM
  // ------------------------------------------------

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingWriteOffId(null);
  };

  // ------------------------------------------------
  // FORM SUCCESS
  // ------------------------------------------------

  const handleFormSuccess = () => {
    const wasEditing = Boolean(editingWriteOffId);

    setIsFormOpen(false);
    setEditingWriteOffId(null);
    setSelectedWriteOffId(null);
    setActionError("");

    toast.success(
      wasEditing
        ? "Stock write-off draft updated successfully."
        : "Stock write-off draft created successfully."
    );
  };

  // ------------------------------------------------
  // OPEN POST CONFIRMATION
  // ------------------------------------------------

  const handlePost = (writeOff) => {
    if (!writeOff?.id || postingWriteOffId) {
      return;
    }

    setActionError("");
    setWriteOffToPost(writeOff);
    setIsPostDialogOpen(true);
  };

  // ------------------------------------------------
  // CONFIRM AND POST
  // ------------------------------------------------

  const handleConfirmPost = async () => {
    if (!writeOffToPost?.id || postingWriteOffId) {
      return;
    }

    const writeOffId = writeOffToPost.id;

    setActionError("");
    setPostingWriteOffId(writeOffId);

    try {
      await postMutation.mutateAsync(writeOffId);

      setSelectedWriteOffId(writeOffId);
      setEditingWriteOffId(null);

      setIsPostDialogOpen(false);
      setWriteOffToPost(null);

      toast.success(
        "Stock write-off posted successfully. Inventory quantities have been updated."
      );
    } catch (error) {
      const message =
        getInventoryErrorMessage(error) ||
        "Could not post the stock write-off.";

      setActionError(message);

      toast.error(message);
    } finally {
      setPostingWriteOffId(null);
    }
  };

  // ------------------------------------------------
  // CONFIRMATION DIALOG OPEN STATE
  // ------------------------------------------------

  const handlePostDialogOpenChange = (open) => {
    if (postingWriteOffId) {
      return;
    }

    setIsPostDialogOpen(open);

    if (!open) {
      setWriteOffToPost(null);
    }
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            <Trash2 size={22} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Stock Write-offs
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage expired, damaged and otherwise removed inventory.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
        >
          <Plus size={17} />
          New write-off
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <WriteOffStatCard
          title="Total write-offs"
          value={isPending ? "—" : totalWriteOffs}
          description="Matching current filters"
          icon={Layers3}
          iconClass="text-blue-600 dark:text-blue-400"
          iconBackground="bg-blue-50 dark:bg-blue-500/10"
        />

        <WriteOffStatCard
          title="Posted write-offs"
          value={isPending ? "—" : postedCount}
          description="Completed stock removals"
          icon={CheckCircle2}
          iconClass="text-emerald-600 dark:text-emerald-400"
          iconBackground="bg-emerald-50 dark:bg-emerald-500/10"
        />

        <WriteOffStatCard
          title="Draft write-offs"
          value={isPending ? "—" : draftCount}
          description="Not yet posted"
          icon={Clock}
          iconClass="text-amber-600 dark:text-amber-400"
          iconBackground="bg-amber-50 dark:bg-amber-500/10"
        />

        <WriteOffStatCard
          title="Quantity removed"
          value={
            isPending
              ? "—"
              : formatQuantity(totalQuantity)
          }
          description="Units in returned write-offs"
          icon={TrendingDown}
          iconClass="text-rose-600 dark:text-rose-400"
          iconBackground="bg-rose-50 dark:bg-rose-500/10"
        />
      </div>

      {/* FILTERS */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 dark:border-gray-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Filter
              size={17}
              className="text-gray-500 dark:text-gray-400"
            />

            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Filter write-offs
            </h3>
          </div>

          <span className="text-xs text-gray-500 dark:text-gray-400">
            {totalWriteOffs} matching records
          </span>
        </div>

        <div className="space-y-4 p-5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search write-off number, product, batch, reason or user..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10 dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:focus:bg-gray-900"
            />
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Write-off status
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                { value: "ALL", label: "All write-offs" },
                { value: "DRAFT", label: "Draft" },
                { value: "POSTED", label: "Posted" },
              ].map((filter) => {
                const active = status === filter.value;

                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() =>
                      handleStatusChange(filter.value)
                    }
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "border-primary bg-primary text-white shadow-sm"
                        : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* TABLE / MOBILE CARDS */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 dark:border-gray-700 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Write-off history
            </h3>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Audit trail of removed inventory.
            </p>
          </div>

          {!isPending && !isError && (
            <span className="w-fit rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              {filteredWriteOffs.length} records on this page
            </span>
          )}
        </div>

        {isPending ? (
          <div className="p-5">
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
                  Failed to load write-offs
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
            <WriteOffTable
              writeOffs={filteredWriteOffs}
              selectedWriteOffId={selectedWriteOffId}
              postingWriteOffId={postingWriteOffId}
              onSelect={handleSelect}
              onEdit={handleEdit}
              onPost={handlePost}
            />

            {/* PAGINATION */}

            {totalWriteOffs > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 dark:border-gray-700 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Page{" "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {currentPage}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {totalPages}
                  </span>
                  {" · "}
                  {totalWriteOffs} total write-offs
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.max(1, current - 1)
                      )
                    }
                    disabled={
                      currentPage <= 1 || isFetching
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <span className="min-w-[90px] text-center text-sm font-medium text-gray-600 dark:text-gray-300">
                    {currentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages, current + 1)
                      )
                    }
                    disabled={
                      currentPage >= totalPages ||
                      isFetching
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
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

      {/* FETCHING INDICATOR */}

      {!isPending && !isError && isFetching && (
        <p className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <RefreshCw
            size={13}
            className="animate-spin"
          />
          Updating write-offs...
        </p>
      )}

      {/* DETAILS MODAL */}

      {selectedWriteOffId && (
        <WriteOffDetails
          writeOff={detailedWriteOff}
          isLoading={detailLoading}
          isError={detailError}
          error={detailQueryError}
          onRetry={() => refetchDetail()}
          onClose={handleCloseDetails}
        />
      )}

      {/* CREATE / EDIT MODAL */}

      {isFormOpen && (
        <WriteOffFormModal
          writeOff={
            editingWriteOffId
              ? detailedWriteOff
              : null
          }
          isLoading={
            Boolean(editingWriteOffId) &&
            detailLoading
          }
          isError={
            Boolean(editingWriteOffId) &&
            detailError
          }
          error={detailQueryError}
          onRetry={() => refetchDetail()}
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* POST WRITE-OFF CONFIRMATION */}

      <ConfirmDialog
        open={isPostDialogOpen}
        onOpenChange={handlePostDialogOpenChange}
        title="Post stock write-off?"
        description="Please review this action carefully before continuing."
        confirmText="Post write-off"
        cancelText="Keep as draft"
        onConfirm={handleConfirmPost}
        isPending={Boolean(postingWriteOffId)}
        variant="danger"
      >
        <div className="space-y-3">
          {/* WRITE-OFF REFERENCE */}

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Write-off reference
            </p>

            <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
              {writeOffToPost?.writeOffNumber || "—"}
            </p>

            {writeOffToPost?.reason && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {writeOffToPost.reason}
              </p>
            )}
          </div>

          {/* CONFIRMATION MESSAGE */}

          <div className="space-y-2">
            <p>
              You are about to permanently remove the recorded
              quantities from the affected product batches.
            </p>

            <p>
              This will also create stock movement records and
              update your inventory reports and stock valuation.
            </p>
          </div>

          {/* IMPORTANT WARNING */}

          <div className="rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/40 dark:bg-red-950/30">
            <p className="text-xs font-semibold text-red-700 dark:text-red-400">
              Important
            </p>

            <p className="mt-1 text-xs leading-5 text-red-600 dark:text-red-300">
              Once posted, this write-off cannot be edited or
              posted again. Verify the quantities and affected
              batches before continuing.
            </p>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
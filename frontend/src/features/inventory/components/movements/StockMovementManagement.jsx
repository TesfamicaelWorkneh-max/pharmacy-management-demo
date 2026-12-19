"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  User,
  AlertTriangle,
  CalendarDays,
  Boxes,
  Clock3,
  Eye,
  X,
} from "lucide-react";

import { useStockMovements } from "../../hooks/useInventory";

import {
  STOCK_MOVEMENT_FILTERS,
  formatMovementType,
  formatQuantity,
  formatCurrency,
  formatInventoryDateTime,
  getInventoryErrorMessage,
} from "../../utils/inventory.utils";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

// ==================================================
// CONSTANTS
// ==================================================

const PAGE_SIZE = 10;

// ==================================================
// RESPONSE HELPERS
// ==================================================

const getMovements = (response) =>
  response?.data?.movements ?? response?.movements ?? [];

const getPagination = (response) =>
  response?.data?.pagination ??
  response?.pagination ?? {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  };

const getSummary = (response) =>
  response?.data?.summary ?? response?.summary ?? null;

// ==================================================
// MOVEMENT HELPERS
// ==================================================

const getMovementColor = (type) => {
  switch (type) {
    case "STOCK_RECEIVED":
    case "OPENING_BALANCE":
    case "SALE_RETURN":
    case "ADJUSTMENT_IN":
      return {
        text: "text-green-700 dark:text-green-400",
        background: "bg-green-100 dark:bg-green-500/10",
        border: "border-green-200 dark:border-green-800/50",
      };

    case "SALE":
    case "WRITE_OFF":
    case "ADJUSTMENT_OUT":
      return {
        text: "text-red-700 dark:text-red-400",
        background: "bg-red-100 dark:bg-red-500/10",
        border: "border-red-200 dark:border-red-800/50",
      };

    default:
      return {
        text: "text-gray-700 dark:text-gray-300",
        background: "bg-gray-100 dark:bg-gray-700",
        border: "border-gray-200 dark:border-gray-600",
      };
  }
};

const getMovementIcon = (type) => {
  switch (type) {
    case "STOCK_RECEIVED":
    case "OPENING_BALANCE":
    case "SALE_RETURN":
    case "ADJUSTMENT_IN":
      return ArrowDownLeft;

    case "SALE":
    case "WRITE_OFF":
    case "ADJUSTMENT_OUT":
      return ArrowUpRight;

    default:
      return ArrowLeftRight;
  }
};

const formatMovementQuantity = (quantity) => {
  const value = Number(quantity || 0);

  if (value > 0) {
    return `+${formatQuantity(value)}`;
  }

  return formatQuantity(value);
};

// ==================================================
// STAT CARD
// ==================================================

function MovementStatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className="rounded-lg bg-blue-100 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// ==================================================
// MOVEMENT TYPE BADGE
// ==================================================

function MovementTypeBadge({ type }) {
  const colors = getMovementColor(type);
  const Icon = getMovementIcon(type);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${colors.background} ${colors.text}`}
    >
      <Icon size={13} />
      {formatMovementType(type)}
    </span>
  );
}

// ==================================================
// QUANTITY BADGE
// ==================================================

function MovementQuantity({ quantity }) {
  const value = Number(quantity || 0);

  const color =
    value > 0
      ? "text-green-700 dark:text-green-400"
      : value < 0
        ? "text-red-700 dark:text-red-400"
        : "text-gray-600 dark:text-gray-300";

  return (
    <span className={`text-base font-bold tabular-nums ${color}`}>
      {formatMovementQuantity(quantity)}
    </span>
  );
}

// ==================================================
// SKELETON
// ==================================================

function MovementManagementSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800"
          >
            <div className="space-y-3">
              <div className="h-4 w-28 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
              <div className="h-8 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
              <div className="h-3 w-36 animate-pulse rounded bg-gray-100 dark:bg-gray-700" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-4 lg:flex-row lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-10 w-28 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700"
              />
            ))}
          </div>

          <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700 lg:max-w-sm" />
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-5 hidden grid-cols-9 gap-4 border-b border-gray-100 pb-4 dark:border-gray-700 lg:grid">
          {Array.from({ length: 9 }).map((_, index) => (
            <div
              key={index}
              className="h-3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"
            />
          ))}
        </div>

        <LoadingSkeleton rows={6} />
      </div>
    </div>
  );
}

// ==================================================
// MOBILE MOVEMENT CARD
// ==================================================

function MovementMobileCard({ movement, onSelect }) {
  const colors = getMovementColor(movement.movementType);
  const Icon = getMovementIcon(movement.movementType);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-green-300 active:scale-[0.99] dark:border-gray-700 dark:bg-gray-800 dark:hover:border-green-700"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors.background} ${colors.text}`}
          >
            <Icon size={20} />
          </div>

          <div className="min-w-0">
            <h4 className="truncate text-sm font-bold text-gray-900 dark:text-white">
              {movement.product?.name || "Unknown product"}
            </h4>

            <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
              SKU: {movement.product?.sku || "—"}
            </p>
          </div>
        </div>

        <MovementQuantity quantity={movement.quantityDelta} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <MovementTypeBadge type={movement.movementType} />

        {movement.productBatch?.status && (
          <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            {movement.productBatch.status}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2.5 dark:bg-gray-900/60">
        <div className="flex min-w-0 items-center gap-2">
          <Boxes size={15} className="shrink-0 text-gray-400" />

          <span className="truncate text-xs text-gray-500 dark:text-gray-400">
            Batch
          </span>
        </div>

        <span className="truncate text-xs font-semibold text-gray-800 dark:text-gray-200">
          {movement.productBatch?.batchNumber || "No batch"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-gray-100 p-2 dark:border-gray-700">
          <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
            Before
          </p>

          <p className="mt-1 truncate text-sm font-semibold text-gray-700 dark:text-gray-300">
            {formatQuantity(movement.quantityBefore)}
          </p>
        </div>

        <div className="rounded-lg border border-gray-100 p-2 dark:border-gray-700">
          <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
            After
          </p>

          <p className="mt-1 truncate text-sm font-bold text-gray-900 dark:text-white">
            {formatQuantity(movement.quantityAfter)}
          </p>
        </div>

        <div className="rounded-lg border border-gray-100 p-2 dark:border-gray-700">
          <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
            Unit cost
          </p>

          <p className="mt-1 truncate text-sm font-semibold text-gray-700 dark:text-gray-300">
            {formatCurrency(movement.unitCostSnapshot)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarDays size={14} className="shrink-0 text-gray-400" />

          <span className="truncate text-xs text-gray-500 dark:text-gray-400">
            {formatInventoryDateTime(movement.occurredAt)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-green-700 dark:text-green-400">
          <Eye size={14} />
          Details
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
        <User size={13} />

        <span className="truncate">
          {movement.createdBy?.username || "Unknown"}
        </span>

        <span className="ml-auto flex shrink-0 items-center gap-1">
          <Clock3 size={12} />
          Recorded
        </span>
      </div>
    </button>
  );
}

// ==================================================
// MOVEMENT TABLE
// ==================================================

function MovementTable({ movements, onSelectMovement }) {
  if (!movements.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center dark:border-gray-700 dark:bg-gray-800">
        <Activity size={40} className="text-gray-400" />

        <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">
          No stock movements found
        </h3>

        <p className="mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
          No movements match your current search and filters.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 lg:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900/60 dark:text-gray-400">
              <tr>
                <th className="px-5 py-4 font-semibold">Date</th>
                <th className="px-5 py-4 font-semibold">Product</th>
                <th className="px-5 py-4 font-semibold">Batch</th>
                <th className="px-5 py-4 font-semibold">Movement</th>
                <th className="px-5 py-4 font-semibold">Quantity change</th>
                <th className="px-5 py-4 font-semibold">Before</th>
                <th className="px-5 py-4 font-semibold">After</th>
                <th className="px-5 py-4 font-semibold">Unit cost</th>
                <th className="px-5 py-4 font-semibold">Recorded by</th>
                <th className="px-5 py-4 font-semibold">Details</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {movements.map((movement) => (
                <tr
                  key={movement.id}
                  className="transition hover:bg-gray-50 dark:hover:bg-gray-700/30"
                >
                  <td className="whitespace-nowrap px-5 py-4">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {formatInventoryDateTime(movement.occurredAt)}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Recorded: {formatInventoryDateTime(movement.createdAt)}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {movement.product?.name || "Unknown product"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {movement.product?.sku || "—"}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-800 dark:text-gray-200">
                      {movement.productBatch?.batchNumber || "—"}
                    </p>

                    {movement.productBatch?.status && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {movement.productBatch.status}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <MovementTypeBadge type={movement.movementType} />
                  </td>

                  <td className="px-5 py-4">
                    <MovementQuantity quantity={movement.quantityDelta} />
                  </td>

                  <td className="px-5 py-4 text-gray-700 dark:text-gray-300">
                    {formatQuantity(movement.quantityBefore)}
                  </td>

                  <td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">
                    {formatQuantity(movement.quantityAfter)}
                  </td>

                  <td className="px-5 py-4 text-gray-700 dark:text-gray-300">
                    {formatCurrency(movement.unitCostSnapshot)}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                        <User size={15} />
                      </div>

                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {movement.createdBy?.username || "Unknown"}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onSelectMovement(movement.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      <Eye size={14} />
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 bg-gray-50/70 px-5 py-3 dark:border-gray-700 dark:bg-gray-900/30">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Showing {movements.length} movement
            {movements.length === 1 ? "" : "s"} on this page
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
        {movements.map((movement) => (
          <MovementMobileCard
            key={movement.id}
            movement={movement}
            onSelect={() => onSelectMovement(movement.id)}
          />
        ))}
      </div>

      <div className="mt-3 lg:hidden">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Showing {movements.length} movement
          {movements.length === 1 ? "" : "s"} on this page
        </p>
      </div>
    </>
  );
}

// ==================================================
// MOVEMENT DETAILS
// ==================================================

function MovementDetails({ movement }) {
  if (!movement) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400">
            <Activity size={20} />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Movement details
            </h3>

            <p className="text-sm text-gray-500 dark:text-gray-400">
              Additional transaction information
            </p>
          </div>
        </div>

        <MovementTypeBadge type={movement.movementType} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Product
          </p>

          <p className="mt-1 font-semibold text-gray-900 dark:text-white">
            {movement.product?.name || "Unknown product"}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            SKU: {movement.product?.sku || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Batch
          </p>

          <p className="mt-1 font-semibold text-gray-900 dark:text-white">
            {movement.productBatch?.batchNumber || "No batch"}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Status: {movement.productBatch?.status || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Quantity before
          </p>

          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {formatQuantity(movement.quantityBefore)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Quantity after
          </p>

          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {formatQuantity(movement.quantityAfter)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Quantity change
          </p>

          <div className="mt-1">
            <MovementQuantity quantity={movement.quantityDelta} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Unit cost snapshot
          </p>

          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(movement.unitCostSnapshot)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Movement date
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {formatInventoryDateTime(movement.occurredAt)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Recorded date
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {formatInventoryDateTime(movement.createdAt)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Recorded by
          </p>

          <div className="mt-1 flex items-center gap-2">
            <User size={15} className="text-gray-400" />

            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {movement.createdBy?.username || "Unknown"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Created by ID
          </p>

          <p className="mt-1 break-all text-sm font-medium text-gray-800 dark:text-gray-200">
            {movement.createdById || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Reference type
          </p>

          <p className="mt-1 break-all text-sm font-medium text-gray-800 dark:text-gray-200">
            {movement.referenceType || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Reference ID
          </p>

          <p className="mt-1 break-all text-sm font-medium text-gray-800 dark:text-gray-200">
            {movement.referenceId || "—"}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Reason
        </p>

        <p className="mt-2 text-sm text-gray-800 dark:text-gray-200">
          {movement.reason || "No reason provided"}
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Notes
        </p>

        <p className="mt-2 whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">
          {movement.notes || "No additional notes"}
        </p>
      </div>
    </div>
  );
}

// ==================================================
// MOVEMENT DETAILS MODAL
// ==================================================

function MovementDetailsModal({ movement, onClose }) {
  useEffect(() => {
    if (!movement) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [movement, onClose]);

  if (!movement) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-5 py-4 dark:border-gray-700 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400">
              <Activity size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Stock Movement Details
              </h2>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Full inventory transaction information
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close movement details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          <MovementDetails movement={movement} />
        </div>

        <div className="flex justify-end border-t border-gray-200 px-5 py-4 dark:border-gray-700 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// PAGINATION
// ==================================================

function MovementPagination({ pagination, onPageChange, isFetching }) {
  const {
    page = 1,
    limit = PAGE_SIZE,
    total = 0,
    totalPages = 0,
  } = pagination;

  if (totalPages <= 1) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col gap-3 border-t border-gray-200 pt-4 dark:border-gray-700 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Showing{" "}
        <span className="font-semibold text-gray-900 dark:text-white">
          {start}
        </span>
        {" - "}
        <span className="font-semibold text-gray-900 dark:text-white">
          {end}
        </span>
        {" of "}
        <span className="font-semibold text-gray-900 dark:text-white">
          {total}
        </span>
        {" movements"}
      </p>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1 || isFetching}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <ChevronLeft size={16} />
          Previous
        </button>

        <span className="min-w-20 text-center text-sm font-medium text-gray-700 dark:text-gray-300">
          {page} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages || isFetching}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ==================================================
// BOTTOM MOVEMENT SELECTION TABS
// ==================================================

function MovementSelectionTabs({ movements, selectedMovementId, onSelect }) {
  if (!movements.length) return null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            Movement details
          </h3>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Select a batch movement to view more information
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
          {movements.length} records
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {movements.map((movement, index) => {
          const isActive = selectedMovementId === movement.id;
          const colors = getMovementColor(movement.movementType);
          const Icon = getMovementIcon(movement.movementType);

          return (
            <button
              key={movement.id}
              type="button"
              onClick={() => onSelect(movement.id)}
              aria-pressed={isActive}
              className={`group flex min-w-[175px] max-w-[230px] shrink-0 items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all duration-200 ${
                isActive
                  ? "border-green-600 bg-green-50 shadow-sm ring-1 ring-green-600/20 dark:border-green-500 dark:bg-green-500/10 dark:ring-green-500/20"
                  : "border-gray-200 bg-gray-50 hover:border-green-300 hover:bg-green-50/50 dark:border-gray-700 dark:bg-gray-900/50 dark:hover:border-green-700 dark:hover:bg-green-500/5"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  isActive
                    ? "bg-green-600 text-white dark:bg-green-500"
                    : `${colors.background} ${colors.text}`
                }`}
              >
                <Icon size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-xs font-semibold ${
                    isActive
                      ? "text-green-800 dark:text-green-300"
                      : "text-gray-800 dark:text-gray-200"
                  }`}
                >
                  {movement.productBatch?.batchNumber || "No batch"}
                </p>

                <p className="mt-1 truncate text-[11px] text-gray-500 dark:text-gray-400">
                  {movement.product?.name || "Movement"}
                </p>

                <p
                  className={`mt-1 text-xs font-bold ${
                    Number(movement.quantityDelta) > 0
                      ? "text-green-700 dark:text-green-400"
                      : Number(movement.quantityDelta) < 0
                        ? "text-red-700 dark:text-red-400"
                        : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {formatMovementQuantity(movement.quantityDelta)}
                </p>
              </div>

              <div
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold ${
                  isActive
                    ? "border-green-600 bg-green-600 text-white dark:border-green-500 dark:bg-green-500"
                    : "border-gray-300 text-gray-400 dark:border-gray-600"
                }`}
              >
                {isActive ? "✓" : index + 1}
              </div>
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[11px] text-gray-400">
        Swipe horizontally to view more movements.
      </p>
    </div>
  );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function StockMovementManagement() {
  const [page, setPage] = useState(1);
  const [movementType, setMovementType] = useState("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedMovementId, setSelectedMovementId] = useState(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setSelectedMovementId(null);
  }, [movementType]);

  const queryParams = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      movementType,
      search: debouncedSearch,
    }),
    [page, movementType, debouncedSearch],
  );

  const {
    data,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useStockMovements(queryParams);

  const movements = useMemo(() => getMovements(data), [data]);

  const pagination = useMemo(() => getPagination(data), [data]);

  const summary = useMemo(() => getSummary(data), [data]);

  const totalMovements = summary?.totalMovements ?? pagination.total ?? 0;

  const positiveMovements =
    summary?.positiveMovements ??
    movements.filter((movement) => Number(movement.quantityDelta) > 0).length;

  const negativeMovements =
    summary?.negativeMovements ??
    movements.filter((movement) => Number(movement.quantityDelta) < 0).length;

  const selectedMovement = movements.find(
    (movement) => movement.id === selectedMovementId,
  );

  const handleSelectMovement = (movementId) => {
    setSelectedMovementId(movementId);
  };

  const closeMovementDetails = () => {
    setSelectedMovementId(null);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div>
        <div className="flex items-center gap-2">
          <Activity size={22} className="text-primary" />

          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Stock Movements
          </h2>
        </div>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Track every stock increase, decrease, and inventory transaction.
        </p>
      </div>

      {/* INITIAL LOADING */}

      {isPending ? (
        <MovementManagementSkeleton />
      ) : isError && !data ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={20}
              className="mt-0.5 text-red-600 dark:text-red-400"
            />

            <div>
              <h3 className="font-semibold text-red-700 dark:text-red-400">
                Failed to load stock movements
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
          {/* SUMMARY */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MovementStatCard
              title="Total movements"
              value={totalMovements}
              description="Records matching current filters"
              icon={ArrowLeftRight}
            />

            <MovementStatCard
              title="Stock increases"
              value={positiveMovements}
              description="Positive quantity movements"
              icon={ArrowDownLeft}
            />

            <MovementStatCard
              title="Stock decreases"
              value={negativeMovements}
              description="Negative quantity movements"
              icon={ArrowUpRight}
            />
          </div>

          {/* FILTERS */}

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMovementType("ALL");
                    setSelectedMovementId(null);
                  }}
                  aria-pressed={movementType === "ALL"}
                  className={`min-h-10 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                    movementType === "ALL"
                      ? "border-green-700 bg-green-600 !text-white shadow-md shadow-green-600/20 hover:bg-green-700 dark:border-green-500 dark:bg-green-600 dark:!text-white"
                      : "border-gray-300 bg-white !text-gray-700 hover:border-green-500 hover:bg-green-50 hover:!text-green-800 dark:border-gray-600 dark:bg-gray-900 dark:!text-gray-300 dark:hover:border-green-500 dark:hover:bg-green-500/10 dark:hover:!text-green-400"
                  }`}
                >
                  All movements
                </button>

                {STOCK_MOVEMENT_FILTERS.filter(
                  (filter) => filter.value !== "ALL",
                ).map((filter) => {
                  const isActive = movementType === filter.value;

                  return (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => {
                        setMovementType(filter.value);
                        setSelectedMovementId(null);
                      }}
                      aria-pressed={isActive}
                      className={`min-h-10 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "border-green-700 bg-green-600 !text-white shadow-md shadow-green-600/20 hover:bg-green-700 dark:border-green-500 dark:bg-green-600 dark:!text-white"
                          : "border-gray-300 bg-white !text-gray-700 hover:border-green-500 hover:bg-green-50 hover:!text-green-800 dark:border-gray-600 dark:bg-gray-900 dark:!text-gray-300 dark:hover:border-green-500 dark:hover:bg-green-500/10 dark:hover:!text-green-400"
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:max-w-sm">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSelectedMovementId(null);
                  }}
                  placeholder="Search product, batch, reference..."
                  className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:focus:border-green-500"
                />
              </div>
            </div>
          </div>

          {/* RESULTS HEADER */}

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Movement Records
              </h3>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {pagination.total ?? movements.length} matching movements
              </p>
            </div>

            {isFetching && (
              <span className="inline-flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <RefreshCw size={13} className="animate-spin" />
                Updating...
              </span>
            )}
          </div>

          {/* TABLE / MOBILE CARDS */}

          <MovementTable
            movements={movements}
            onSelectMovement={handleSelectMovement}
          />

          {/* PAGINATION */}

          <MovementPagination
            pagination={pagination}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setSelectedMovementId(null);
            }}
            isFetching={isFetching}
          />

          {/* BOTTOM MOVEMENT TABS */}

          <MovementSelectionTabs
            movements={movements}
            selectedMovementId={selectedMovementId}
            onSelect={handleSelectMovement}
          />
        </>
      )}

      {/* DETAILS MODAL */}

      <MovementDetailsModal
        movement={selectedMovement}
        onClose={closeMovementDetails}
      />
    </div>
  );
}
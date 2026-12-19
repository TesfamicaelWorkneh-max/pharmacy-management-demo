
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  Package,
  RefreshCw,
  Search,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Boxes,
  Wallet,
  TrendingDown,
} from "lucide-react";

import { useExpiryReport } from "../../hooks/useInventory";

import {
  formatCurrency,
  formatQuantity,
  formatInventoryDate,
  getInventoryErrorMessage,
} from "../../utils/inventory.utils";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

// ==================================================
// CONSTANTS
// ==================================================

const PAGE_SIZE = 10;

const EXPIRY_FILTERS = [
  { value: "ALL", label: "All batches", icon: Package },
  { value: "EXPIRED", label: "Expired", icon: AlertTriangle },
  {
    value: "EXPIRING_SOON",
    label: "Expiring soon",
    icon: CalendarClock,
  },
];

// ==================================================
// HELPERS
// ==================================================

const getBatches = (response) => {
  return response?.data?.batches ?? response?.batches ?? [];
};

const getPagination = (response) => {
  return (
    response?.data?.pagination ??
    response?.pagination ??
    {
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 0,
    }
  );
};

const getSummary = (response) => {
  return (
    response?.data?.summary ??
    response?.summary ??
    null
  );
};

const getExpiryStatusLabel = (status) => {
  switch (status) {
    case "EXPIRED":
      return "Expired";
    case "EXPIRING_SOON":
      return "Expiring soon";
    default:
      return "Unknown";
  }
};

const getExpiryStatusStyles = (status) => {
  switch (status) {
    case "EXPIRED":
      return "bg-red-100 text-red-700 ring-1 ring-inset ring-red-200 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/20";

    case "EXPIRING_SOON":
      return "bg-amber-100 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20";

    default:
      return "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-600";
  }
};

const getDaysLabel = (days) => {
  if (days < 0) {
    return `Expired ${Math.abs(days)} days ago`;
  }

  if (days === 0) {
    return "Expires today";
  }

  if (days === 1) {
    return "1 day remaining";
  }

  return `${days} days remaining`;
};

// ==================================================
// STAT CARD
// ==================================================

function ExpiryStatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}) {
  const colors = {
    red: "bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400",
    amber:
      "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
    blue: "bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            {value}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className={`shrink-0 rounded-xl p-3 ${colors[color]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// ==================================================
// SKELETON LOADING
// ==================================================

function ExpiryManagementSkeleton() {
  return (
    <div className="space-y-6">
      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-3">
                <div className="h-4 w-28 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                <div className="h-8 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                <div className="h-3 w-36 animate-pulse rounded bg-gray-100 dark:bg-gray-700/70" />
              </div>

              <div className="h-11 w-11 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-700" />
            </div>
          </div>
        ))}
      </div>

      {/* FILTERS */}

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-10 w-28 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700"
              />
            ))}
          </div>

          <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700 lg:max-w-sm" />
        </div>
      </div>

      {/* TABLE / MOBILE CARD SKELETON */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-5 hidden grid-cols-7 gap-4 border-b border-gray-100 pb-4 dark:border-gray-700 lg:grid">
          {[1, 2, 3, 4, 5, 6, 7].map((item) => (
            <div
              key={item}
              className="h-3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"
            />
          ))}
        </div>

        <div className="hidden lg:block">
          <LoadingSkeleton rows={6} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-700"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-700" />

                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-gray-100 dark:bg-gray-700" />
                </div>
              </div>

              <div className="h-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700" />

              <div className="grid grid-cols-2 gap-3">
                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700" />
                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700" />
                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700" />
                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================================================
// MOBILE EXPIRY CARD
// ==================================================

function ExpiryMobileCard({ batch }) {
  const isExpired = batch.expiryStatus === "EXPIRED";

  const statusIcon = isExpired ? AlertTriangle : CalendarClock;

  const StatusIcon = statusIcon;

  const statusColor = isExpired
    ? "text-red-600 dark:text-red-400"
    : "text-amber-600 dark:text-amber-400";

  const cardAccent = isExpired
    ? "border-l-4 border-l-red-500"
    : "border-l-4 border-l-amber-500";

  return (
    <div
      className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-800 ${cardAccent}`}
    >
      <div className="p-4">
        {/* PRODUCT HEADER */}

        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isExpired
                  ? "bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                  : "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
              }`}
            >
              <Package size={21} />
            </div>

            <div className="min-w-0">
              <h3 className="break-words text-sm font-bold text-gray-900 dark:text-white">
                {batch.productName || "Unknown product"}
              </h3>

              <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                SKU: {batch.sku || "—"}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${getExpiryStatusStyles(
              batch.expiryStatus,
            )}`}
          >
            <StatusIcon size={12} />
            {getExpiryStatusLabel(batch.expiryStatus)}
          </span>
        </div>

        {/* BATCH NUMBER */}

        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2.5 dark:bg-gray-900/60">
          <div className="flex items-center gap-2">
            <Boxes size={15} className="text-gray-400" />

            <span className="text-xs text-gray-500 dark:text-gray-400">
              Batch number
            </span>
          </div>

          <span className="break-all text-xs font-semibold text-gray-800 dark:text-gray-200">
            {batch.batchNumber || "—"}
          </span>
        </div>

        {/* EXPIRY DATE */}

        <div
          className={`mt-3 flex items-center gap-3 rounded-lg p-3 ${
            isExpired
              ? "bg-red-50 dark:bg-red-500/5"
              : "bg-amber-50 dark:bg-amber-500/5"
          }`}
        >
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              isExpired
                ? "bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                : "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
            }`}
          >
            <CalendarDays size={18} />
          </div>

          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Expiry date
            </p>

            <p className={`mt-1 text-sm font-bold ${statusColor}`}>
              {formatInventoryDate(batch.expiryDate)}
            </p>

            <p className={`mt-1 text-xs font-medium ${statusColor}`}>
              {getDaysLabel(Number(batch.daysUntilExpiry))}
            </p>
          </div>
        </div>

        {/* INVENTORY DETAILS GRID */}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-700">
            <div className="flex items-center gap-1.5 text-gray-400">
              <Package size={13} />

              <p className="text-[10px] font-medium uppercase tracking-wide">
                Remaining
              </p>
            </div>

            <p className="mt-2 text-sm font-bold text-gray-900 dark:text-white">
              {formatQuantity(batch.remainingQuantity)}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-700">
            <div className="flex items-center gap-1.5 text-gray-400">
              <Wallet size={13} />

              <p className="text-[10px] font-medium uppercase tracking-wide">
                Purchase price
              </p>
            </div>

            <p className="mt-2 break-words text-sm font-semibold text-gray-700 dark:text-gray-300">
              {formatCurrency(batch.purchasePrice)}
            </p>
          </div>
        </div>

        {/* INVENTORY VALUE */}

        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-gray-100 px-3 py-3 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                isExpired
                  ? "bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                  : "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
              }`}
            >
              <TrendingDown size={16} />
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Inventory value
              </p>

              <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                {formatCurrency(batch.inventoryValue)}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
              isExpired
                ? "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                : "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
            }`}
          >
            {isExpired ? "Expired stock" : "At risk"}
          </span>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// EXPIRY TABLE
// ==================================================

function ExpiryTable({ batches }) {
  if (!batches.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center dark:border-gray-700 dark:bg-gray-800">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-50 dark:bg-green-500/10">
          <CheckCircle2
            size={34}
            className="text-green-600 dark:text-green-400"
          />
        </div>

        <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
          No expiry records found
        </h3>

        <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
          No batches match the selected filter and search.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* DESKTOP TABLE */}

      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 lg:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900/60 dark:text-gray-400">
              <tr>
                <th className="px-5 py-4 font-semibold">Product</th>
                <th className="px-5 py-4 font-semibold">Batch number</th>
                <th className="px-5 py-4 font-semibold">Expiry date</th>
                <th className="px-5 py-4 font-semibold">Remaining</th>
                <th className="px-5 py-4 font-semibold">Purchase price</th>
                <th className="px-5 py-4 font-semibold">Inventory value</th>
                <th className="px-5 py-4 font-semibold">Expiry status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {batches.map((batch) => (
                <tr
                  key={batch.batchId}
                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30"
                >
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {batch.productName}
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {batch.sku}
                    </p>
                  </td>

                  <td className="px-5 py-4 font-medium text-gray-700 dark:text-gray-300">
                    {batch.batchNumber || "—"}
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {formatInventoryDate(batch.expiryDate)}
                    </p>

                    <p
                      className={`mt-1 text-xs font-medium ${
                        batch.expiryStatus === "EXPIRED"
                          ? "text-red-600 dark:text-red-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {getDaysLabel(Number(batch.daysUntilExpiry))}
                    </p>
                  </td>

                  <td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">
                    {formatQuantity(batch.remainingQuantity)}
                  </td>

                  <td className="px-5 py-4 text-gray-700 dark:text-gray-300">
                    {formatCurrency(batch.purchasePrice)}
                  </td>

                  <td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(batch.inventoryValue)}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${getExpiryStatusStyles(
                        batch.expiryStatus,
                      )}`}
                    >
                      {getExpiryStatusLabel(batch.expiryStatus)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 bg-gray-50/70 px-5 py-3 dark:border-gray-700 dark:bg-gray-900/30">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Showing {batches.length} batch{batches.length === 1 ? "" : "es"} on
            this page
          </p>
        </div>
      </div>

      {/* MOBILE AND TABLET CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
        {batches.map((batch) => (
          <ExpiryMobileCard key={batch.batchId} batch={batch} />
        ))}
      </div>

      <div className="mt-3 lg:hidden">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Showing {batches.length} batch{batches.length === 1 ? "" : "es"} on
          this page
        </p>
      </div>
    </>
  );
}

// ==================================================
// PAGINATION
// ==================================================

function ExpiryPagination({ pagination, onPageChange, isFetching }) {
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
        {" batches"}
      </p>

      <div className="flex items-center gap-2">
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
// MAIN COMPONENT
// ==================================================

export default function ExpiryManagement() {
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  // Debounce search.
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [search]);

  // Reset page when expiry filter changes.
  useEffect(() => {
    setPage(1);
  }, [activeFilter]);

  // Backend query parameters.
  const queryParams = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      status: activeFilter,
      search: debouncedSearch,
    }),
    [page, activeFilter, debouncedSearch],
  );

  const {
    data,
    isPending,
    isFetching,
    isError,
    error,
  } = useExpiryReport(queryParams);

  const batches = useMemo(
    () => getBatches(data),
    [data],
  );

  const pagination = useMemo(
    () => getPagination(data),
    [data],
  );

  const summary = useMemo(
    () => getSummary(data),
    [data],
  );

  // Fallback values. The backend summary is preferred
  // because it represents all filtered records.
  const expiredCount =
    summary?.expiredCount ??
    batches.filter((batch) => batch.expiryStatus === "EXPIRED").length;

  const expiringSoonCount =
    summary?.expiringSoonCount ??
    batches.filter((batch) => batch.expiryStatus === "EXPIRING_SOON").length;

  const totalAtRiskValue =
    summary?.totalAtRiskValue ??
    batches.reduce(
      (total, batch) => total + Number(batch.inventoryValue || 0),
      0,
    );

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div>
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400">
            <CalendarClock size={21} />
          </div>

          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Expiry Management
          </h2>
        </div>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Monitor expired and soon-to-expire inventory batches.
        </p>
      </div>

      {/* INITIAL LOADING */}

      {isPending ? (
        <ExpiryManagementSkeleton />
      ) : isError && !data ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={20}
              className="mt-0.5 text-red-600 dark:text-red-400"
            />

            <div>
              <h3 className="font-semibold text-red-700 dark:text-red-400">
                Failed to load expiry records
              </h3>

              <p className="mt-1 text-sm text-red-600 dark:text-red-300">
                {getInventoryErrorMessage(error)}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* STATISTICS */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <ExpiryStatCard
              title="Expired batches"
              value={expiredCount}
              description="Batches past their expiry date"
              icon={AlertTriangle}
              color="red"
            />

            <ExpiryStatCard
              title="Expiring soon"
              value={expiringSoonCount}
              description="Batches within the next 3 months"
              icon={CalendarDays}
              color="amber"
            />

            <ExpiryStatCard
              title="Inventory value at risk"
              value={formatCurrency(totalAtRiskValue)}
              description="Value of batches in this report"
              icon={Package}
              color="blue"
            />
          </div>

          {/* FILTERS */}

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* FILTER BUTTONS */}

              <div className="flex flex-wrap items-center gap-2">
                {EXPIRY_FILTERS.map((filter) => {
                  const isActive = activeFilter === filter.value;
                  const Icon = filter.icon;

                  return (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => setActiveFilter(filter.value)}
                      aria-pressed={isActive}
                      className={`
                        inline-flex min-h-10 items-center justify-center gap-2
                        rounded-lg border px-4 py-2 text-sm font-semibold
                        transition-all duration-200
                        focus:outline-none focus-visible:ring-2
                        focus-visible:ring-green-500 focus-visible:ring-offset-2
                        dark:focus-visible:ring-offset-gray-800
                        ${
                          isActive
                            ? "border-green-700 bg-green-600 !text-white shadow-md shadow-green-600/20 hover:border-green-800 hover:bg-green-700 dark:border-green-500 dark:bg-green-600 dark:!text-white dark:hover:bg-green-500"
                            : "border-gray-300 bg-white !text-gray-700 hover:border-green-500 hover:bg-green-50 hover:!text-green-800 dark:border-gray-600 dark:bg-gray-900 dark:!text-gray-300 dark:hover:border-green-500 dark:hover:bg-green-500/10 dark:hover:!text-green-400"
                        }
                      `}
                    >
                      <Icon size={15} strokeWidth={2.2} />
                      {filter.label}
                    </button>
                  );
                })}
              </div>

              {/* SEARCH */}

              <div className="relative w-full lg:max-w-sm">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search product, SKU or batch..."
                  className="
                    w-full rounded-lg border border-gray-300
                    bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900
                    outline-none transition
                    placeholder:text-gray-400
                    hover:border-gray-400
                    focus:border-green-600 focus:ring-2 focus:ring-green-500/20
                    dark:border-gray-600 dark:bg-gray-900 dark:text-white
                    dark:hover:border-gray-500
                    dark:focus:border-green-500
                  "
                />
              </div>
            </div>
          </div>

          {/* RESULTS HEADER */}

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Expiry Records
              </h3>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {pagination.total ?? batches.length} matching batches
              </p>
            </div>

            {isFetching && (
              <span className="inline-flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <RefreshCw size={13} className="animate-spin" />
                Updating...
              </span>
            )}
          </div>

          {/* TABLE / RESPONSIVE CARDS */}

          <ExpiryTable batches={batches} />

          {/* PAGINATION */}

          <ExpiryPagination
            pagination={pagination}
            onPageChange={setPage}
            isFetching={isFetching}
          />
        </>
      )}
    </div>
  );
}


"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Package,
  Search,
  TrendingDown,
  Boxes,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useLowStockReport } from "../../hooks/useInventory";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";
import Select from "@/components/ui/Select";

import {
  formatQuantity,
  getInventoryErrorMessage,
} from "../../utils/inventory.utils";

// ==================================================
// CONFIGURATION
// ==================================================

const PAGE_SIZE = 10;

// ==================================================
// RESPONSE HELPERS
// ==================================================

const getProducts = (response) => {
  return (
    response?.data?.products ??
    response?.products ??
    response?.results ??
    []
  );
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
    {
      totalProducts: 0,
      zeroStockCount: 0,
      totalShortage: "0",
    }
  );
};

const getCategories = (response) => {
  return (
    response?.data?.categories ??
    response?.categories ??
    []
  );
};

// ==================================================
// STAT CARD
// ==================================================

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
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

        <div className="shrink-0 rounded-lg bg-gray-100 p-3 dark:bg-gray-800">
          <Icon className="h-6 w-6 text-gray-600 dark:text-gray-400" />
        </div>
      </div>
    </div>
  );
}

// ==================================================
// LOADING SKELETON
// ==================================================

function LowStockSkeleton() {
  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="space-y-2">
        <div className="h-6 w-52 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />

        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900"
          >
            <div className="flex justify-between gap-3">
              <div className="flex-1 space-y-3">
                <div className="h-4 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                <div className="h-8 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                <div className="h-3 w-40 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
              </div>

              <div className="h-12 w-12 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
            </div>
          </div>
        ))}
      </div>

      {/* FILTERS */}

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 sm:flex-row">
        <div className="h-10 flex-1 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />

        <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800 sm:w-48" />
      </div>

      {/* TABLE */}

      <div className="space-y-3">
        <div className="h-5 w-64 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

        <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 lg:block">
          <div className="mb-4 h-10 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />

          <LoadingSkeleton rows={6} />
        </div>

        {/* MOBILE CARD SKELETON */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />

                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

                  <div className="h-3 w-1/2 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                </div>
              </div>

              <div className="h-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />

              <div className="grid grid-cols-2 gap-3">
                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />

                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />

                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />

                <div className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PAGINATION SKELETON */}

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-4 w-48 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />

        <div className="h-9 w-64 max-w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
      </div>
    </div>
  );
}

// ==================================================
// LOW STOCK MOBILE CARD
// ==================================================

function LowStockMobileCard({ product }) {
  const sellableStock = Number(product.sellableStock ?? 0);
  const shortage = Number(product.shortage ?? 0);

  const isOutOfStock = sellableStock <= 0;

  return (
    <div
      className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900 ${
        isOutOfStock
          ? "border-l-4 border-l-red-600"
          : "border-l-4 border-l-amber-500"
      }`}
    >
      <div className="p-4">
        {/* PRODUCT */}

        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isOutOfStock
                  ? "bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                  : "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
              }`}
            >
              <Package size={21} />
            </div>

            <div className="min-w-0">
              <h3 className="break-words text-sm font-bold text-gray-900 dark:text-white">
                {product.name}
              </h3>

              <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                SKU: {product.sku || "—"}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
              isOutOfStock
                ? "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                : "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
            }`}
          >
            <AlertTriangle size={12} />

            {isOutOfStock ? "Out of stock" : "Low stock"}
          </span>
        </div>

        {/* CATEGORY */}

        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2.5 dark:bg-gray-800/60">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Category
          </span>

          <span className="max-w-[65%] truncate rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            {product.category?.name ?? "Uncategorized"}
          </span>
        </div>

        {/* STOCK DETAILS */}

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-700">
            <div className="flex items-center gap-1.5 text-gray-400">
              <Boxes size={13} />

              <p className="text-[10px] font-medium uppercase tracking-wide">
                Sellable stock
              </p>
            </div>

            <p
              className={`mt-2 text-lg font-bold ${
                isOutOfStock
                  ? "text-red-600 dark:text-red-400"
                  : "text-gray-900 dark:text-white"
              }`}
            >
              {formatQuantity(product.sellableStock)}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-700">
            <div className="flex items-center gap-1.5 text-gray-400">
              <TrendingDown size={13} />

              <p className="text-[10px] font-medium uppercase tracking-wide">
                Reorder level
              </p>
            </div>

            <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
              {formatQuantity(product.reorderLevel)}
            </p>
          </div>
        </div>

        {/* SHORTAGE */}

        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50/70 px-3 py-3 dark:border-red-900/40 dark:bg-red-950/20">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <TrendingDown size={16} />
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Stock shortage
              </p>

              <p className="mt-1 text-sm font-bold text-red-700 dark:text-red-400">
                {formatQuantity(product.shortage)}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700 dark:bg-red-500/10 dark:text-red-400">
            {shortage > 0 ? "Needs restock" : "In stock"}
          </span>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// LOW STOCK TABLE + MOBILE CARDS
// ==================================================

function LowStockTable({ products }) {
  if (!products.length) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 px-6 py-12 text-center dark:border-gray-700">
        <Package className="mx-auto h-10 w-10 text-gray-400" />

        <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">
          No low-stock products found
        </h3>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Try changing your search or category filter.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* DESKTOP TABLE */}

      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900 lg:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                {[
                  "Product",
                  "SKU",
                  "Category",
                  "Sellable Stock",
                  "Reorder Level",
                  "Shortage",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {products.map((product) => {
                const isOutOfStock =
                  Number(product.sellableStock ?? 0) <= 0;

                return (
                  <tr
                    key={product.productId}
                    className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {product.name}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                      {product.sku || "—"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                        {product.category?.name ?? "Uncategorized"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-red-600 dark:text-red-400">
                      {formatQuantity(product.sellableStock)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {formatQuantity(product.reorderLevel)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        {formatQuantity(product.shortage)}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          isOutOfStock
                            ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />

                        {isOutOfStock ? "Out of stock" : "Low stock"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 px-5 py-3 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Showing {products.length} products on this page
          </p>
        </div>
      </div>

      {/* MOBILE / TABLET CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
        {products.map((product) => (
          <LowStockMobileCard
            key={product.productId}
            product={product}
          />
        ))}
      </div>

      <div className="mt-3 lg:hidden">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Showing {products.length} products on this page
        </p>
      </div>
    </>
  );
}

// ==================================================
// PAGINATION
// ==================================================

function Pagination({
  pagination,
  currentPage,
  onPageChange,
  isFetching,
}) {
  const limit = Number(pagination.limit ?? PAGE_SIZE);
  const total = Number(pagination.total ?? 0);

  const totalPages = Math.max(
    1,
    Number(
      pagination.totalPages ??
        Math.ceil(total / limit),
    ),
  );

  const page = Math.min(
    Math.max(1, Number(currentPage ?? pagination.page ?? 1)),
    totalPages,
  );

  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  const buttonClass =
    "inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800";

  // Show a maximum of five page numbers.
  const getPageNumbers = () => {
    const pages = [];

    let startPage = Math.max(1, page - 2);
    let endPage = Math.min(totalPages, page + 2);

    if (page <= 3) {
      endPage = Math.min(totalPages, 5);
    }

    if (page >= totalPages - 2) {
      startPage = Math.max(1, totalPages - 4);
    }

    for (let number = startPage; number <= endPage; number++) {
      pages.push(number);
    }

    return pages;
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-4 dark:border-gray-700 dark:bg-gray-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* RESULTS COUNT */}

        <p className="text-sm text-gray-500 dark:text-gray-400">
          Showing{" "}
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {start}–{end}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {total}
          </span>{" "}
          products
        </p>

        {/* GENERIC PAGINATION BUTTONS */}

        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || isFetching}
            className={buttonClass}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          {getPageNumbers().map((number) => (
            <button
              key={number}
              type="button"
              onClick={() => onPageChange(number)}
              disabled={isFetching}
              aria-current={page === number ? "page" : undefined}
              className={buttonClass}
            >
              {number}
            </button>
          ))}

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages || isFetching}
            className={buttonClass}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function LowStockManagement() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  // Debounce search.

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [search]);

  // Reset page when category changes.

  useEffect(() => {
    setPage(1);
  }, [categoryFilter]);

  // Server-side pagination query.

  const queryParams = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: debouncedSearch,
      category: categoryFilter,
    }),
    [page, debouncedSearch, categoryFilter],
  );

  const {
    data,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useLowStockReport(queryParams);

  const products = useMemo(
    () => getProducts(data),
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

  const categories = useMemo(
    () => getCategories(data),
    [data],
  );

  const categoryOptions = useMemo(
    () => [
      {
        value: "ALL",
        label: "All categories",
      },
      ...categories.map((category) => ({
        value: category,
        label: category,
      })),
    ],
    [categories],
  );

  if (isPending) {
    return <LowStockSkeleton />;
  }

  if (isError && !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />

          <div>
            <h3 className="font-semibold text-red-800 dark:text-red-300">
              Unable to load low-stock report
            </h3>

            <p className="mt-1 text-sm text-red-700 dark:text-red-400">
              {getInventoryErrorMessage(error)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 rounded-lg bg-gray-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 dark:bg-gray-600 dark:hover:bg-gray-500"
        >
          Try again
        </button>
      </div>
    );
  }

  const zeroStockCount = summary.zeroStockCount ?? 0;
  const totalShortage = summary.totalShortage ?? "0";

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Low Stock Management
        </h2>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Monitor products that have fallen below their reorder levels.
        </p>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Low Stock Products"
          value={summary.totalProducts ?? 0}
          description="Products below reorder level"
          icon={AlertTriangle}
        />

        <StatCard
          title="Out of Stock"
          value={zeroStockCount}
          description="Products with no sellable stock"
          icon={Package}
        />

        <StatCard
          title="Total Shortage"
          value={formatQuantity(totalShortage)}
          description="Combined quantity needed to reach reorder levels"
          icon={TrendingDown}
        />
      </div>

      {/* FILTERS */}

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 sm:flex-row">
        {/* SEARCH */}

        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by product name or SKU..."
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:ring-blue-950"
          />
        </div>

        {/* CATEGORY SELECT */}

        <Select
          className="w-full sm:w-56"
          options={categoryOptions}
          value={
            categoryOptions.find(
              (option) => option.value === categoryFilter,
            ) ?? categoryOptions[0]
          }
          onChange={(option) =>
            setCategoryFilter(option?.value ?? "ALL")
          }
          placeholder="Select category"
          isSearchable
          isClearable={false}
        />
      </div>

      {/* RESULTS */}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Products Requiring Replenishment
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {pagination.total ?? 0} matching products
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isFetching && (
              <span className="text-xs text-gray-400">
                Updating...
              </span>
            )}

            <Boxes className="h-5 w-5 text-gray-400" />
          </div>
        </div>

        <LowStockTable products={products} />

        {/* PAGINATION */}

        <Pagination
          pagination={pagination}
          currentPage={page}
          onPageChange={setPage}
          isFetching={isFetching}
        />
      </div>
    </div>
  );
}

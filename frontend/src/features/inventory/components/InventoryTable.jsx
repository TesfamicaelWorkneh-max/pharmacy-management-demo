
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  Package,
  RefreshCw,
  AlertCircle,
  Boxes,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  formatQuantity,
  getPhysicalStock,
  getSellableStock,
  getUnavailableStock,
  getInventoryProductName,
  getInventorySku,
  getInventoryBatchCount,
  isInventoryLowStock,
} from "../utils/inventory.utils";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const PAGE_SIZE = 10;

// --------------------------------------------------
// STOCK STATUS BADGE
// --------------------------------------------------

function StockStatusBadge({ product }) {
  const sellableStock = getSellableStock(product);

  let label = "In stock";
  let styles =
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";

  if (!product.isActive) {
    label = "Inactive";
    styles =
      "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300";
  } else if (sellableStock <= 0) {
    label = "Out of stock";
    styles =
      "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400";
  } else if (isInventoryLowStock(product)) {
    label = "Low stock";
    styles =
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400";
  }

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${styles}`}
    >
      {label}
    </span>
  );
}

// --------------------------------------------------
// LOADING SKELETON
// --------------------------------------------------

function InventoryTableSkeleton() {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-4"
        >
          <div className="h-10 w-10 rounded-lg bg-gray-200 dark:bg-gray-700" />

          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-700" />
          </div>

          <div className="hidden h-5 w-16 rounded bg-gray-200 dark:bg-gray-700 sm:block" />
          <div className="hidden h-5 w-16 rounded bg-gray-200 dark:bg-gray-700 md:block" />
          <div className="h-6 w-20 rounded-full bg-gray-200 dark:bg-gray-700" />
        </div>
      ))}
    </div>
  );
}

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

function EmptyInventory({ hasFilters }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
        <Package size={27} />
      </div>

      <h3 className="font-semibold text-gray-900 dark:text-gray-100">
        {hasFilters
          ? "No matching inventory found"
          : "No inventory available"}
      </h3>

      <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
        {hasFilters
          ? "Try changing your search or filters to find inventory."
          : "Inventory records will appear here when products and stock batches are available."}
      </p>
    </div>
  );
}

// --------------------------------------------------
// PAGINATION
// --------------------------------------------------

function InventoryPagination({
  currentPage,
  totalPages,
  onPageChange,
  startItem,
  endItem,
  totalItems,
}) {
  const getPageNumbers = () => {
    const pages = [];

    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);

    if (currentPage <= 3) {
      endPage = Math.min(totalPages, 5);
    }

    if (currentPage >= totalPages - 2) {
      startPage = Math.max(1, totalPages - 4);
    }

    for (let page = startPage; page <= endPage; page++) {
      pages.push(page);
    }

    return pages;
  };

  const buttonStyles =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800";

  return (
    <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Showing{" "}
        <span className="font-medium text-gray-800 dark:text-gray-200">
          {formatQuantity(startItem)}–{formatQuantity(endItem)}
        </span>{" "}
        of{" "}
        <span className="font-medium text-gray-800 dark:text-gray-200">
          {formatQuantity(totalItems)}
        </span>{" "}
        products
      </p>

      <div className="flex items-center justify-between gap-1 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`${buttonStyles} gap-1`}
        >
          <ChevronLeft size={15} />
          <span className="hidden sm:inline">Previous</span>
        </button>

        <div className="flex items-center gap-1">
          {getPageNumbers().map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={currentPage === page ? "page" : undefined}
              className={buttonStyles}
            >
              {page}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`${buttonStyles} gap-1`}
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MOBILE INVENTORY CARD
// --------------------------------------------------

function InventoryProductCard({ product, onViewProduct }) {
  const physicalStock = getPhysicalStock(product);
  const sellableStock = getSellableStock(product);
  const unavailableStock = getUnavailableStock(product);
  const batchCount = getInventoryBatchCount(product);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* PRODUCT HEADER */}
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Package size={20} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
            {getInventoryProductName(product)}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            SKU: {getInventorySku(product)}
          </p>

          {product.medicineDetails?.genericName && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {product.medicineDetails.genericName}
            </p>
          )}
        </div>

        <StockStatusBadge product={product} />
      </div>

      {/* CATEGORY */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          Category
        </span>

        <div className="text-right">
          <p className="text-xs font-medium text-gray-800 dark:text-gray-200">
            {product.category?.name || "—"}
          </p>

          {product.subcategory?.name && (
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              {product.subcategory.name}
            </p>
          )}
        </div>
      </div>

      {/* STOCK DETAILS */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Physical stock
          </p>

          <p className="mt-1 text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-100">
            {formatQuantity(physicalStock)}
          </p>
        </div>

        <div className="rounded-lg bg-emerald-50/70 p-3 dark:bg-emerald-500/5">
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Sellable stock
          </p>

          <p className="mt-1 text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatQuantity(sellableStock)}
          </p>
        </div>

        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Unavailable
          </p>

          <p className="mt-1 text-sm font-semibold tabular-nums text-gray-700 dark:text-gray-300">
            {formatQuantity(unavailableStock)}
          </p>
        </div>

        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Reorder level
          </p>

          <p className="mt-1 text-sm font-semibold tabular-nums text-gray-700 dark:text-gray-300">
            {formatQuantity(product.reorderLevel ?? 0)}
          </p>
        </div>
      </div>

      {/* BATCHES AND ACTION */}
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
        <div className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
          <Boxes size={15} />
          <span>{formatQuantity(batchCount)} batches</span>
        </div>

        {onViewProduct && (
          <button
            type="button"
            onClick={() => onViewProduct(product)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <Eye size={14} />
            View details
          </button>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN TABLE
// --------------------------------------------------

export default function InventoryTable({
  inventory = [],
  isPending,
  isFetching,
  isError,
  error,
  onViewProduct,
  hasActiveFilters = false,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [inventory]);

  const totalItems = inventory.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  const safePage = Math.min(currentPage, totalPages);

  const paginatedInventory = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;

    return inventory.slice(startIndex, startIndex + PAGE_SIZE);
  }, [inventory, safePage]);

  const startItem =
    totalItems === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;

  const endItem = Math.min(safePage * PAGE_SIZE, totalItems);

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* HEADER */}
      <div className="flex flex-col gap-2 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Inventory Products
          </h2>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Current stock quantities and product availability.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isFetching && !isPending && (
            <span className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
              <RefreshCw size={13} className="animate-spin" />
              Updating...
            </span>
          )}

          <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            {formatQuantity(totalItems)} products
          </span>
        </div>
      </div>

      {/* ERROR */}
      {isError && (
        <div className="flex items-start gap-3 p-6">
          <AlertCircle
            size={20}
            className="mt-0.5 shrink-0 text-red-500"
          />

          <div>
            <p className="text-sm font-medium text-red-700 dark:text-red-400">
              Could not load inventory.
            </p>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {error?.message || "Please try again later."}
            </p>
          </div>
        </div>
      )}

      {/* LOADING */}
      {!isError && isPending && <InventoryTableSkeleton />}

      {/* EMPTY */}
      {!isError && !isPending && totalItems === 0 && (
        <EmptyInventory hasFilters={hasActiveFilters} />
      )}

      {/* INVENTORY CONTENT */}
      {!isError && !isPending && totalItems > 0 && (
        <>
          {/* MOBILE CARDS */}
          <div className="space-y-3 p-3 md:hidden">
            {paginatedInventory.map((product) => (
              <InventoryProductCard
                key={product.id}
                product={product}
                onViewProduct={onViewProduct}
              />
            ))}
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4 text-right">
                    Physical stock
                  </th>
                  <th className="px-4 py-4 text-right">
                    Sellable stock
                  </th>
                  <th className="px-4 py-4 text-right">
                    Unavailable
                  </th>
                  <th className="px-4 py-4 text-right">
                    Reorder level
                  </th>
                  <th className="px-4 py-4 text-center">
                    Batches
                  </th>
                  <th className="px-4 py-4">Status</th>

                  {onViewProduct && (
                    <th className="px-5 py-4 text-right">
                      Action
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {paginatedInventory.map((product) => {
                  const physicalStock = getPhysicalStock(product);
                  const sellableStock = getSellableStock(product);
                  const unavailableStock = getUnavailableStock(product);
                  const batchCount = getInventoryBatchCount(product);

                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                            <Package size={19} />
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-[230px] truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                              {getInventoryProductName(product)}
                            </p>

                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                              SKU: {getInventorySku(product)}
                            </p>

                            {product.medicineDetails?.genericName && (
                              <p className="mt-0.5 max-w-[230px] truncate text-xs text-gray-500 dark:text-gray-400">
                                {product.medicineDetails.genericName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div>
                          <p className="text-sm text-gray-800 dark:text-gray-200">
                            {product.category?.name || "—"}
                          </p>

                          {product.subcategory?.name && (
                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                              {product.subcategory.name}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right">
                        <span className="text-sm font-medium tabular-nums text-gray-900 dark:text-gray-100">
                          {formatQuantity(physicalStock)}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right">
                        <span className="text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatQuantity(sellableStock)}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right">
                        <span className="text-sm tabular-nums text-gray-600 dark:text-gray-300">
                          {formatQuantity(unavailableStock)}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right">
                        <span className="text-sm tabular-nums text-gray-700 dark:text-gray-300">
                          {formatQuantity(product.reorderLevel ?? 0)}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                          <Boxes size={15} className="text-gray-400" />
                          {formatQuantity(batchCount)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <StockStatusBadge product={product} />
                      </td>

                      {onViewProduct && (
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => onViewProduct(product)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                          >
                            <Eye size={14} />
                            View
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <InventoryPagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            startItem={startItem}
            endItem={endItem}
            totalItems={totalItems}
          />

          {/* FOOTER NOTE */}
          <div className="border-t border-gray-100 px-5 py-3 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Stock quantities are displayed in base units.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

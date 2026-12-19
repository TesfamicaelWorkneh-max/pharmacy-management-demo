
"use client";

import { useState } from "react";
import {
  Package,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

import { useProductProfitability } from "../hooks/useReports";
import {
  formatCurrency,
  formatNumber,
} from "../utils/reports.utils";

const PAGE_SIZE = 10;

function Pagination({ page, totalPages, onChange }) {
  const safeTotalPages = Math.max(1, totalPages || 1);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
      >
        <ChevronLeft size={15} />
        Previous
      </button>

      <span className="whitespace-nowrap text-xs font-medium tabular-nums text-gray-500 dark:text-gray-400">
        Page {page} of {safeTotalPages}
      </span>

      <button
        type="button"
        disabled={page >= safeTotalPages}
        onClick={() => onChange(Math.min(safeTotalPages, page + 1))}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
      >
        Next
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

function ProfitValue({ value }) {
  const amount = Number(value ?? 0);
  const positive = amount >= 0;

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold ${
        positive
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-rose-600 dark:text-rose-400"
      }`}
    >
      {positive ? (
        <TrendingUp size={14} />
      ) : (
        <TrendingDown size={14} />
      )}
      {formatCurrency(value)}
    </span>
  );
}

function Metric({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium tabular-nums text-gray-700 dark:text-gray-300">
        {value}
      </p>
    </div>
  );
}

export default function ProductProfitability({ params, token }) {
  const [page, setPage] = useState(1);

  const queryParams = {
    ...params,
    page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isFetching, isError } =
    useProductProfitability({
      params: queryParams,
      token,
    });

  const products = data?.results ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <Package size={19} />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Product profitability
            </h3>

            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Profit performance by individual product
            </p>
          </div>
        </div>

        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {pagination?.total ?? 0} products
        </span>
      </div>

      {/* Content */}
      {isError ? (
        <div className="px-5 py-12 text-center text-sm text-rose-600 dark:text-rose-400">
          Unable to load product profitability.
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 px-5 py-14 text-sm text-gray-500 dark:text-gray-400">
          <Loader2 className="animate-spin" size={18} />
          Loading product performance...
        </div>
      ) : products.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <Package
            className="mx-auto mb-3 text-gray-400"
            size={30}
          />

          <p className="font-medium text-gray-800 dark:text-gray-200">
            No product data found
          </p>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Product performance will appear here when sales are recorded.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">
                    Product
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Category
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Items sold
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Gross sales
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Net revenue
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Adjusted cost
                  </th>

                  <th className="px-5 py-3 text-right font-semibold">
                    Profit
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {products.map((product) => (
                  <tr
                    key={product.productId}
                    className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {product.productName}
                      </p>

                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {product.sku}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-gray-600 dark:text-gray-300">
                      {product.categoryName || "Uncategorized"}
                    </td>

                    <td className="px-4 py-4 text-right font-medium tabular-nums text-gray-800 dark:text-gray-200">
                      {formatNumber(product.saleItemCount)}
                    </td>

                    <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatCurrency(product.grossSales)}
                    </td>

                    <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatCurrency(product.netRevenue)}
                    </td>

                    <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatCurrency(product.adjustedCost)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <ProfitValue
                        value={product.adjustedGrossProfit}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-gray-100 md:hidden dark:divide-gray-800">
            {products.map((product) => (
              <article
                key={product.productId}
                className="space-y-4 p-4 transition hover:bg-gray-50/70 dark:hover:bg-gray-800/30"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    <Package size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="break-words text-sm font-semibold text-gray-900 dark:text-white">
                      {product.productName}
                    </h4>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <span>{product.sku}</span>
                      <span>·</span>
                      <span>
                        {product.categoryName || "Uncategorized"}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      Items sold
                    </p>

                    <p className="mt-1 text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                      {formatNumber(product.saleItemCount)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/50">
                  <Metric
                    label="Gross sales"
                    value={formatCurrency(product.grossSales)}
                  />

                  <Metric
                    label="Net revenue"
                    value={formatCurrency(product.netRevenue)}
                  />

                  <Metric
                    label="Adjusted cost"
                    value={formatCurrency(product.adjustedCost)}
                  />

                  <div>
                    <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      Adjusted profit
                    </p>

                    <div className="mt-1 text-sm">
                      <ProfitValue
                        value={product.adjustedGrossProfit}
                      />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Footer */}
          <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Showing {products.length} of{" "}
              {pagination?.total ?? products.length} products

              {isFetching && (
                <span className="ml-2 inline-flex items-center gap-1">
                  <Loader2
                    size={12}
                    className="animate-spin"
                  />
                  Updating...
                </span>
              )}
            </p>

            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={setPage}
            />
          </div>
        </>
      )}
    </section>
  );
}

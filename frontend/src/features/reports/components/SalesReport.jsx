
"use client";

import { useState } from "react";
import {
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  Loader2,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

import { useSalesReport } from "../hooks/useReports";
import {
  formatCurrency,
  formatNumber,
  formatReportDateTime,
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
        onClick={() =>
          onChange(Math.min(safeTotalPages, page + 1))
        }
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
      >
        Next
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

function ProfitValue({ value }) {
  const profit = Number(value ?? 0);
  const isPositive = profit >= 0;

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold ${
        isPositive
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-rose-600 dark:text-rose-400"
      }`}
    >
      {isPositive ? (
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

export default function SalesReport({ params, token }) {
  const [page, setPage] = useState(1);

  const queryParams = {
    ...params,
    page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isFetching, isError } =
    useSalesReport({
      params: queryParams,
      token,
    });

  const sales = data?.results ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ShoppingCart size={19} />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Sales report
            </h3>

            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Recorded sales and their adjusted profitability
            </p>
          </div>
        </div>

        <span className="text-xs text-gray-500 dark:text-gray-400">
          {pagination?.total ?? 0} sales
        </span>
      </div>

      {/* Content */}
      {isError ? (
        <div className="px-5 py-12 text-center text-sm text-rose-600 dark:text-rose-400">
          Unable to load sales report.
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 px-5 py-14 text-sm text-gray-500 dark:text-gray-400">
          <Loader2 className="animate-spin" size={18} />
          Loading sales...
        </div>
      ) : sales.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <ShoppingCart
            className="mx-auto mb-3 text-gray-400"
            size={30}
          />

          <p className="font-medium text-gray-800 dark:text-gray-200">
            No sales found
          </p>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Sales recorded during this date range will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">
                    Sale
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Date
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Items
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Total amount
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Net revenue
                  </th>

                  <th className="px-4 py-3 text-right font-semibold">
                    Adjusted cost
                  </th>

                  <th className="px-5 py-3 text-right font-semibold">
                    Adjusted profit
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {sale.saleNumber}
                      </p>

                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {sale.id?.slice(0, 8)}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-gray-600 dark:text-gray-300">
                      {formatReportDateTime(sale.soldAt)}
                    </td>

                    <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatNumber(sale.itemCount)}
                    </td>

                    <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatCurrency(sale.totalAmount)}
                    </td>

                    <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatCurrency(sale.netRevenue)}
                    </td>

                    <td className="px-4 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatCurrency(sale.adjustedCost)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <ProfitValue
                        value={sale.adjustedGrossProfit}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-gray-100 md:hidden dark:divide-gray-800">
            {sales.map((sale) => (
              <article
                key={sale.id}
                className="space-y-4 p-4 transition hover:bg-gray-50/70 dark:hover:bg-gray-800/30"
              >
                {/* Sale information */}
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <ShoppingCart size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="break-words text-sm font-semibold text-gray-900 dark:text-white">
                      {sale.saleNumber}
                    </h4>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      ID: {sale.id?.slice(0, 8)}
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {formatReportDateTime(sale.soldAt)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      Items
                    </p>

                    <p className="mt-1 text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                      {formatNumber(sale.itemCount)}
                    </p>
                  </div>
                </div>

                {/* Financial metrics */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/50">
                  <Metric
                    label="Total amount"
                    value={formatCurrency(sale.totalAmount)}
                  />

                  <Metric
                    label="Net revenue"
                    value={formatCurrency(sale.netRevenue)}
                  />

                  <Metric
                    label="Adjusted cost"
                    value={formatCurrency(sale.adjustedCost)}
                  />

                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      Adjusted profit
                    </p>

                    <div className="mt-1 text-sm">
                      <ProfitValue
                        value={sale.adjustedGrossProfit}
                      />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Footer and pagination */}
          <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Showing {sales.length} of{" "}
              {pagination?.total ?? sales.length} sales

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

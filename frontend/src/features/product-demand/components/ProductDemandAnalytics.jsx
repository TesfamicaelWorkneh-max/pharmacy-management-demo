
"use client";

import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  TrendingUp,
} from "lucide-react";

const formatDate = (value) => {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeZone: "Africa/Addis_Ababa",
  }).format(new Date(value));
};

function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 dark:border-gray-800">
      <p className="text-xs text-gray-500">
        Page {page} of {totalPages}
      </p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange((previous) => Math.max(1, previous - 1))}
          disabled={page <= 1}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          aria-label="Previous page"
        >
          <ChevronLeft size={17} />
        </button>

        <button
          type="button"
          onClick={() =>
            onPageChange((previous) => Math.min(totalPages, previous + 1))
          }
          disabled={page >= totalPages}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          aria-label="Next page"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default function ProductDemandAnalytics({
  products = [],
  pagination = {},
  page,
  onPageChange,
  isLoading,
  isFetching,
  error,
}) {
  const maxRequests = Math.max(
    1,
    ...products.map((product) => Number(product.requestCount || 0)),
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-col gap-3 border-b border-gray-100 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
            <BarChart3 size={20} />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Most requested products
            </h3>
            <p className="mt-0.5 text-xs text-gray-500">
              Ranked by customer request frequency
            </p>
          </div>
        </div>

        {isFetching && !isLoading && (
          <span className="text-xs text-emerald-600">Updating...</span>
        )}
      </div>

      {error ? (
        <div className="p-8 text-center">
          <p className="text-sm text-red-500">
            Unable to load demand analytics.
          </p>
        </div>
      ) : isLoading ? (
        <div className="space-y-5 p-5">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="animate-pulse space-y-2">
              <div className="h-4 w-1/3 rounded bg-gray-100 dark:bg-gray-800" />
              <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center px-5 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-gray-800">
            <PackageSearch size={23} />
          </div>

          <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
            No product demand yet
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Customer requests will appear here as they are registered.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          <div className="space-y-5 p-5">
            {products.map((product, index) => {
              const count = Number(product.requestCount || 0);
              const percentage = (count / maxRequests) * 100;

              return (
                <div key={`${product.productName}-${index}`}>
                  <div className="mb-2 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                          {index + 1 + (page - 1) * 10}
                        </span>

                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                          {product.productName}
                        </p>
                      </div>

                      <p className="ml-8 mt-1 text-xs text-gray-500">
                        {[product.strength, product.dosageForm, product.brandName]
                          .filter(Boolean)
                          .join(" · ") || "No additional product details"}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                        {count.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {count === 1 ? "request" : "requests"}
                      </p>
                    </div>
                  </div>

                  <div className="ml-8 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="ml-8 mt-1.5 flex items-center gap-1 text-[11px] text-gray-400">
                    <TrendingUp size={12} />
                    Last requested {formatDate(product.lastRequestedAt)}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalPages={pagination.totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </section>
  );
}

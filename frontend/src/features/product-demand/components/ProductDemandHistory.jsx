
"use client";

import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Search,
  ClipboardList,
  UserRound,
} from "lucide-react";

const formatDateTime = (value) => {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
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
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <ChevronLeft size={17} />
        </button>

        <button
          type="button"
          onClick={() =>
            onPageChange((previous) => Math.min(totalPages, previous + 1))
          }
          disabled={page >= totalPages}
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}

function ProductDetails({ request }) {
  const details = [
    request.strength,
    request.dosageForm,
    request.brandName,
  ].filter(Boolean);

  return (
    <div className="min-w-0">
      <p className="font-semibold text-gray-900 dark:text-white">
        {request.productName}
      </p>

      {details.length > 0 && (
        <p className="mt-1 text-xs text-gray-500">
          {details.join(" · ")}
        </p>
      )}
    </div>
  );
}

export default function ProductDemandHistory({
  requests = [],
  pagination = {},
  page,
  onPageChange,
  search,
  onSearchChange,
  isLoading,
  isFetching,
  error,
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-col gap-4 border-b border-gray-100 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400">
            <ClipboardList size={20} />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Customer request history
            </h3>
            <p className="mt-0.5 text-xs text-gray-500">
              Review individual customer product requests
            </p>
          </div>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search this page..."
            className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
          />
        </div>
      </div>

      {isFetching && !isLoading && (
        <div className="border-b border-gray-100 px-5 py-2 text-xs text-emerald-600 dark:border-gray-800">
          Updating request history...
        </div>
      )}

      {error ? (
        <div className="p-8 text-center text-sm text-red-500">
          Unable to load customer request history.
        </div>
      ) : isLoading ? (
        <div className="space-y-4 p-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-12 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center px-5 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-gray-800">
            <ClipboardList size={23} />
          </div>

          <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
            No customer requests found
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Requests registered by your staff will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50/80 dark:bg-gray-950/50">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Requested quantity</th>
                  <th className="px-5 py-3.5">Requested by</th>
                  <th className="px-5 py-3.5">Request date</th>
                  <th className="px-5 py-3.5">Notes</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="transition hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                  >
                    <td className="px-5 py-4">
                      <ProductDetails request={request} />
                    </td>

                    <td className="px-5 py-4">
                      {request.requestedQuantity ? (
                        <span className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          {request.requestedQuantity}
                          {request.quantityUnit
                            ? ` ${request.quantityUnit}`
                            : ""}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">
                          Not specified
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                          <UserRound size={15} />
                        </div>

                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {request.requestedBy?.username || "Unknown"}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Clock3 size={14} />
                        {formatDateTime(request.requestedAt)}
                      </div>
                    </td>

                    <td className="max-w-[220px] px-5 py-4">
                      <p
                        title={request.notes || ""}
                        className="truncate text-xs text-gray-500"
                      >
                        {request.notes || "—"}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {search.trim() && (
            <p className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500 dark:border-gray-800">
              Showing {requests.length} loaded records matching your search.
              Search only applies to the current page.
            </p>
          )}

          <Pagination
            page={page}
            totalPages={pagination.totalPages}
            onPageChange={onPageChange}
          />
        </>
      )}
    </section>
  );
}

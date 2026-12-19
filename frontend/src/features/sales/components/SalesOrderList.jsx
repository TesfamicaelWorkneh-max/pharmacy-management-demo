"use client";

import {
  Eye,
  Loader2,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  Receipt,
  CalendarDays,
} from "lucide-react";

const STATUS_CONFIG = {
  DRAFT: {
    label: "Draft",
    className: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  },
  SUBMITTED: {
    label: "Submitted",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  },
  IN_REVIEW: {
    label: "In review",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  RETURNED_TO_SELLER: {
    label: "Returned",
    className: "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  },
  CONVERTED_TO_SALE: {
    label: "Completed",
    className: "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300",
  },
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Addis_Ababa",
  }).format(new Date(date));
};

const formatCurrency = (amount) => {
  const value = Number(amount);

  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 2,
  }).format(value);
};

export function OrderStatusBadge({ status }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: "bg-gray-100 text-gray-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function MobileInfo({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-gray-400" />}
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {label}
        </p>
      </div>

      <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
        {value ?? "—"}
      </p>
    </div>
  );
}

export default function SalesOrderList({
  orders = [],
  pagination,
  page,
  onPageChange,
  onViewOrder,
  isLoading,
  isFetching,
  error,
  onRetry,
  userRole,
  viewMode = "orders",
}) {
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? 0;
  const isCompletedView = viewMode === "completed";

  if (isLoading) {
    return (
      <div className="flex min-h-56 items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
        Loading {isCompletedView ? "completed sales" : "sales orders"}...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
        <p className="text-sm font-medium text-red-700 dark:text-red-300">
          Could not load {isCompletedView ? "completed sales" : "sales orders"}.
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-800 dark:text-red-300"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* TABLE HEADER */}

      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
            {isCompletedView ? (
              <Receipt className="h-5 w-5" />
            ) : (
              <ShoppingCart className="h-5 w-5" />
            )}
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              {isCompletedView
                ? "Completed sales"
                : "Sales orders"}
            </h3>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {total} record{total === 1 ? "" : "s"} found
            </p>
          </div>
        </div>

        {isFetching && (
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
        )}
      </div>

      {/* EMPTY STATE */}

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-gray-800">
            {isCompletedView ? (
              <Receipt className="h-7 w-7" />
            ) : (
              <ShoppingCart className="h-7 w-7" />
            )}
          </div>

          <p className="font-semibold text-gray-800 dark:text-gray-200">
            {isCompletedView
              ? "No completed sales yet"
              : "No sales orders found"}
          </p>

          <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
            {isCompletedView
              ? "Successfully finalized sales will appear here."
              : "Orders matching your selected filter will appear here."}
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE CARDS */}

          <div className="space-y-3 p-3 sm:p-4 md:hidden">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
              >
                {isCompletedView ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400">
                          <Receipt className="h-4 w-4" />
                        </div>

                        <div className="min-w-0">
                          <p className="break-words font-semibold text-gray-900 dark:text-gray-100">
                            {order.sale?.saleNumber ?? "Sale unavailable"}
                          </p>

                          <span className="text-xs text-green-600 dark:text-green-400">
                            Completed
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {formatCurrency(order.sale?.totalAmount)}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <MobileInfo
                        label="Order"
                        value={order.orderNumber}
                      />

                      <MobileInfo
                        label="Seller"
                        value={order.seller?.username ?? "—"}
                      />

                      <MobileInfo
                        label="Items"
                        value={order._count?.items ?? 0}
                      />

                      <MobileInfo
                        label="Completed"
                        value={formatDate(
                          order.sale?.soldAt ?? order.convertedAt
                        )}
                        icon={CalendarDays}
                      />
                    </div>

                    <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
                      <button
                        type="button"
                        onClick={() => onViewOrder(order)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words font-semibold text-gray-900 dark:text-gray-100">
                          {order.orderNumber}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {order._count?.events ?? 0} event
                          {(order._count?.events ?? 0) === 1 ? "" : "s"}
                        </p>
                      </div>

                      <OrderStatusBadge status={order.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <MobileInfo
                        label="Seller"
                        value={order.seller?.username ?? "—"}
                      />

                      <MobileInfo
                        label="Cashier"
                        value={order.cashier?.username ?? "Unassigned"}
                      />

                      <MobileInfo
                        label="Items"
                        value={order._count?.items ?? 0}
                      />

                      <MobileInfo
                        label="Created"
                        value={formatDate(order.createdAt)}
                        icon={CalendarDays}
                      />
                    </div>

                    <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
                      <button
                        type="button"
                        onClick={() => onViewOrder(order)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* DESKTOP TABLE */}

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                {isCompletedView ? (
                  <tr>
                    <th className="px-5 py-3">Sale</th>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Seller</th>
                    <th className="px-5 py-3">Items</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Completed</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">Cashier</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                )}
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                  >
                    {isCompletedView ? (
                      <>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400">
                              <Receipt className="h-4 w-4" />
                            </div>

                            <div>
                              <p className="font-semibold text-gray-900 dark:text-gray-100">
                                {order.sale?.saleNumber ?? "Sale unavailable"}
                              </p>

                              <span className="text-xs text-green-600 dark:text-green-400">
                                Completed
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-800 dark:text-gray-200">
                            {order.orderNumber}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-gray-700 dark:text-gray-300">
                          {order.seller?.username ?? "—"}
                        </td>

                        <td className="px-5 py-4 text-gray-700 dark:text-gray-300">
                          {order._count?.items ?? 0}
                        </td>

                        <td className="px-5 py-4">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {formatCurrency(order.sale?.totalAmount)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                            <CalendarDays className="h-4 w-4" />
                            <span className="text-xs">
                              {formatDate(order.sale?.soldAt ?? order.convertedAt)}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => onViewOrder(order)}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-900 dark:text-gray-100">
                            {order.orderNumber}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {order._count?.events ?? 0} event
                            {(order._count?.events ?? 0) === 1 ? "" : "s"}
                          </p>
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {order.seller?.username ?? "—"}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {order.cashier?.username ?? "Unassigned"}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {order._count?.items ?? 0}
                        </td>

                        <td className="px-4 py-3">
                          <OrderStatusBadge status={order.status} />
                        </td>

                        <td className="px-4 py-3 text-gray-500">
                          {formatDate(order.createdAt)}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onViewOrder(order)}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}

          <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Page {page} of {Math.max(totalPages, 1)}
              <span className="mx-2">·</span>
              {total} total records
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <button
                type="button"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
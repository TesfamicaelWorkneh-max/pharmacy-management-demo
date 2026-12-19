
"use client";

import {
  Eye,
  ClipboardCheck,
  Banknote,
  RotateCcw,
  FileX2,
} from "lucide-react";

import SalesReturnStatusBadge from "./SalesReturnStatusBadge";

import {
  formatCurrency,
  formatReturnDate,
} from "../utils/returns.utils";

function MobileInfo({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon size={13} className="text-gray-400" />}
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {label}
        </p>
      </div>

      <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white">
        {value ?? "—"}
      </p>
    </div>
  );
}

export default function SalesReturnTable({
  returns = [],
  totalRecords = 0,
  isLoading = false,
  onView,
  onReview,
  onRefund,
  canReview = false,
  canRefund = false,
}) {
  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-800">
          <div className="h-5 w-40 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
        </div>

        {[1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="flex items-center gap-4 border-b border-gray-100 px-5 py-5 last:border-0 dark:border-gray-800"
          >
            <div className="h-9 w-9 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />

            <div className="flex-1 space-y-2">
              <div className="h-4 w-36 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
              <div className="h-3 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
            </div>

            <div className="h-6 w-20 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800" />
          </div>
        ))}
      </div>
    );
  }

  if (!returns.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-gray-800">
          <FileX2 size={30} />
        </div>

        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          No sales returns found
        </h3>

        <p className="mt-2 max-w-sm text-sm text-gray-500 dark:text-gray-400">
          There are no returns matching your current search or filters.
          New return requests will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* TABLE HEADER */}

      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
            <RotateCcw size={19} />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Return Register
            </h2>

            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Customer returns and refund tracking
            </p>
          </div>
        </div>

        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          {totalRecords} Records
        </span>
      </div>

      {/* MOBILE CARDS */}

      <div className="space-y-3 p-3 sm:p-4 md:hidden">
        {returns.map((saleReturn) => {
          const canApprove =
            canReview && saleReturn.status === "PENDING";

          const canRecordRefund =
            canRefund &&
            saleReturn.status === "APPROVED" &&
            saleReturn.refundStatus === "PENDING";

          return (
            <div
              key={saleReturn.id}
              className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                    <RotateCcw size={16} />
                  </div>

                  <div className="min-w-0">
                    <p className="break-words font-semibold text-gray-900 dark:text-white">
                      {saleReturn.returnNumber || "—"}
                    </p>

                    <p className="mt-0.5 text-xs text-gray-400">
                      Return request
                    </p>
                  </div>
                </div>

                <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                  {formatCurrency(saleReturn.refundAmount)}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MobileInfo
                  label="Sale reference"
                  value={
                    saleReturn.sale?.saleNumber ||
                    saleReturn.saleNumber ||
                    saleReturn.saleId ||
                    "—"
                  }
                />

                <MobileInfo
                  label="Requested by"
                  value={
                    saleReturn.requestedBy?.name ||
                    saleReturn.requestedBy?.fullName ||
                    saleReturn.requestedBy?.username ||
                    "—"
                  }
                />

                <MobileInfo
                  label="Date"
                  value={formatReturnDate(saleReturn.createdAt)}
                />

                <div className="min-w-0">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Status
                  </p>

                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <SalesReturnStatusBadge
                      status={saleReturn.status}
                    />

                    <SalesReturnStatusBadge
                      status={saleReturn.refundStatus}
                      type="refund"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => onView?.(saleReturn)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  <Eye size={15} />
                  View
                </button>

                {canApprove && (
                  <button
                    type="button"
                    onClick={() => onReview?.(saleReturn)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 dark:border-blue-900 dark:text-blue-400 dark:hover:bg-blue-950/40"
                  >
                    <ClipboardCheck size={15} />
                    Review
                  </button>
                )}

                {canRecordRefund && (
                  <button
                    type="button"
                    onClick={() => onRefund?.(saleReturn)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-600 transition hover:bg-green-50 dark:border-green-900 dark:text-green-400 dark:hover:bg-green-950/40"
                  >
                    <Banknote size={15} />
                    Refund
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP TABLE */}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/80 dark:border-gray-800 dark:bg-gray-800/40">
              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Return
              </th>

              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Sale Reference
              </th>

              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Requested By
              </th>

              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Date
              </th>

              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Refund Amount
              </th>

              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Return Status
              </th>

              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Refund Status
              </th>

              <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {returns.map((saleReturn) => {
              const canApprove =
                canReview && saleReturn.status === "PENDING";

              const canRecordRefund =
                canRefund &&
                saleReturn.status === "APPROVED" &&
                saleReturn.refundStatus === "PENDING";

              return (
                <tr
                  key={saleReturn.id}
                  className="group transition-colors hover:bg-green-50/40 dark:hover:bg-green-950/10"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 transition group-hover:bg-green-100 group-hover:text-green-700 dark:bg-gray-800 dark:text-gray-400 dark:group-hover:bg-green-950/50 dark:group-hover:text-green-400">
                        <RotateCcw size={16} />
                      </div>

                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {saleReturn.returnNumber || "—"}
                        </p>

                        <p className="mt-0.5 text-xs text-gray-400">
                          Return request
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {saleReturn.sale?.saleNumber ||
                        saleReturn.saleNumber ||
                        saleReturn.saleId ||
                        "—"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span className="text-gray-600 dark:text-gray-400">
                      {saleReturn.requestedBy?.name ||
                        saleReturn.requestedBy?.fullName ||
                        saleReturn.requestedBy?.username ||
                        "—"}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="text-gray-600 dark:text-gray-400">
                      {formatReturnDate(saleReturn.createdAt)}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                      {formatCurrency(saleReturn.refundAmount)}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <SalesReturnStatusBadge
                      status={saleReturn.status}
                    />
                  </td>

                  <td className="px-5 py-4">
                    <SalesReturnStatusBadge
                      status={saleReturn.refundStatus}
                      type="refund"
                    />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <ActionButton
                        icon={Eye}
                        label="View return details"
                        onClick={() => onView?.(saleReturn)}
                        color="gray"
                      />

                      {canApprove && (
                        <ActionButton
                          icon={ClipboardCheck}
                          label="Review return"
                          onClick={() => onReview?.(saleReturn)}
                          color="blue"
                        />
                      )}

                      {canRecordRefund && (
                        <ActionButton
                          icon={Banknote}
                          label="Record refund payout"
                          onClick={() => onRefund?.(saleReturn)}
                          color="green"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* TABLE FOOTER */}

      <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/50 px-5 py-3 dark:border-gray-800 dark:bg-gray-800/20">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Return register
        </p>

        <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
          {totalRecords} total records
        </p>
      </div>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
  color = "gray",
}) {
  const colors = {
    gray: "text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white",
    blue: "text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40",
    green: "text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/40",
  };

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-xl transition active:scale-95 ${colors[color]}`}
    >
      <Icon size={17} />
    </button>
  );
}


"use client";

import {
  X,
  RotateCcw,
  ReceiptText,
  CalendarDays,
  UserRound,
  Wallet,
  Package,
  MessageSquareText,
  ClipboardCheck,
  Loader2,
  CircleAlert,
  CreditCard,
} from "lucide-react";

import { useSaleReturn } from "../hooks/useReturns";
import {
  formatCurrency,
  formatReturnDate,
} from "../utils/returns.utils";

import SalesReturnStatusBadge from "./SalesReturnStatusBadge";

export default function SalesReturnDetailsDialog({
  returnId,
  open,
  onClose,
}) {
  const { data, isLoading, isError } = useSaleReturn(returnId);

  if (!open) return null;

  const saleReturn = data?.data?.saleReturn;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
              <RotateCcw size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Sales Return Details
              </h2>

              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {saleReturn?.returnNumber || "Return information"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {isLoading && (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3">
              <Loader2 className="animate-spin text-green-600" size={30} />

              <p className="text-sm text-gray-500 dark:text-gray-400">
                Loading return details...
              </p>
            </div>
          )}

          {isError && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-10 text-center dark:border-red-900 dark:bg-red-950/30">
              <CircleAlert size={30} className="text-red-500" />

              <p className="mt-3 font-semibold text-red-700 dark:text-red-400">
                Failed to load return details
              </p>

              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                Please close this window and try again.
              </p>
            </div>
          )}

          {saleReturn && (
            <div className="space-y-6">
              {/* Status and summary */}
              <div className="grid gap-4 sm:grid-cols-3">
                <SummaryCard
                  label="Return Status"
                  icon={ClipboardCheck}
                >
                  <SalesReturnStatusBadge status={saleReturn.status} />
                </SummaryCard>

                <SummaryCard
                  label="Refund Status"
                  icon={Wallet}
                >
                  <SalesReturnStatusBadge
                    status={saleReturn.refundStatus}
                    type="refund"
                  />
                </SummaryCard>

                <SummaryCard
                  label="Approved Refund"
                  icon={CreditCard}
                >
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {formatCurrency(saleReturn.refundAmount)}
                  </p>
                </SummaryCard>
              </div>

              {/* General information */}
              <Section
                title="Return Information"
                description="Basic details about this customer return"
                icon={ReceiptText}
              >
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <Info
                    label="Return Number"
                    value={saleReturn.returnNumber}
                    icon={RotateCcw}
                  />

                  <Info
                    label="Sale Reference"
                    value={
                      saleReturn.sale?.saleNumber ||
                      saleReturn.saleNumber ||
                      saleReturn.saleId
                    }
                    icon={ReceiptText}
                  />

                  <Info
                    label="Created Date"
                    value={formatReturnDate(saleReturn.createdAt)}
                    icon={CalendarDays}
                  />

                  <Info
                    label="Requested By"
                    value={
                      saleReturn.requestedBy?.name ||
                      saleReturn.requestedBy?.fullName
                    }
                    icon={UserRound}
                  />

                  <Info
                    label="Reason"
                    value={saleReturn.reason}
                    icon={MessageSquareText}
                  />

                  <Info
                    label="Reviewed By"
                    value={
                      saleReturn.reviewedBy?.name ||
                      saleReturn.reviewedBy?.fullName
                    }
                    icon={UserRound}
                  />

                  {saleReturn.reviewedAt && (
                    <Info
                      label="Review Date"
                      value={formatReturnDate(saleReturn.reviewedAt)}
                      icon={CalendarDays}
                    />
                  )}
                </div>
              </Section>

              {/* Items */}
              <Section
                title="Returned Products"
                description={`${saleReturn.items?.length || 0} product line(s)`}
                icon={Package}
              >
                {!saleReturn.items?.length ? (
                  <p className="py-6 text-center text-sm text-gray-500">
                    No return items found.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
                    <table className="w-full min-w-[750px] text-sm">
                      <thead>
                        <tr className="border-b border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Product
                          </th>

                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Condition
                          </th>

                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Requested
                          </th>

                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Approved
                          </th>

                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Disposition
                          </th>

                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Refund
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {saleReturn.items.map((item) => (
                          <tr
                            key={item.id}
                            className="transition hover:bg-gray-50 dark:hover:bg-gray-800/30"
                          >
                            <td className="px-4 py-4">
                              <p className="font-semibold text-gray-900 dark:text-white">
                                {item.product?.name ||
                                  item.productName ||
                                  item.product?.sku ||
                                  "Product"}
                              </p>

                              {item.product?.sku && (
                                <p className="mt-0.5 text-xs text-gray-400">
                                  SKU: {item.product.sku}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                {item.itemCondition || "—"}
                              </span>
                            </td>

                            <td className="px-4 py-4 font-medium tabular-nums text-gray-700 dark:text-gray-300">
                              {item.requestedBaseQuantity ??
                                item.requestedQuantity ??
                                "—"}
                            </td>

                            <td className="px-4 py-4 font-medium tabular-nums text-gray-700 dark:text-gray-300">
                              {item.approvedBaseQuantity ?? "—"}
                            </td>

                            <td className="px-4 py-4">
                              {item.disposition ? (
                                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                                  {item.disposition}
                                </span>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums text-gray-900 dark:text-white">
                              {formatCurrency(item.refundAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Section>

              {/* Refund history */}
              <Section
                title="Refund Payout History"
                description="Recorded customer refund transactions"
                icon={Wallet}
              >
                {(saleReturn.refunds || []).length === 0 ? (
                  <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-200 px-5 py-10 text-center dark:border-gray-800">
                    <Wallet size={25} className="text-gray-400" />

                    <p className="mt-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                      No refund payouts recorded
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Refund transactions will appear here after payment.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {saleReturn.refunds.map((refund) => (
                      <div
                        key={refund.id}
                        className="flex flex-col gap-4 rounded-xl border border-gray-200 p-4 transition hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:hover:bg-gray-800/30"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
                            <CreditCard size={18} />
                          </div>

                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {refund.method}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Reference: {refund.referenceNumber || "Cash payment"}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {formatReturnDate(refund.paidAt)}
                            </p>

                            {refund.notes && (
                              <p className="mt-2 text-xs text-gray-500">
                                {refund.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="text-lg font-bold tabular-nums text-green-700 dark:text-green-400">
                          {formatCurrency(refund.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Section>

              {/* Notes */}
              {(saleReturn.notes || saleReturn.reviewNotes) && (
                <Section
                  title="Additional Notes"
                  icon={MessageSquareText}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    {saleReturn.notes && (
                      <NoteCard
                        label="Return Notes"
                        value={saleReturn.notes}
                      />
                    )}

                    {saleReturn.reviewNotes && (
                      <NoteCard
                        label="Manager Review Notes"
                        value={saleReturn.reviewNotes}
                      />
                    )}
                  </div>
                </Section>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-gray-100 bg-gray-50/70 px-5 py-4 dark:border-gray-800 dark:bg-gray-800/20 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <X size={16} />
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  description,
  icon: Icon,
  children,
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            <Icon size={17} />
          </div>
        )}

        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            {title}
          </h3>

          {description && (
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              {description}
            </p>
          )}
        </div>
      </div>

      {children}
    </section>
  );
}

function SummaryCard({
  label,
  icon: Icon,
  children,
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-3 flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
        <Icon size={15} />
        {label}
      </div>

      {children}
    </div>
  );
}

function Info({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
        {Icon && <Icon size={13} />}
        {label}
      </p>

      <p className="mt-1.5 break-words text-sm font-semibold text-gray-800 dark:text-gray-200">
        {value || "—"}
      </p>
    </div>
  );
}

function NoteCard({
  label,
  value,
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/30">
      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700 dark:text-gray-300">
        {value}
      </p>
    </div>
  );
}

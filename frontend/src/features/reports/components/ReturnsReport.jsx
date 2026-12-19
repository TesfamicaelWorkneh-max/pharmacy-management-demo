
"use client";

import { useState } from "react";
import {
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Banknote,
  PackageCheck,
  AlertTriangle,
  Trash2,
} from "lucide-react";

import { useReturnsReport } from "../hooks/useReports";
import {
  formatCurrency,
  formatNumber,
  formatReportDateTime,
  REFUND_STATUS_LABELS,
  RETURN_DISPOSITION_LABELS,
} from "../utils/reports.utils";

const PAGE_SIZE = 10;

const STATUS_STYLES = {
  APPROVED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  REJECTED:
    "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  PENDING:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  PARTIALLY_APPROVED:
    "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
};

const REFUND_STYLES = {
  PAID:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  PARTIALLY_PAID:
    "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  PENDING:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
};

const DISPOSITION_CONFIG = {
  RESTOCK: {
    icon: PackageCheck,
    style: "text-emerald-600 dark:text-emerald-400",
  },
  QUARANTINE: {
    icon: AlertTriangle,
    style: "text-amber-600 dark:text-amber-400",
  },
  WRITE_OFF: {
    icon: Trash2,
    style: "text-rose-600 dark:text-rose-400",
  },
};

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

function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
  color = "blue",
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
    green:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
    amber:
      "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {label}
        </p>

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${colors[color]}`}
        >
          <Icon size={17} />
        </div>
      </div>

      <p className="mt-3 text-xl font-bold tracking-tight text-gray-900 dark:text-white">
        {value}
      </p>

      {description && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {description}
        </p>
      )}
    </div>
  );
}

function StatusBadge({ status, styles, labels }) {
  const label =
    labels?.[status] || status?.replaceAll("_", " ") || "—";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        styles?.[status] ||
        "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
      }`}
    >
      {label}
    </span>
  );
}

function Disposition({ value }) {
  const config = DISPOSITION_CONFIG[value];
  const Icon = config?.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
        config?.style || "text-gray-500 dark:text-gray-400"
      }`}
    >
      {Icon && <Icon size={13} />}
      {RETURN_DISPOSITION_LABELS[value] || value || "Not specified"}
    </span>
  );
}

function ItemDetail({ label, value, valueClassName = "" }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </span>

      <span
        className={`text-xs font-semibold tabular-nums text-gray-800 dark:text-gray-200 ${valueClassName}`}
      >
        {value}
      </span>
    </div>
  );
}

function ReturnItems({ items }) {
  if (!items?.length) return null;

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between">
        <h5 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
          Returned items
        </h5>

        <span className="text-xs text-gray-500 dark:text-gray-400">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800 sm:block">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Product</th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Approved qty
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Refund
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Cost
              </th>
              <th className="px-3 py-2.5 font-semibold">Disposition</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-3">
                  <p className="font-medium text-gray-800 dark:text-gray-200">
                    {item.saleItem?.productNameSnapshot ||
                      "Unknown product"}
                  </p>

                  <p className="mt-0.5 text-gray-500 dark:text-gray-400">
                    {item.saleItem?.skuSnapshot || "—"}
                  </p>
                </td>

                <td className="px-3 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">
                  {formatNumber(item.approvedBaseQuantity)}
                </td>

                <td className="px-3 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">
                  {formatCurrency(item.refundAmount)}
                </td>

                <td className="px-3 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">
                  {formatCurrency(item.costAmount)}
                </td>

                <td className="px-3 py-3">
                  <Disposition value={item.disposition} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile item cards */}
      <div className="space-y-2 sm:hidden">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/30"
          >
            <div className="mb-3">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {item.saleItem?.productNameSnapshot ||
                  "Unknown product"}
              </p>

              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                SKU: {item.saleItem?.skuSnapshot || "—"}
              </p>
            </div>

            <div className="space-y-2 border-t border-gray-200 pt-3 dark:border-gray-700">
              <ItemDetail
                label="Approved quantity"
                value={formatNumber(item.approvedBaseQuantity)}
              />

              <ItemDetail
                label="Refund amount"
                value={formatCurrency(item.refundAmount)}
              />

              <ItemDetail
                label="Cost"
                value={formatCurrency(item.costAmount)}
              />

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Disposition
                </span>

                <Disposition value={item.disposition} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReturnsReport({ params, token }) {
  const [page, setPage] = useState(1);

  const queryParams = {
    ...params,
    page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isFetching, isError } =
    useReturnsReport({ params: queryParams, token });

  const returns = data?.results ?? [];
  const summary = data?.summary ?? {};
  const payouts = data?.refundPayouts ?? {};
  const pagination = data?.pagination;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
          <RotateCcw size={19} />
        </div>

        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">
            Returns & refunds
          </h3>

          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Return activity, item dispositions, and actual refund payouts
          </p>
        </div>
      </div>

      {isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-8 text-center text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-400">
          Unable to load returns report.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={RotateCcw}
              label="Total returns"
              value={
                isLoading ? "—" : formatNumber(summary.returnCount)
              }
              description={`${formatNumber(
                summary.returnedItemCount
              )} returned items`}
              color="blue"
            />

            <SummaryCard
              icon={Banknote}
              label="Approved refund amount"
              value={
                isLoading
                  ? "—"
                  : formatCurrency(summary.approvedRefundAmount)
              }
              description="Approved refund value"
              color="amber"
            />

            <SummaryCard
              icon={Banknote}
              label="Actual payouts"
              value={
                isLoading ? "—" : formatCurrency(payouts.totalAmount)
              }
              description={`${formatNumber(
                payouts.count
              )} recorded payouts`}
              color="green"
            />

            <SummaryCard
              icon={PackageCheck}
              label="Restocked cost recovery"
              value={
                isLoading
                  ? "—"
                  : formatCurrency(summary.restockedCostRecovery)
              }
              description={`${formatNumber(
                summary.restockedItemCount
              )} restocked items`}
              color="green"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                <AlertTriangle size={15} />
                Quarantined
              </div>

              <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                {isLoading
                  ? "—"
                  : formatCurrency(summary.quarantinedCost)}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {formatNumber(summary.quarantinedItemCount)} items
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                <Trash2 size={15} />
                Written off
              </div>

              <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                {isLoading
                  ? "—"
                  : formatCurrency(summary.writtenOffCost)}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {formatNumber(summary.writtenOffItemCount)} items
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                <Banknote size={15} />
                Pending refund
              </div>

              <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                {isLoading
                  ? "—"
                  : formatCurrency(summary.pendingRefundAmount)}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Paid:{" "}
                {isLoading
                  ? "—"
                  : formatCurrency(summary.paidRefundAmount)}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-5 dark:border-gray-800">
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Return records
                </h4>

                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  Review status and refund progress for each return
                </p>
              </div>

              <span className="text-xs text-gray-500 dark:text-gray-400">
                {pagination?.total ?? 0} records
              </span>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center gap-2 px-5 py-14 text-sm text-gray-500">
                <Loader2 className="animate-spin" size={18} />
                Loading return records...
              </div>
            ) : returns.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <RotateCcw
                  className="mx-auto mb-3 text-gray-400"
                  size={30}
                />

                <p className="font-medium text-gray-800 dark:text-gray-200">
                  No returns found
                </p>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Returns created during this date range will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {returns.map((record) => (
                    <div key={record.id} className="p-4 sm:p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {record.returnNumber}
                            </span>

                            <StatusBadge
                              status={record.status}
                              styles={STATUS_STYLES}
                            />

                            <StatusBadge
                              status={record.refundStatus}
                              styles={REFUND_STYLES}
                              labels={REFUND_STATUS_LABELS}
                            />
                          </div>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Sale: {record.sale?.saleNumber || "—"}
                            {" · "}
                            Reviewed:{" "}
                            {formatReportDateTime(record.reviewedAt)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 sm:block sm:bg-transparent sm:p-0 sm:text-right dark:bg-gray-800/50 sm:dark:bg-transparent">
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Approved refund
                          </p>

                          <p className="text-base font-bold text-gray-900 dark:text-white">
                            {formatCurrency(record.refundAmount)}
                          </p>
                        </div>
                      </div>

                      <ReturnItems items={record.items} />
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-800">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Showing {returns.length} of{" "}
                    {pagination?.total ?? returns.length} returns

                    {isFetching && (
                      <span className="ml-2">Updating...</span>
                    )}
                  </p>

                  <Pagination
                    page={page}
                    totalPages={pagination?.totalPages ?? 1}
                    onChange={setPage}
                  />
                </div>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}

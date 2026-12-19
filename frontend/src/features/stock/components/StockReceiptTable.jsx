
"use client";

import {
  Eye,
  PackageCheck,
  CalendarDays,
  Tags,
} from "lucide-react";

import StockReceiptStatusBadge from "./StockReceiptStatusBadge";

import {
  formatCurrency,
  formatReceiptDate,
  getReceiptSupplier,
} from "../utils/stock-receipt.utils";

export default function StockReceiptTable({
  receipts = [],
  isLoading = false,
  canManagePrices = false,
  onView,
  onPost,
  onManagePrices,
}) {
  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <div className="space-y-4 p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-12 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!receipts.length) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 px-5 py-14 text-center dark:border-gray-700">
        <PackageCheck size={30} className="mx-auto text-gray-400" />

        <h3 className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
          No stock receipts found
        </h3>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Create a receipt to record a new supplier delivery.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      {/* DESKTOP TABLE */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-950 dark:text-gray-400">
            <tr>
              <th className="px-5 py-4 font-semibold">Receipt</th>
              <th className="px-5 py-4 font-semibold">Supplier</th>
              <th className="px-5 py-4 font-semibold">Received</th>
              <th className="px-5 py-4 font-semibold">Total</th>
              <th className="px-5 py-4 font-semibold">Status</th>
              <th className="px-5 py-4 text-right font-semibold">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {receipts.map((receipt) => {
              const draft = receipt.status === "DRAFT";
              const posted = receipt.status === "POSTED";

              return (
                <tr
                  key={receipt.id}
                  className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                >
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onView?.(receipt)}
                      className="font-semibold text-green-700 hover:underline dark:text-green-400"
                    >
                      {receipt.receiptNumber || "—"}
                    </button>

                    {receipt.supplierInvoiceNumber && (
                      <p className="mt-1 text-xs text-gray-400">
                        Invoice: {receipt.supplierInvoiceNumber}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4 font-medium text-gray-800 dark:text-gray-200">
                    {getReceiptSupplier(receipt)}
                  </td>

                  <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={14} />
                      {formatReceiptDate(receipt.receivedAt)}
                    </span>
                  </td>

                  <td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(receipt.invoiceTotal)}
                  </td>

                  <td className="px-5 py-4">
                    <StockReceiptStatusBadge status={receipt.status} />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <ActionButton
                        label="View receipt details"
                        onClick={() => onView?.(receipt)}
                      >
                        <Eye size={16} />
                      </ActionButton>

                      {canManagePrices && posted && (
                        <ActionButton
                          label="Edit selling prices"
                          onClick={() => onManagePrices?.(receipt)}
                          className="text-green-700 hover:bg-green-50 hover:text-green-800 dark:text-green-400 dark:hover:bg-green-950/40 dark:hover:text-green-300"
                        >
                          <Tags size={16} />
                        </ActionButton>
                      )}

                      {draft && (
                        <ActionButton
                          label="Post receipt"
                          onClick={() => onPost?.(receipt)}
                        >
                          <PackageCheck size={16} />
                        </ActionButton>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MOBILE CARDS */}
      <div className="divide-y divide-gray-100 md:hidden dark:divide-gray-800">
        {receipts.map((receipt) => {
          const draft = receipt.status === "DRAFT";
          const posted = receipt.status === "POSTED";

          return (
            <article
              key={receipt.id}
              className="space-y-3 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => onView?.(receipt)}
                    className="text-sm font-bold text-green-700 dark:text-green-400"
                  >
                    {receipt.receiptNumber || "Stock receipt"}
                  </button>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {getReceiptSupplier(receipt)}
                  </p>

                  {receipt.supplierInvoiceNumber && (
                    <p className="mt-1 text-xs text-gray-400">
                      Invoice: {receipt.supplierInvoiceNumber}
                    </p>
                  )}
                </div>

                <StockReceiptStatusBadge status={receipt.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-gray-400">Received</p>
                  <p className="mt-1 font-medium text-gray-700 dark:text-gray-300">
                    {formatReceiptDate(receipt.receivedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400">Invoice total</p>
                  <p className="mt-1 font-bold text-gray-900 dark:text-white">
                    {formatCurrency(receipt.invoiceTotal)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => onView?.(receipt)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"
                >
                  <Eye size={14} />
                  View
                </button>

                {canManagePrices && posted && (
                  <button
                    type="button"
                    onClick={() => onManagePrices?.(receipt)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-800 transition hover:bg-green-50 dark:border-green-900 dark:text-green-300 dark:hover:bg-green-950/40"
                  >
                    <Tags size={14} />
                    Edit prices
                  </button>
                )}

                {draft && (
                  <button
                    type="button"
                    onClick={() => onPost?.(receipt)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white"
                  >
                    <PackageCheck size={14} />
                    Post
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function ActionButton({
  label,
  onClick,
  children,
  className = "",
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-green-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-green-400 ${className}`}
    >
      {children}
    </button>
  );
}

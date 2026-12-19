
"use client";

import { CreditCard, Wallet } from "lucide-react";

import {
  formatCurrency,
  formatNumber,
  PAYMENT_METHOD_LABELS,
} from "../utils/reports.utils";

const METHOD_STYLES = {
  CASH: "bg-emerald-500",
  CBE: "bg-blue-500",
  TELEBIRR: "bg-violet-500",
  BANK_TRANSFER: "bg-amber-500",
};

export default function PaymentMethodBreakdown({ data, isLoading }) {
  const methods = Object.entries(data?.payments?.byMethod || {})
    .map(([method, values]) => ({
      method,
      label: PAYMENT_METHOD_LABELS[method] || method,
      count: Number(values?.count || 0),
      amount: Number(values?.amount || 0),
    }))
    .sort((a, b) => b.amount - a.amount);

  const total = methods.reduce((sum, item) => sum + item.amount, 0);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Wallet size={18} />
        </div>
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Payment methods
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Confirmed sales payments
          </p>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Total collected
        </p>
        <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
          {isLoading ? "Loading..." : formatCurrency(total)}
        </p>
      </div>

      {isLoading ? (
        <div className="mt-6 space-y-5">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="animate-pulse space-y-2">
              <div className="h-3 w-28 rounded bg-gray-100 dark:bg-gray-800" />
              <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800" />
            </div>
          ))}
        </div>
      ) : methods.length === 0 || total === 0 ? (
        <div className="flex h-40 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
          No payment data for this period.
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {methods.map((item) => {
            const percentage = (item.amount / total) * 100;

            return (
              <div key={item.method}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {item.label}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatNumber(item.count)} transactions
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(item.amount)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {percentage.toFixed(1)}%
                    </p>
                  </div>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      METHOD_STYLES[item.method] || "bg-gray-500"
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

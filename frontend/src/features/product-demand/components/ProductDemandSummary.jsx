
"use client";

import {
  ClipboardList,
  Package,
  TrendingUp,
} from "lucide-react";

function SummaryCard({ title, value, description, icon: Icon, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          {loading ? (
            <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
          ) : (
            <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              {Number(value || 0).toLocaleString()}
            </p>
          )}

          <p className="mt-2 text-xs text-gray-400">{description}</p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

export default function ProductDemandSummary({
  summary,
  isLoading,
  error,
}) {
  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
        Unable to load product demand summary.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <SummaryCard
        title="Total customer requests"
        value={summary?.totalRequests}
        description="Requests registered during the selected period"
        icon={ClipboardList}
        loading={isLoading}
      />

      <SummaryCard
        title="Unique products"
        value={summary?.uniqueProducts}
        description="Distinct product combinations requested"
        icon={Package}
        loading={isLoading}
      />
    </div>
  );
}

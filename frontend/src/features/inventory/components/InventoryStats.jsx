
"use client";

import {
  Package,
  Boxes,
  AlertTriangle,
  CalendarClock,
  Wallet,
  Ban,
  PackageCheck,
  PackageX,
} from "lucide-react";

import {
  formatCurrency,
  formatQuantity,
} from "../utils/inventory.utils";

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
  loading,
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          {loading ? (
            <div className="mt-2 h-7 w-24 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700" />
          ) : (
            <p className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              {value}
            </p>
          )}

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconClass}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

export default function InventoryStats({
  summary,
  loading,
  isError,
  error,
}) {
  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20">
        <p className="text-sm font-medium text-red-700 dark:text-red-400">
          Could not load inventory statistics.
        </p>

        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error?.message || "Please try again."}
        </p>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Products",
      value: formatQuantity(summary?.totalProducts ?? 0),
      description: `${formatQuantity(summary?.activeProducts ?? 0)} active products`,
      icon: Package,
      iconClass:
        "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    },
    {
      title: "Total Batches",
      value: formatQuantity(summary?.totalBatches ?? 0),
      description: "Registered inventory batches",
      icon: Boxes,
      iconClass:
        "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400",
    },
    {
      title: "Low Stock Products",
      value: formatQuantity(summary?.lowStockProducts ?? 0),
      description: "At or below reorder level",
      icon: AlertTriangle,
      iconClass:
        "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    },
    {
      title: "Expiring Soon",
      value: formatQuantity(summary?.expiringSoonBatches ?? 0),
      description: "Batches expiring within 3 months",
      icon: CalendarClock,
      iconClass:
        "bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400",
    },
    {
      title: "Expired Batches",
      value: formatQuantity(summary?.expiredBatches ?? 0),
      description: "Batches with expired stock",
      icon: PackageX,
      iconClass:
        "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    },
    {
      title: "Physical Stock Value",
      value: formatCurrency(summary?.physicalInventoryValue ?? 0),
      description: "Value of all remaining stock",
      icon: Wallet,
      iconClass:
        "bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400",
    },
    {
      title: "Sellable Stock Value",
      value: formatCurrency(summary?.sellableInventoryValue ?? 0),
      description: "Value of currently sellable stock",
      icon: PackageCheck,
      iconClass:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    },
    {
      title: "Inactive Products",
      value: formatQuantity(summary?.inactiveProducts ?? 0),
      description: "Products unavailable for normal operations",
      icon: Ban,
      iconClass:
        "bg-gray-100 text-gray-700 dark:bg-gray-500/10 dark:text-gray-400",
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Inventory Overview
        </h2>

        {summary?.asOfDate && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            As of{" "}
            {new Date(summary.asOfDate).toLocaleDateString("en-ET")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            {...stat}
            loading={loading}
          />
        ))}
      </div>
    </div>
  );
}

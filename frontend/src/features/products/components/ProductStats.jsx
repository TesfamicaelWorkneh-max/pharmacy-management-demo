
"use client";

import { Package, Layers3 } from "lucide-react";

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function ProductStats({
  totalProducts = 0,
  currentPageProducts = 0,
  loading = false,
}) {
  const formattedTotal = (Number(totalProducts) || 0).toLocaleString();
  const formattedCurrentPage = (
    Number(currentPageProducts) || 0
  ).toLocaleString();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <StatCard
        title="Total products"
        value={loading ? "—" : formattedTotal}
        icon={Package}
        color="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
      />

      <StatCard
        title="Products on this page"
        value={loading ? "—" : formattedCurrentPage}
        icon={Layers3}
        color="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
      />
    </div>
  );
}

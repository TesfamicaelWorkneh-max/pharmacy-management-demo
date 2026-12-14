
"use client";

import { Package, Plus } from "lucide-react";

export default function ProductHeader({ isManager, onAddProduct }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400">
          <Package size={22} />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Product Management
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Manage your pharmacy product catalogue.
          </p>
        </div>
      </div>

      {isManager && (
       <button
  type="button"
  onClick={onAddProduct}
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
>
          <Plus size={18} />
          Add product
        </button>
      )}
    </div>
  );
}

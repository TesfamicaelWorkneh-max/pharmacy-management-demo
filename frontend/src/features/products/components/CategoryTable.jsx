
"use client";

import {
  Pencil,
  Power,
  PowerOff,
  Layers3,
  Package,
} from "lucide-react";

export default function CategoryTable({
  categories = [],
  isLoading,
  isError,
  isManager,
  onEdit,
  onToggleStatus,
  pendingId,
}) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-4 sm:p-5">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-20 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-10 text-center">
        <p className="text-sm text-red-600 dark:text-red-400">
          Could not load categories. Please try again.
        </p>
      </div>
    );
  }

  if (!categories.length) {
    return (
      <div className="p-12 text-center">
        <Layers3 className="mx-auto mb-3 h-9 w-9 text-gray-400" />

        <p className="font-medium text-gray-800 dark:text-gray-200">
          No categories found
        </p>

        <p className="mt-1 text-sm text-gray-500">
          Create your first category to organize products.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* DESKTOP TABLE */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] text-left">
          <thead className="border-b border-gray-100 bg-gray-50/80 dark:border-gray-800 dark:bg-gray-900/60">
            <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              <th className="px-5 py-4">Category</th>
              <th className="px-5 py-4">Product profile</th>
              <th className="px-5 py-4">Products</th>
              <th className="px-5 py-4">Subcategories</th>
              <th className="px-5 py-4">Status</th>
              {isManager && (
                <th className="px-5 py-4 text-right">Actions</th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {categories.map((category) => {
              const pending = pendingId === category.id;

              return (
                <tr
                  key={category.id}
                  className="transition hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                >
                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {category.name}
                    </p>

                    {category.description && (
                      <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                        {category.description}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                      {category.productProfile}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <Package className="h-4 w-4 text-gray-400" />
                      {category._count?.products ?? 0}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <Layers3 className="h-4 w-4 text-gray-400" />
                      {category._count?.subcategories ?? 0}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge isActive={category.isActive} />
                  </td>

                  {isManager && (
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <ActionButtons
                          category={category}
                          pending={pending}
                          onEdit={onEdit}
                          onToggleStatus={onToggleStatus}
                        />
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MOBILE CARDS */}
      <div className="space-y-3 p-3 md:hidden">
        {categories.map((category) => {
          const pending = pendingId === category.id;

          return (
            <div
              key={category.id}
              className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words font-semibold text-gray-900 dark:text-gray-100">
                    {category.name}
                  </h3>

                  {category.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
                      {category.description}
                    </p>
                  )}
                </div>

                <StatusBadge isActive={category.isActive} />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                  {category.productProfile}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                <div>
                  <p className="text-xs text-gray-500">
                    Products
                  </p>

                  <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
                    <Package className="h-4 w-4 text-gray-400" />
                    {category._count?.products ?? 0}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Subcategories
                  </p>

                  <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
                    <Layers3 className="h-4 w-4 text-gray-400" />
                    {category._count?.subcategories ?? 0}
                  </p>
                </div>
              </div>

              {isManager && (
                <div className="mt-3 flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <ActionButtons
                    category={category}
                    pending={pending}
                    onEdit={onEdit}
                    onToggleStatus={onToggleStatus}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function StatusBadge({ isActive }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
        isActive
          ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300"
          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      }`}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function ActionButtons({
  category,
  pending,
  onEdit,
  onToggleStatus,
}) {
  return (
    <>
      <button
        type="button"
        title="Edit category"
        onClick={() => onEdit(category)}
        disabled={pending}
        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-green-700 disabled:opacity-50 dark:hover:bg-gray-700"
      >
        <Pencil size={16} />
      </button>

      <button
        type="button"
        title={
          category.isActive
            ? "Deactivate category"
            : "Activate category"
        }
        onClick={() => onToggleStatus(category)}
        disabled={pending}
        className={`rounded-lg p-2 transition disabled:opacity-50 ${
          category.isActive
            ? "text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
            : "text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/30"
        }`}
      >
        {pending ? (
          <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : category.isActive ? (
          <PowerOff size={16} />
        ) : (
          <Power size={16} />
        )}
      </button>
    </>
  );
}

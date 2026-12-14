
"use client";

import {
  Pencil,
  Power,
  PowerOff,
  Package,
  Folder,
} from "lucide-react";

export default function SubcategoryTable({
  subcategories = [],
  isLoading,
  isError,
  isManager,
  onEdit,
  onToggleStatus,
  pendingId,
}) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-14 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-10 text-center">
        <p className="text-sm text-red-600 dark:text-red-400">
          Could not load subcategories. Please try again.
        </p>
      </div>
    );
  }

  if (!subcategories.length) {
    return (
      <div className="p-12 text-center">
        <Folder className="mx-auto mb-3 h-9 w-9 text-gray-400" />
        <p className="font-medium text-gray-800 dark:text-gray-200">
          No subcategories found
        </p>
        <p className="mt-1 text-sm text-gray-500">
          Create a subcategory to organize products further.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left">
        <thead className="border-b border-gray-100 bg-gray-50/80 dark:border-gray-800 dark:bg-gray-900/60">
          <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            <th className="px-5 py-4">Subcategory</th>
            <th className="px-5 py-4">Parent category</th>
            <th className="px-5 py-4">Product profile</th>
            <th className="px-5 py-4">Products</th>
            <th className="px-5 py-4">Status</th>
            {isManager && <th className="px-5 py-4 text-right">Actions</th>}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {subcategories.map((subcategory) => {
            const pending = pendingId === subcategory.id;
            const parentActive = subcategory.category?.isActive;

            return (
              <tr
                key={subcategory.id}
                className="transition hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
              >
                <td className="px-5 py-4">
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {subcategory.name}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <div>
                    <p className="text-sm text-gray-800 dark:text-gray-200">
                      {subcategory.category?.name ?? "—"}
                    </p>
                    {!parentActive && (
                      <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                        Parent category inactive
                      </p>
                    )}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                    {subcategory.category?.productProfile ?? "—"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Package className="h-4 w-4 text-gray-400" />
                    {subcategory._count?.products ?? 0}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      subcategory.isActive
                        ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    {subcategory.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                {isManager && (
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        title="Edit subcategory"
                        onClick={() => onEdit(subcategory)}
                        disabled={pending}
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-green-700 disabled:opacity-50 dark:hover:bg-gray-700"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        title={
                          subcategory.isActive
                            ? "Deactivate subcategory"
                            : parentActive
                              ? "Activate subcategory"
                              : "Cannot activate while parent category is inactive"
                        }
                        onClick={() => onToggleStatus(subcategory)}
                        disabled={pending || (!subcategory.isActive && !parentActive)}
                        className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          subcategory.isActive
                            ? "text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                            : "text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/30"
                        }`}
                      >
                        {pending ? (
                          <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        ) : subcategory.isActive ? (
                          <PowerOff size={16} />
                        ) : (
                          <Power size={16} />
                        )}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

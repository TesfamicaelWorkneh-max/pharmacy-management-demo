
"use client";

import { Pencil, Power } from "lucide-react";

export default function BrandTable({
  brands,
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
      <div className="px-5 py-12 text-center">
        <p className="text-sm font-medium text-red-600 dark:text-red-400">
          Could not load brands.
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Please try refreshing the page.
        </p>
      </div>
    );
  }

  if (!brands.length) {
    return (
      <div className="px-5 py-14 text-center">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
          No brands found.
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Add a brand to make it available when registering products.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-left">
        <thead className="bg-gray-50 dark:bg-gray-800/60">
          <tr>
            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Brand
            </th>
            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Products
            </th>
            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Status
            </th>
            {isManager && (
              <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                Actions
              </th>
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {brands.map((brand) => {
            const isPending = pendingId === brand.id;

            return (
              <tr
                key={brand.id}
                className="transition hover:bg-gray-50/70 dark:hover:bg-gray-800/30"
              >
                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {brand.name}
                  </p>
                </td>

                <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {brand._count?.products ?? 0}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                      brand.isActive
                        ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    {brand.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                {isManager && (
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(brand)}
                        disabled={isPending}
                        title="Edit brand"
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-green-700 disabled:opacity-40 dark:hover:bg-gray-800 dark:hover:text-green-400"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleStatus(brand)}
                        disabled={isPending}
                        title={
                          brand.isActive
                            ? "Deactivate brand"
                            : "Activate brand"
                        }
                        className={`rounded-lg p-2 transition disabled:opacity-40 ${
                          brand.isActive
                            ? "text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                            : "text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/30"
                        }`}
                      >
                        {isPending ? (
                          <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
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


"use client";

import {
  Package,
  Eye,
  Pencil,
  Power,
  PowerOff,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Tag,
  Layers3,
  Boxes,
} from "lucide-react";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

export default function ProductTable({
  products,
  pagination,
  page,
  onPageChange,
  isPending,
  isFetching,
  isError,
  error,
  isManager,
  onViewProduct,
  onEditProduct,
  onToggleProductStatus,
  pendingProductId,
}) {
  const totalProducts = pagination.total ?? 0;
  const totalPages = pagination.totalPages ?? 0;
  const pageLimit = pagination.limit ?? 10;

  const firstItem =
    totalProducts === 0 ? 0 : (page - 1) * pageLimit + 1;

  const lastItem = Math.min(page * pageLimit, totalProducts);

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* HEADER */}
      <div className="flex flex-col gap-2 border-b border-gray-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-800">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Products
          </h2>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            {isFetching && !isPending
              ? "Updating product list..."
              : `${totalProducts.toLocaleString()} products found`}
          </p>
        </div>

        <span className="text-xs text-gray-500 dark:text-gray-400">
          Page {page} of {Math.max(totalPages, 1)}
        </span>
      </div>

      {/* LOADING */}
      {isPending ? (
        <div className="p-5">
          <LoadingSkeleton rows={6} />
        </div>
      ) : isError ? (
        /* ERROR */
        <div className="px-5 py-16 text-center">
          <Package size={28} className="mx-auto mb-3 text-red-500" />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Could not load products
          </h3>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {error?.message ||
              "Something went wrong while loading products."}
          </p>

          <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">
            Use the global refresh button in the topbar to try again.
          </p>
        </div>
      ) : products.length === 0 ? (
        /* EMPTY */
        <div className="px-5 py-16 text-center">
          <Package size={28} className="mx-auto mb-3 text-gray-400" />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            No products found
          </h3>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <>
          {/* ==========================================
              MOBILE PRODUCT CARDS
          ========================================== */}
          <div className="grid grid-cols-1 gap-3 p-3 md:hidden">
            {products.map((product) => {
              const isActive = product.isActive !== false;
              const medicine = product.medicineDetails;
              const isStatusPending = pendingProductId === product.id;

              const medicineDescription = [
                medicine?.genericName,
                medicine?.strength,
                medicine?.dosageForm,
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <div
                  key={product.id}
                  className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
                >
                  {/* PRODUCT HEADER */}
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                      <Package size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <h3 className="break-words text-sm font-semibold text-gray-900 dark:text-white">
                          {product.name}
                        </h3>

                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            isActive
                              ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      {medicineDescription && (
                        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                          {medicineDescription}
                        </p>
                      )}

                      <p className="mt-1 break-all font-mono text-xs text-gray-400 dark:text-gray-500">
                        {product.sku || "No SKU"}
                      </p>
                    </div>
                  </div>

                  {/* PRODUCT DETAILS */}
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                    <ProductInfo
                      icon={<Layers3 size={14} />}
                      label="Category"
                      value={product.category?.name || "—"}
                    />

                    <ProductInfo
                      icon={<Tag size={14} />}
                      label="Brand"
                      value={product.brand?.name || "—"}
                    />

                    <ProductInfo
                      icon={<Boxes size={14} />}
                      label="Units"
                      value={product.units?.length ?? 0}
                    />

                    <ProductInfo
                      icon={<Package size={14} />}
                      label="Product type"
                      value={product.type || "—"}
                    />
                  </div>

                  {/* ACTIONS */}
                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      Product actions
                    </span>

                    <div className="flex items-center gap-1">
                      <ActionButton
                        onClick={() => onViewProduct?.(product)}
                        label={`View ${product.name}`}
                        title="View product"
                      >
                        <Eye size={17} />
                      </ActionButton>

                      {isManager && (
                        <>
                          <ActionButton
                            onClick={() => onEditProduct?.(product)}
                            label={`Edit ${product.name}`}
                            title="Edit product"
                          >
                            <Pencil size={17} />
                          </ActionButton>

                          <ActionButton
                            onClick={() =>
                              onToggleProductStatus?.(product)
                            }
                            disabled={isStatusPending}
                            label={
                              isActive
                                ? `Deactivate ${product.name}`
                                : `Reactivate ${product.name}`
                            }
                            title={
                              isActive
                                ? "Deactivate product"
                                : "Reactivate product"
                            }
                            className={
                              isActive
                                ? "hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                : "hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-950/40 dark:hover:text-green-400"
                            }
                          >
                            {isStatusPending ? (
                              <LoaderCircle
                                size={17}
                                className="animate-spin"
                              />
                            ) : isActive ? (
                              <PowerOff size={17} />
                            ) : (
                              <Power size={17} />
                            )}
                          </ActionButton>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ==========================================
              DESKTOP TABLE
          ========================================== */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Product</th>
                  <th className="px-5 py-3.5 font-semibold">SKU</th>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">Brand</th>
                  <th className="px-5 py-3.5 font-semibold">Units</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {products.map((product) => {
                  const isActive = product.isActive !== false;
                  const medicine = product.medicineDetails;
                  const isStatusPending = pendingProductId === product.id;

                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            <Package size={18} />
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-[260px] truncate font-semibold text-gray-900 dark:text-white">
                              {product.name}
                            </p>

                            {medicine && (
                              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                {[
                                  medicine.genericName,
                                  medicine.strength,
                                  medicine.dosageForm,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-mono text-xs text-gray-600 dark:text-gray-300">
                        {product.sku || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                        {product.category?.name || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                        {product.brand?.name || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                        {product.units?.length ?? 0}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge isActive={isActive} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <ActionButton
                            onClick={() => onViewProduct?.(product)}
                            label={`View ${product.name}`}
                            title="View product"
                          >
                            <Eye size={17} />
                          </ActionButton>

                          {isManager && (
                            <>
                              <ActionButton
                                onClick={() => onEditProduct?.(product)}
                                label={`Edit ${product.name}`}
                                title="Edit product"
                              >
                                <Pencil size={17} />
                              </ActionButton>

                              <ActionButton
                                onClick={() =>
                                  onToggleProductStatus?.(product)
                                }
                                disabled={isStatusPending}
                                label={
                                  isActive
                                    ? `Deactivate ${product.name}`
                                    : `Reactivate ${product.name}`
                                }
                                title={
                                  isActive
                                    ? "Deactivate product"
                                    : "Reactivate product"
                                }
                                className={
                                  isActive
                                    ? "hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                    : "hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-950/40 dark:hover:text-green-400"
                                }
                              >
                                {isStatusPending ? (
                                  <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                  />
                                ) : isActive ? (
                                  <PowerOff size={17} />
                                ) : (
                                  <Power size={17} />
                                )}
                              </ActionButton>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ==========================================
              PAGINATION
          ========================================== */}
          <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
              Showing{" "}
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {firstItem.toLocaleString()}–{lastItem.toLocaleString()}
              </span>{" "}
              of{" "}
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {totalProducts.toLocaleString()}
              </span>{" "}
              products
            </p>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                disabled={page <= 1 || isFetching}
                onClick={() => onPageChange(Math.max(1, page - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className="min-w-16 text-center text-xs font-medium text-gray-700 dark:text-gray-300 sm:text-sm">
                {page} / {Math.max(totalPages, 1)}
              </span>

              <button
                type="button"
                disabled={
                  page >= totalPages || totalPages === 0 || isFetching
                }
                onClick={() =>
                  onPageChange(Math.min(totalPages, page + 1))
                }
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// --------------------------------------------------
// PRODUCT INFO
// --------------------------------------------------

function ProductInfo({ icon, label, value }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-gray-400 dark:text-gray-500">
        {icon}
        <span className="text-[11px]">{label}</span>
      </div>

      <p className="mt-1 break-words text-xs font-medium text-gray-800 dark:text-gray-200">
        {value}
      </p>
    </div>
  );
}

// --------------------------------------------------
// STATUS BADGE
// --------------------------------------------------

function StatusBadge({ isActive }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        isActive
          ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400"
          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      }`}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

// --------------------------------------------------
// ACTION BUTTON
// --------------------------------------------------

function ActionButton({
  children,
  onClick,
  disabled = false,
  label,
  title,
  className = "",
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={title}
      className={`rounded-lg p-2 text-gray-500 transition hover:bg-green-50 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-400 dark:hover:bg-green-900/30 dark:hover:text-green-400 ${className}`}
    >
      {children}
    </button>
  );
}

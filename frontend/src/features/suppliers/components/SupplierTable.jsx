"use client";

import {
  Building2,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Power,
} from "lucide-react";

import SupplierStatusBadge from "./SupplierStatusBadge";

function MobileInfo({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon size={13} className="text-gray-400" />}
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {label}
        </p>
      </div>

      <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white">
        {value ?? "—"}
      </p>
    </div>
  );
}

export default function SupplierTable({
  suppliers = [],
  canManage = false,
  onEdit,
  onToggleStatus,
  busyId = null,
}) {
  if (suppliers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-4 rounded-2xl bg-gray-100 p-4 dark:bg-gray-800">
          <Building2 className="text-gray-500" size={28} />
        </div>
        <h3 className="font-semibold text-gray-900 dark:text-white">
          No suppliers found
        </h3>
        <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
          Try changing your search or status filter, or add a new supplier.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* MOBILE CARDS */}

      <div className="space-y-3 p-3 sm:p-4 md:hidden">
        {suppliers.map((supplier) => {
          const isBusy = busyId === supplier.id;

          return (
            <div
              key={supplier.id}
              className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <Building2 size={18} />
                  </div>

                  <div className="min-w-0">
                    <p className="break-words font-semibold text-gray-900 dark:text-white">
                      {supplier.name}
                    </p>

                    {supplier.address && (
                      <p className="mt-1 flex items-start gap-1.5 break-words text-xs text-gray-500 dark:text-gray-400">
                        <MapPin size={12} className="mt-0.5 shrink-0" />
                        <span>{supplier.address}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  <SupplierStatusBadge isActive={supplier.isActive} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MobileInfo
                  label="Contact person"
                  value={supplier.contactName || "—"}
                />

                <MobileInfo
                  label="Phone"
                  value={supplier.phone || "—"}
                  icon={Phone}
                />

                <MobileInfo
                  label="Email"
                  value={supplier.email || "—"}
                  icon={Mail}
                />
              </div>

              {canManage && (
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => onEdit(supplier)}
                    disabled={isBusy}
                    title="Edit supplier"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-green-950/30"
                  >
                    <Edit3 size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleStatus(supplier)}
                    disabled={isBusy}
                    title={
                      supplier.isActive
                        ? "Deactivate supplier"
                        : "Activate supplier"
                    }
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                      supplier.isActive
                        ? "border-gray-200 text-gray-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-red-950/30"
                        : "border-green-200 text-green-700 hover:bg-green-50 dark:border-green-900 dark:text-green-400 dark:hover:bg-green-950/30"
                    }`}
                  >
                    <Power size={15} />
                    {supplier.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* DESKTOP TABLE */}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[850px] text-left">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400">
              <th className="px-5 py-4">Supplier</th>
              <th className="px-5 py-4">Contact person</th>
              <th className="px-5 py-4">Contact details</th>
              <th className="px-5 py-4">Status</th>
              {canManage && <th className="px-5 py-4 text-right">Actions</th>}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {suppliers.map((supplier) => {
              const isBusy = busyId === supplier.id;

              return (
                <tr
                  key={supplier.id}
                  className="transition hover:bg-gray-50/80 dark:hover:bg-gray-900/50"
                >
                  <td className="px-5 py-4">
                    <div className="font-medium text-gray-900 dark:text-white">
                      {supplier.name}
                    </div>
                    {supplier.address && (
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <MapPin size={12} />
                        <span>{supplier.address}</span>
                      </div>
                    )}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                    {supplier.contactName || "—"}
                  </td>

                  <td className="px-5 py-4">
                    <div className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400">
                      {supplier.phone && (
                        <div className="flex items-center gap-2">
                          <Phone size={13} />
                          {supplier.phone}
                        </div>
                      )}
                      {supplier.email && (
                        <div className="flex items-center gap-2">
                          <Mail size={13} />
                          <span>{supplier.email}</span>
                        </div>
                      )}
                      {!supplier.phone && !supplier.email && "—"}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <SupplierStatusBadge isActive={supplier.isActive} />
                  </td>

                  {canManage && (
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(supplier)}
                          disabled={isBusy}
                          title="Edit supplier"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-green-950/30"
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleStatus(supplier)}
                          disabled={isBusy}
                          title={
                            supplier.isActive
                              ? "Deactivate supplier"
                              : "Activate supplier"
                          }
                          className={`rounded-lg border p-2 transition disabled:opacity-50 ${
                            supplier.isActive
                              ? "border-gray-200 text-gray-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-red-950/30"
                              : "border-green-200 text-green-700 hover:bg-green-50 dark:border-green-900 dark:text-green-400 dark:hover:bg-green-950/30"
                          }`}
                        >
                          <Power size={15} />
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
    </>
  );
}
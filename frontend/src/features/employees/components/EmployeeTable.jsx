
"use client";

import { Users, Pencil, KeyRound, UserX } from "lucide-react";

import LoadingSkeleton from "@/components/ui/LoadingSkeleton";
import {
  formatEmployeeDate,
  getEmployeeInitials,
} from "../utils/employee.utils";

function EmptyEmployees() {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
        <Users size={26} />
      </div>

      <h3 className="font-semibold text-gray-900 dark:text-white">
        No employee accounts yet
      </h3>

      <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
        Create a cashier or seller account to get started.
      </p>
    </div>
  );
}

export default function EmployeeTable({
  employees = [],
  isLoading = false,
  isFetching = false,
  onEditUsername,
  onResetPassword,
  onDeactivate,
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
        <h2 className="font-semibold text-gray-900 dark:text-white">
          Employee accounts
        </h2>

        <p className="text-sm text-gray-500 dark:text-gray-400">
          Manage existing cashier and seller accounts.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : employees.length === 0 ? (
        <EmptyEmployees />
      ) : (
        <div className="relative overflow-x-auto">
          {isFetching && (
            <div className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-green-100 dark:bg-green-950">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-green-600" />
            </div>
          )}

          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:bg-gray-950/60 dark:text-gray-400">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {employees.map((employee) => (
                <tr
                  key={employee.id}
                  className="transition hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-sm font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">
                        {getEmployeeInitials(employee.username)}
                      </div>

                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {employee.username}
                        </p>

                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Employee account
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {employee.role}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        employee.isActive
                          ? "text-green-700 dark:text-green-400"
                          : "text-gray-500 dark:text-gray-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          employee.isActive
                            ? "bg-green-600"
                            : "bg-gray-400"
                        }`}
                      />

                      {employee.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                    {formatEmployeeDate(employee.createdAt)}
                  </td>

                  <td className="px-5 py-4">
                    {employee.isActive ? (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title="Update username"
                          aria-label={`Update username for ${employee.username}`}
                          onClick={() => onEditUsername(employee)}
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Reset password"
                          aria-label={`Reset password for ${employee.username}`}
                          onClick={() => onResetPassword(employee)}
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                        >
                          <KeyRound size={16} />
                        </button>

                        <button
                          type="button"
                          title="Deactivate employee"
                          aria-label={`Deactivate ${employee.username}`}
                          onClick={() => onDeactivate(employee)}
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-700 dark:text-gray-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <UserX size={16} />
                        </button>
                      </div>
                    ) : (
                      <p className="text-right text-xs text-gray-400">
                        No actions
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

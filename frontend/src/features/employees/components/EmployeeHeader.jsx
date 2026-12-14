"use client";

import { Users, UserPlus } from "lucide-react";

export default function EmployeeHeader({ onCreate }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-green-700 dark:text-green-400">
          <Users size={15} />
          TEAM ADMINISTRATION
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
          Employee management
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Create and manage cashier and seller accounts.
        </p>
      </div>

      <button
        type="button"
        onClick={onCreate}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 dark:focus:ring-offset-gray-950"
      >
        <UserPlus size={17} />
        Create employee
      </button>
    </div>
  );
}
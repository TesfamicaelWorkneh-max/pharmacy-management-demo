"use client";

import { Users, UserCheck, UserX } from "lucide-react";

const statItems = [
  {
    key: "total",
    label: "Total employees",
    icon: Users,
  },
  {
    key: "active",
    label: "Active accounts",
    icon: UserCheck,
  },
  {
    key: "inactive",
    label: "Inactive accounts",
    icon: UserX,
  },
];

export default function EmployeeStats({ stats }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {statItems.map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.key}
            className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400">
              <Icon size={21} />
            </div>

            <div>
              <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
                {stats[item.key]}
              </p>

              <p className="text-sm text-gray-500 dark:text-gray-400">
                {item.label}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
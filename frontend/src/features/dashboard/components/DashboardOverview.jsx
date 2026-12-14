
"use client";

import {
  UserRound,
  ShieldCheck,
  Clock3,
  Settings,
  CheckCircle2,
} from "lucide-react";

export default function DashboardOverview({
  user,
  details,
  onManageAccount,
}) {
  const RoleIcon = details.icon;

  const accountCards = [
    {
      label: "Username",
      value: user.username,
      icon: UserRound,
    },
    {
      label: "Account role",
      value: user.role,
      icon: ShieldCheck,
    },
    {
      label: "Session",
      value: "Active",
      icon: Clock3,
    },
  ];

  return (
    <section className="space-y-8">
      {/* Welcome */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-800 to-green-950 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold tracking-[0.2em] text-green-200">
              YOUR WORKSPACE
            </span>

            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              {details.welcome}
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-green-100 sm:text-base">
              {details.description}
            </p>
          </div>

          <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 sm:flex">
            <RoleIcon size={48} strokeWidth={1.4} />
          </div>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 right-24 h-64 w-64 rounded-full border border-white/10" />
      </div>

      {/* Account heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Account overview
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your current access and account information.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-300">
          <CheckCircle2 size={15} />
          Signed in
        </span>
      </div>

      {/* Account cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {accountCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                <Icon size={21} />
              </div>

              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                {card.label}
              </p>

              <p className="mt-1 break-words text-lg font-bold text-gray-900 dark:text-white">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Workspace panel */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-5 dark:border-gray-800">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300">
            <RoleIcon size={21} />
          </div>

          <div>
            <h3 className="font-bold text-gray-900 dark:text-white">
              Your workspace
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Available account functions for your role.
            </p>
          </div>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {details.features.map((feature, index) => (
            <div
              key={feature}
              className="flex items-center gap-4 py-4"
            >
              <span className="text-xs font-bold tabular-nums text-green-700 dark:text-green-400">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {feature}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onManageAccount}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-900 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 dark:bg-green-700 dark:hover:bg-green-600 dark:focus:ring-offset-gray-900"
        >
          Manage my account
          <Settings size={16} />
        </button>
      </div>
    </section>
  );
}

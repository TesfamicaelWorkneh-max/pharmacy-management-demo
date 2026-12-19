
"use client";

import {
  Activity,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Boxes,
  Clock3,
  ClipboardList,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  UserRound,
  Users,
  Wallet,
  Settings,
  MessageSquarePlus,
} from "lucide-react";

const ROLE_CONFIG = {
  MANAGER: {
    label: "Pharmacy Manager",
    headline: "Your pharmacy, at a glance.",
    description:
      "Manage daily operations, monitor your team, and keep your pharmacy running smoothly.",
    icon: ShieldCheck,
    color: "emerald",
    actions: [
      {
        label: "Manage Products",
        description: "Maintain your pharmacy catalog",
        icon: Boxes,
        page: "products",
      },
      {
        label: "Inventory",
        description: "Review stock and availability",
        icon: PackageCheck,
        page: "inventory",
      },
      {
        label: "Sales Reports",
        description: "Review pharmacy performance",
        icon: BarChart3,
        page: "reports",
      },
      {
        label: "Manage Employees",
        description: "Manage accounts and permissions",
        icon: Users,
        page: "employees",
      },
    ],
  },

  CASHIER: {
    label: "Cashier Workspace",
    headline: "Ready for the next customer?",
    description:
      "Access your sales workspace, handle transactions, and keep customer service moving.",
    icon: ShoppingCart,
    color: "blue",
    actions: [
      {
        label: "Sales",
        description: "Start or manage sales",
        icon: ShoppingCart,
        page: "sales",
      },
      {
        label: "Sales Returns",
        description: "Review and process returns",
        icon: ClipboardList,
        page: "salesReturns",
      },
      {
        label: "Product Demand",
        description: "Register customer product requests",
        icon: MessageSquarePlus,
        page: "productDemand",
      },
      {
        label: "Products",
        description: "Find pharmacy products",
        icon: Boxes,
        page: "products",
      },
    ],
  },

  SELLER: {
    label: "Sales Workspace",
    headline: "Let's help your customers today.",
    description:
      "Find products, support customer requests, and keep your pharmacy sales moving.",
    icon: PackageCheck,
    color: "violet",
    actions: [
      {
        label: "Sales",
        description: "Access your sales workspace",
        icon: ShoppingCart,
        page: "sales",
      },
      {
        label: "Product Demand",
        description: "Register requested products",
        icon: MessageSquarePlus,
        page: "productDemand",
      },
      {
        label: "Products",
        description: "Browse available products",
        icon: Boxes,
        page: "products",
      },
      {
        label: "Account Settings",
        description: "Manage your account details",
        icon: Settings,
        page: "account",
      },
    ],
  },
};

const getInitials = (username = "") =>
  username
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "U";

const formatRole = (role = "") =>
  role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();

export default function DashboardOverview({
  user,
  details,
  onManageAccount,
  onNavigate,
}) {
  const config = ROLE_CONFIG[user?.role] || ROLE_CONFIG.SELLER;
  const RoleIcon = config.icon;

  const username = user?.username || "User";
  const role = user?.role || "SELLER";

  const handleNavigate = (page) => {
    if (page === "account") {
      onManageAccount?.();
      return;
    }

    onNavigate?.(page);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Welcome header */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-950 p-6 text-white shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50">
              <Activity size={14} />
              Pharmacy Workspace
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {username}!
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-100 sm:text-base">
              {config.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900">
                <RoleIcon size={17} />
                {config.label}
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-emerald-50">
                <BadgeCheck size={16} />
                Account active
              </div>
            </div>
          </div>

          <div className="hidden shrink-0 sm:block">
            <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-white/15 bg-white/10 shadow-lg backdrop-blur-sm">
              <RoleIcon size={54} strokeWidth={1.4} />
            </div>
          </div>
        </div>
      </section>

      {/* Workspace shortcuts */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              Your Workspace
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {config.headline}
            </p>
          </div>

          <span className="text-xs font-medium text-gray-400">
            Quick access
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {config.actions.map((action) => {
            const ActionIcon = action.icon;

            return (
              <button
                key={action.page}
                type="button"
                onClick={() => handleNavigate(action.page)}
                className="group flex min-h-[150px] flex-col rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-emerald-700"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 dark:group-hover:bg-emerald-900/60">
                    <ActionIcon size={21} />
                  </div>

                  <ArrowRight
                    size={18}
                    className="text-gray-300 transition-all group-hover:translate-x-1 group-hover:text-emerald-600 dark:text-gray-600"
                  />
                </div>

                <div className="mt-5">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    {action.label}
                  </h3>
                  <p className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400">
                    {action.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account overview */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-gray-900 dark:text-gray-100">
                Account Overview
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Your current account information
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              <UserRound size={20} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Username
              </p>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                  {getInitials(username)}
                </div>
                <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {username}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Account Role
              </p>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                  <ShieldCheck size={18} />
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {formatRole(role)}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Session
              </p>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-900/60 dark:text-green-300">
                  <Clock3 size={18} />
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Active
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Account settings */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Wallet size={21} />
            </div>

            <h2 className="mt-4 font-bold text-gray-900 dark:text-gray-100">
              Account Settings
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
              Review your account details and update your personal settings.
            </p>
          </div>

          <button
            type="button"
            onClick={onManageAccount}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-emerald-400"
          >
            <Settings size={17} />
            Manage My Account
            <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}


"use client";

import { Menu, UserRound } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import GlobalRefreshButton from "@/components/ui/GlobalRefreshButton";
export default function Topbar({
  user,
  title,
  onOpenSidebar,
}) {
  return (
    <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-4 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8 dark:border-gray-800 dark:bg-gray-950/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div className="min-w-0">
          <p className="text-[10px] font-bold tracking-[0.18em] text-green-700 dark:text-green-400">
            WOYINETIBEB PHARMACY
          </p>

          <h1 className="truncate text-lg font-bold text-gray-900 sm:text-xl dark:text-white">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
              <GlobalRefreshButton />
              <ThemeToggle />

        <div className="hidden items-center gap-3 border-l border-gray-200 pl-4 sm:flex dark:border-gray-700">
          <div className="text-right">
            <p className="max-w-[150px] truncate text-sm font-semibold text-gray-900 dark:text-white">
              {user.username}
            </p>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {user.role}
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
            <UserRound size={19} />
          </div>
        </div>
      </div>
    </header>
  );
}

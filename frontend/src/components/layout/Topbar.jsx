
"use client";

import Image from "next/image";
import { Menu, UserRound } from "lucide-react";

import ThemeToggle from "@/components/ui/ThemeToggle";
import GlobalRefreshButton from "@/components/ui/GlobalRefreshButton";
import NotificationBell from "@/features/notifications/components/NotificationBell";

export default function Topbar({ user, onOpenSidebar }) {
  const profileImageUrl = user?.profileImageUrl;

  return (
    <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-4 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8 dark:border-gray-800 dark:bg-gray-950/95">
      <div className="flex min-w-0 items-center">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 lg:hidden"
        >
          <Menu size={22} />
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <GlobalRefreshButton />
        <NotificationBell />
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

          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
            {profileImageUrl ? (
              <Image
                src={profileImageUrl}
                alt={`${user.username} profile`}
                width={40}
                height={40}
                unoptimized
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound size={19} />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

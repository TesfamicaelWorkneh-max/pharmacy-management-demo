
"use client";

import {
  CheckCheck,
  BellRing,
  X,
  Sparkles,
  AlertCircle,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";

import NotificationItem from "./NotificationItem";

export default function NotificationDropdown({
  notifications,
  unreadCount,
  isLoading,
  isError,
  onRead,
  onReadAll,
  onDelete,
  onClearRead,
  isReadPending,
  isReadAllPending,
  isDeletePending,
  isClearReadPending,
  onClose,
  soundEnabled,
  onToggleSound,
}) {
  const hasReadNotifications = notifications.some(
    (notification) => notification.isRead
  );

  const handleClearRead = () => {
    if (!hasReadNotifications || isClearReadPending) return;

    if (
      window.confirm(
        "Remove all read notifications? Unread notifications will be kept."
      )
    ) {
      onClearRead();
    }
  };

  return (
    <div className="flex w-[calc(100vw-24px)] max-w-[380px] min-w-0 max-h-[calc(100dvh-24px)] flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xl shadow-gray-900/15 ring-1 ring-black/5 dark:border-gray-800 dark:bg-gray-950 dark:shadow-black/40 dark:ring-white/5 sm:max-h-[min(540px,calc(100dvh-32px))]">
      {/* HEADER */}

      <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-green-700 via-green-600 to-emerald-500 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" />

        <div className="pointer-events-none absolute -bottom-12 right-16 h-28 w-28 rounded-full bg-white/10" />

        <div className="relative flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/15 text-white shadow-inner sm:h-11 sm:w-11">
              <BellRing size={21} />
            </div>

            <div className="min-w-0">
              <h3 className="text-base font-bold tracking-tight text-white">
                Notifications
              </h3>

              <p className="mt-0.5 break-words text-[11px] leading-4 text-green-50/90 sm:text-xs">
                Stay updated with your pharmacy
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:rotate-90 hover:bg-white/20"
          >
            <X size={19} />
          </button>
        </div>

        <div className="relative mt-3 flex min-w-0 items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 sm:mt-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-green-200" />

            <span className="truncate text-xs font-medium text-white">
              Notification center
            </span>
          </div>

          <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-green-700 sm:text-[11px]">
            {unreadCount} unread
          </span>
        </div>
      </div>

      {/* TOOLBAR */}

      <div className="flex shrink-0 flex-col gap-2 border-b border-gray-100 bg-gray-50/80 px-3 py-3 dark:border-gray-800 dark:bg-gray-900/60 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-4">
        <div className="flex items-center gap-2">
          <Sparkles
            size={15}
            className="shrink-0 text-amber-500"
          />

          <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
            Recent activity
          </span>
        </div>

        <div className="flex w-full flex-wrap items-center gap-1 sm:w-auto sm:justify-end">
          {/* Notification sound toggle */}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={
              soundEnabled
                ? "Disable notification sound"
                : "Enable notification sound"
            }
            title={
              soundEnabled
                ? "Notification sound on"
                : "Notification sound off"
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
              soundEnabled
                ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            {soundEnabled ? (
              <Volume2 size={15} />
            ) : (
              <VolumeX size={15} />
            )}

            <span>
              Sound {soundEnabled ? "On" : "Off"}
            </span>
          </button>

          {/* Clear read notifications */}

          {hasReadNotifications && (
            <button
              type="button"
              disabled={isClearReadPending}
              onClick={handleClearRead}
              className="inline-flex min-w-0 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30 sm:text-xs"
            >
              <Trash2 size={13} className="shrink-0" />

              <span>
                {isClearReadPending ? "Clearing..." : "Clear read"}
              </span>
            </button>
          )}

          {/* Mark all notifications as read */}

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={isReadAllPending}
              onClick={onReadAll}
              className="inline-flex min-w-0 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-green-700 transition hover:bg-green-100 disabled:opacity-50 dark:text-green-400 dark:hover:bg-green-900/30 sm:text-xs"
            >
              <CheckCheck size={14} className="shrink-0" />

              <span>
                {isReadAllPending ? "Updating..." : "Mark all read"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* SCROLLABLE NOTIFICATION LIST */}

      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scroll-smooth [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 hover:[&::-webkit-scrollbar-thumb]:bg-green-500 dark:[&::-webkit-scrollbar-thumb]:bg-gray-700 dark:hover:[&::-webkit-scrollbar-thumb]:bg-green-600">
        {isLoading ? (
          <div className="space-y-4 p-3 sm:p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex min-w-0 gap-3 rounded-xl border border-gray-100 p-3 dark:border-gray-800"
              >
                <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3 w-2/3 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />

                  <div className="h-3 w-full animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />

                  <div className="h-2 w-1/3 animate-pulse rounded-full bg-gray-100 dark:bg-gray-700" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-6 text-center sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30">
              <AlertCircle size={25} className="text-red-500" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                Unable to load notifications
              </p>

              <p className="mt-1 break-words text-xs text-gray-500 dark:text-gray-400">
                Please check your connection and try again.
              </p>
            </div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-5 py-8 text-center sm:py-10">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950/40 dark:to-emerald-900/30">
              <BellRing
                size={30}
                className="text-green-600 dark:text-green-400"
              />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-800 dark:text-gray-100">
                You're all caught up!
              </p>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                No new notifications right now.
                <br />
                We'll let you know when something happens.
              </p>
            </div>
          </div>
        ) : (
          <div className="min-w-0 divide-y divide-gray-100 dark:divide-gray-800">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className="min-w-0 max-w-full overflow-hidden"
              >
                <NotificationItem
                  notification={notification}
                  onRead={onRead}
                  onDelete={onDelete}
                  isPending={isReadPending}
                  isDeletePending={isDeletePending}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOTER */}

      {!isLoading && !isError && notifications.length > 0 && (
        <div className="flex shrink-0 items-center justify-center gap-2 border-t border-gray-100 bg-gray-50/80 px-3 py-3 text-center dark:border-gray-800 dark:bg-gray-900/60 sm:px-4">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-green-500" />

          <p className="break-words text-[10px] font-medium text-gray-500 dark:text-gray-400 sm:text-[11px]">
            Showing your latest {notifications.length} notifications
          </p>
        </div>
      )}
    </div>
  );
}

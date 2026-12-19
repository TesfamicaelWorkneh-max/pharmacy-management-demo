"use client";

import { Bell, Check, Trash2 } from "lucide-react";
import { formatNotificationTime } from "../utils/notifications.utils";

export default function NotificationItem({
  notification,
  onRead,
  onDelete,
  isPending,
  isDeletePending,
}) {
  return (
    <div
      className={`group relative flex gap-3 px-4 py-4 transition-all duration-200 ${
        notification.isRead
          ? "bg-white hover:bg-gray-50 dark:bg-gray-950 dark:hover:bg-gray-900"
          : "bg-green-50/70 hover:bg-green-50 dark:bg-green-950/20 dark:hover:bg-green-950/30"
      }`}
    >
      {/* Notification Icon */}
      <div
        className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          notification.isRead
            ? "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
            : "bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400"
        }`}
      >
        <Bell size={18} />
      </div>

      {/* Notification Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {notification.title}
          </p>

          {!notification.isRead && (
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-green-500 shadow-[0_0_7px_rgba(34,197,94,0.5)]" />
          )}
        </div>

        <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-300">
          {notification.message}
        </p>

        <p className="mt-2 text-[11px] text-gray-400 dark:text-gray-500">
          {formatNotificationTime(notification.createdAt)}
        </p>

        <div className="mt-2 flex items-center gap-3">
          {!notification.isRead && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => onRead(notification.id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 transition hover:text-green-900 disabled:opacity-50 dark:text-green-400 dark:hover:text-green-300"
            >
              <Check size={13} />
              Mark as read
            </button>
          )}

          {notification.isRead && (
            <span className="text-[11px] font-medium text-gray-400">
              Read
            </span>
          )}
        </div>
      </div>

      {/* Remove Notification */}
      <button
        type="button"
        title="Remove notification"
        aria-label="Remove notification"
        disabled={isDeletePending}
        onClick={() => onDelete(notification.id)}
        className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-lg text-gray-400 opacity-100 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 dark:hover:bg-red-950/40 dark:hover:text-red-400"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
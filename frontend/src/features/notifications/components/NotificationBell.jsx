"use client";

import { useState } from "react";
import { Bell } from "lucide-react";

import {
  useNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useDeleteNotification,
  useClearReadNotifications,
} from "../hooks/useNotifications";

import NotificationDropdown from "./NotificationDropdown";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);

  const notificationsQuery = useNotifications();
  const markReadMutation = useMarkNotificationAsRead();
  const markAllMutation = useMarkAllNotificationsAsRead();
  const deleteMutation = useDeleteNotification();
  const clearReadMutation = useClearReadNotifications();

  const result = notificationsQuery.data?.data;

  const notifications = result?.notifications || [];
  const unreadCount = result?.unreadCount || 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label="Notifications"
        aria-expanded={open}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 ${
          open
            ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
            : "text-gray-600 hover:bg-gray-100 hover:text-green-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-green-400"
        }`}
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <>
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm dark:border-gray-950">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>

            <span className="absolute right-0 top-0 h-2 w-2 animate-ping rounded-full bg-red-400 opacity-60" />
          </>
        )}
      </button>

      {open && (
        <>
          {/* Close when clicking outside */}
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />

          {/* Notification panel */}
          <div
            className="
              fixed right-3 top-16 z-50
              w-[calc(100vw-24px)] max-w-[380px]
              sm:absolute sm:right-0 sm:top-full
              sm:w-max sm:max-w-[calc(100vw-16px)]
              sm:pt-2
            "
          >
            <NotificationDropdown
              notifications={notifications}
              unreadCount={unreadCount}
              isLoading={notificationsQuery.isLoading}
              isError={notificationsQuery.isError}
              onRead={(id) => markReadMutation.mutate(id)}
              onReadAll={() => markAllMutation.mutate()}
              onDelete={(id) => deleteMutation.mutate(id)}
              onClearRead={() => clearReadMutation.mutate()}
              isReadPending={markReadMutation.isPending}
              isReadAllPending={markAllMutation.isPending}
              isDeletePending={deleteMutation.isPending}
              isClearReadPending={clearReadMutation.isPending}
              onClose={() => setOpen(false)}
            />
          </div>
        </>
      )}
    </div>
  );
}
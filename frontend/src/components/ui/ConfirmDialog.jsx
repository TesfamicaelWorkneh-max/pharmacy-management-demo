
"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";
import AppDialog from "./AppDialog";

export default function ConfirmDialog({
  open,
  onOpenChange,
  title = "Are you sure?",
  description,
  children,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  isPending = false,
  variant = "danger",
}) {
  const isDanger = variant === "danger";

  const confirmButtonClass = isDanger
    ? "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500"
    : "bg-green-700 text-white hover:bg-green-800 focus-visible:ring-green-600";

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      maxWidth="max-w-md"
      closeDisabled={isPending}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-gray-200 px-4 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${confirmButtonClass}`}
          >
            {isPending && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
            )}
            {isPending ? "Please wait..." : confirmText}
          </button>
        </div>
      }
    >
      <div className="flex gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isDanger
              ? "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
              : "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
          }`}
        >
          {isDanger ? (
            <ShieldAlert size={20} />
          ) : (
            <AlertTriangle size={20} />
          )}
        </div>

        <div className="min-w-0 flex-1 text-sm leading-6 text-gray-600 dark:text-gray-300">
          {children}
        </div>
      </div>
    </AppDialog>
  );
}

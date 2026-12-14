
"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

export default function AppDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidth = "max-w-lg",
  showClose = true,
  closeDisabled = false,
}) {
  const handleOpenChange = (nextOpen) => {
    if (closeDisabled && !nextOpen) return;
    onOpenChange?.(nextOpen);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:opacity-100 data-[state=closed]:opacity-0 transition-opacity" />

        <Dialog.Content
          onEscapeKeyDown={(event) => {
            if (closeDisabled) event.preventDefault();
          }}
        onPointerDownOutside={(event) => {
  const target = event.target;

  const isSelectMenu =
    target instanceof Element &&
    target.closest(".react-select__menu-portal");

  if (closeDisabled || isSelectMenu) {
    event.preventDefault();
  }
}}
          className={`fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] ${maxWidth} -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl outline-none dark:border-gray-800 dark:bg-gray-900`}
        >
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5 dark:border-gray-800">
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-white">
                {title}
              </Dialog.Title>

              {description && (
                <Dialog.Description className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400">
                  {description}
                </Dialog.Description>
              )}
            </div>

            {showClose && (
              <button
                type="button"
                aria-label="Close dialog"
                disabled={closeDisabled}
                onClick={() => handleOpenChange(false)}
                className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {children}
          </div>

          {footer && (
            <div className="shrink-0 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

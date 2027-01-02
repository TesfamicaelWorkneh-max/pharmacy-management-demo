
"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  Loader2,
  X,
  PackageCheck,
  FileCheck,
} from "lucide-react";

export default function PostStockReceiptDialog({
  open,
  onOpenChange,
  receipt,
  supplierInvoice,
  onConfirm,
  isPosting = false,
}) {
  if (!receipt) return null;

  const isAlreadyPosted = receipt.status === "POSTED";

  const hasSupplierInvoice = Boolean(
    supplierInvoice || receipt.supplierInvoiceId
  );

  const isRetryingAttachment =
    isAlreadyPosted && hasSupplierInvoice;

  const handleConfirm = async () => {
  const invoiceId =
    supplierInvoice?.id ||
    receipt.supplierInvoiceId ||
    null;

  await onConfirm?.(receipt.id, invoiceId);
};
  const title = isRetryingAttachment
    ? "Attach receipt to invoice"
    : isAlreadyPosted
      ? "Receipt already posted"
      : "Post stock receipt";

  const description = isRetryingAttachment
    ? "Retry attaching this posted receipt to its supplier invoice."
    : isAlreadyPosted
      ? "This receipt has already been posted."
      : "Confirm this inventory operation.";

  const warningTitle = isRetryingAttachment
    ? "Inventory has already been updated."
    : isAlreadyPosted
      ? "No additional inventory operation is needed."
      : "This action cannot be undone.";

  const warningDescription = isRetryingAttachment
    ? "This operation only links the existing stock receipt to the supplier invoice. It will not create inventory batches or increase stock again."
    : isAlreadyPosted
      ? "The receipt is already posted. You can close this dialog."
      : "Posting this receipt creates inventory batches and increases available stock. A posted receipt cannot be edited.";

  const confirmLabel = isRetryingAttachment
    ? "Retry invoice attachment"
    : "Confirm and post";

  const loadingLabel = isRetryingAttachment
    ? "Attaching invoice..."
    : "Posting...";

  const Icon = isRetryingAttachment
    ? FileCheck
    : isAlreadyPosted
      ? PackageCheck
      : AlertTriangle;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm" />

        <Dialog.Content className="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
          {/* HEADER */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  isRetryingAttachment
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400"
                    : isAlreadyPosted
                      ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400"
                }`}
              >
                <Icon size={21} />
              </div>

              <div>
                <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-white">
                  {title}
                </Dialog.Title>

                <Dialog.Description className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {description}
                </Dialog.Description>
              </div>
            </div>

            <Dialog.Close
              disabled={isPosting}
              className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 dark:hover:bg-gray-800 dark:hover:text-white"
              aria-label="Close dialog"
            >
              <X size={18} />
            </Dialog.Close>
          </div>

          {/* WARNING / INFORMATION */}
          <div
            className={`mt-5 rounded-xl border p-4 text-sm ${
              isRetryingAttachment
                ? "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200"
                : isAlreadyPosted
                  ? "border-green-200 bg-green-50 text-green-900 dark:border-green-900/60 dark:bg-green-950/30 dark:text-green-200"
                  : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
            }`}
          >
            <p className="font-semibold">
              {warningTitle}
            </p>

            <p className="mt-1 leading-6">
              {warningDescription}
            </p>
          </div>

          {/* RECEIPT DETAILS */}
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-gray-500 dark:text-gray-400">
                Receipt number
              </span>

              <span className="font-medium text-gray-900 dark:text-white">
                {receipt.receiptNumber || "Not assigned"}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-gray-500 dark:text-gray-400">
                Supplier
              </span>

              <span className="text-right font-medium text-gray-900 dark:text-white">
                {receipt.supplier?.name ||
                  receipt.supplierName ||
                  "—"}
              </span>
            </div>

            {(supplierInvoice || receipt.supplierInvoiceNumber) && (
              <div className="flex justify-between gap-3">
                <span className="text-gray-500 dark:text-gray-400">
                  Supplier invoice
                </span>

                <span className="text-right font-medium text-gray-900 dark:text-white">
                  {supplierInvoice?.supplierInvoiceNumber ||
                    supplierInvoice?.invoiceNumber ||
                    receipt.supplierInvoiceNumber ||
                    "Selected invoice"}
                </span>
              </div>
            )}

            <div className="flex justify-between gap-3">
              <span className="text-gray-500 dark:text-gray-400">
                Receipt status
              </span>

              <span
                className={`font-semibold ${
                  isAlreadyPosted
                    ? "text-green-700 dark:text-green-400"
                    : "text-amber-700 dark:text-amber-400"
                }`}
              >
                {receipt.status || "DRAFT"}
              </span>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={isPosting}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                {isAlreadyPosted ? "Close" : "Cancel"}
              </button>
            </Dialog.Close>

            {!isAlreadyPosted || isRetryingAttachment ? (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPosting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPosting && (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                )}

                {isPosting ? loadingLabel : confirmLabel}
              </button>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

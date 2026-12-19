
"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  X,
  Package,
  CalendarDays,
  FileText,
  Receipt,
  ClipboardList,
  Download,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from "lucide-react";

import StockReceiptStatusBadge from "./StockReceiptStatusBadge";

import {
  formatCurrency,
  formatReceiptDate,
} from "../utils/stock-receipt.utils";

export default function StockReceiptDetails({
  open,
  onOpenChange,
  receipt,
  onEdit,
  onRecordDelivery,
  onDownloadRequest,
  onPost,
  onDelete,
  isDeleting = false,
  canManagePrices = false,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!receipt) return null;

  const items = receipt.items || [];
  const canEdit = receipt.status === "DRAFT";
  const canPost = receipt.status === "DRAFT";

  const supplierInvoice = receipt.supplierInvoice;

  // A request becomes a delivery only after actual receiving
  // information has been recorded.
  const hasDeliveryData = items.some(
    (item) =>
      item.receivedQuantity != null ||
      Boolean(item.batchNumber) ||
      item.purchasePricePerPurchaseUnit != null
  );

  const isRequestOnly = !hasDeliveryData;

  const hasInvoiceSummary =
    hasDeliveryData &&
    (
      receipt.productPurchaseTotal != null ||
      receipt.invoiceTotal != null ||
      receipt.vatAmount != null ||
      receipt.transportationCost != null ||
      receipt.otherCharges != null ||
      receipt.discountAmount != null
    );

  const getQuantityDifference = (item) => {
    if (
      item.receivedQuantity == null ||
      item.requestedQuantity == null
    ) {
      return null;
    }

    return (
      Number(item.receivedQuantity) -
      Number(item.requestedQuantity)
    );
  };

  const renderQuantityStatus = (item) => {
    const difference = getQuantityDifference(item);

    if (difference === null) {
      return (
        <span className="text-xs text-gray-400">
          Delivery not recorded
        </span>
      );
    }

    if (difference < 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle size={13} />
          Short by {Math.abs(difference)}
        </span>
      );
    }

    if (difference > 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
          <AlertTriangle size={13} />
          Over by {difference}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-2.5 py-1.5 text-xs font-semibold text-green-800 dark:bg-green-950/40 dark:text-green-300">
        <CheckCircle2 size={13} />
        Matches request
      </span>
    );
  };

  const handleDelete = async () => {
    if (!onDelete || isDeleting) return;

    try {
      await onDelete(receipt);
      setConfirmDelete(false);
    } catch (error) {
      console.error("Failed to delete purchase request:", error);
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setConfirmDelete(false);
        }
        onOpenChange?.(nextOpen);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm" />

        <Dialog.Content className="fixed left-1/2 top-1/2 z-[101] flex max-h-[92vh] w-[calc(100%-1rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900 sm:w-[calc(100%-2rem)]">
          {/* HEADER */}

          <div className="flex items-start justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800 sm:px-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <Dialog.Title className="text-lg font-bold text-gray-900 dark:text-white">
                  {receipt.receiptNumber || "Stock receipt"}
                </Dialog.Title>

                <StockReceiptStatusBadge status={receipt.status} />
              </div>

              <Dialog.Description className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {isRequestOnly
                  ? "Purchase request details and requested products."
                  : "Supplier delivery details and received product batches."}
              </Dialog.Description>
            </div>

            <Dialog.Close
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Close receipt details"
            >
              <X size={19} />
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
            {/* WORKFLOW STATUS */}

            <section
              className={`rounded-xl border p-4 ${
                isRequestOnly
                  ? "border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/20"
                  : "border-green-200 bg-green-50/70 dark:border-green-900/60 dark:bg-green-950/20"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isRequestOnly
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400"
                      : "bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400"
                  }`}
                >
                  {isRequestOnly ? (
                    <ClipboardList size={19} />
                  ) : (
                    <Truck size={19} />
                  )}
                </div>

                <div>
                  <h3
                    className={`text-sm font-bold ${
                      isRequestOnly
                        ? "text-blue-900 dark:text-blue-200"
                        : "text-green-900 dark:text-green-200"
                    }`}
                  >
                    {isRequestOnly
                      ? "Purchase request"
                      : "Delivery information recorded"}
                  </h3>

                  <p
                    className={`mt-1 text-xs leading-5 ${
                      isRequestOnly
                        ? "text-blue-800 dark:text-blue-300"
                        : "text-green-800 dark:text-green-300"
                    }`}
                  >
                    {isRequestOnly
                      ? "This document contains the products and quantities requested from the supplier. No stock has been added to inventory."
                      : "Actual delivered quantities and purchasing information have been recorded. Inventory will only change after this receipt is posted."}
                  </p>
                </div>
              </div>
            </section>

            {/* SUPPLIER INFORMATION */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <InfoCard
                icon={<Package size={17} />}
                label="Supplier"
                value={
                  receipt.supplier?.name ||
                  receipt.supplierName ||
                  "—"
                }
              />

              <InfoCard
                icon={<FileText size={17} />}
                label="Supplier invoice reference"
                value={
                  supplierInvoice?.supplierInvoiceNumber ||
                  receipt.supplierInvoiceNumber ||
                  "Not recorded"
                }
              />

              <InfoCard
                icon={<CalendarDays size={17} />}
                label={
                  isRequestOnly
                    ? "Request date"
                    : "Received date"
                }
                value={formatReceiptDate(
                  isRequestOnly
                    ? receipt.createdAt
                    : receipt.receivedAt
                )}
              />
            </div>

            {/* LINKED SUPPLIER INVOICE */}

            {supplierInvoice && (
              <section className="rounded-xl border border-green-200 bg-green-50/70 p-4 dark:border-green-900/60 dark:bg-green-950/20">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400">
                    <Receipt size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-green-900 dark:text-green-300">
                      Linked supplier invoice
                    </p>

                    <p className="mt-1 break-all text-sm font-medium text-gray-900 dark:text-white">
                      {supplierInvoice.invoiceNumber || "Invoice"}
                    </p>

                    {supplierInvoice.supplierInvoiceNumber && (
                      <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                        Supplier reference:{" "}
                        {supplierInvoice.supplierInvoiceNumber}
                      </p>
                    )}

                    {supplierInvoice.status && (
                      <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                        Invoice status:{" "}
                        <span className="font-semibold">
                          {supplierInvoice.status}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* PRODUCT LINES */}

            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    {isRequestOnly
                      ? "Requested products"
                      : "Delivery comparison"}
                  </h3>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {isRequestOnly
                      ? "Products and quantities requested from the supplier."
                      : "Compare requested quantities with actual delivered quantities."}
                  </p>
                </div>

                <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
                  {items.length} line{items.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="space-y-3">
                {items.map((item, index) => {
                  const batch = item.productBatch;

                  const initialPrices = item.unitPrices || [];

                  const currentPrices =
                    batch?.unitPrices ||
                    batch?.currentUnitPrices ||
                    [];

                  const currentPriceMap = new Map(
                    currentPrices.map((price) => [
                      price.productUnitId,
                      price,
                    ])
                  );

                  const difference = getQuantityDifference(item);

                  const lineTotal =
                    Number(item.receivedQuantity || 0) *
                    Number(
                      item.purchasePricePerPurchaseUnit || 0
                    );

                  return (
                    <div
                      key={item.id || `${item.productId}-${index}`}
                      className="rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                    >
                      {/* PRODUCT HEADER */}

                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {item.product?.name ||
                              item.productName ||
                              "Product"}
                          </h4>

                          {item.product?.sku && (
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              SKU: {item.product.sku}
                            </p>
                          )}

                          {!isRequestOnly && (
                            <>
                              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                Batch: {item.batchNumber || "—"}
                              </p>

                              {batch && (
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  Batch status: {batch.status}
                                </p>
                              )}
                            </>
                          )}
                        </div>

                        <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          {item.purchaseUnit?.name ||
                            item.purchaseUnitName ||
                            "Purchase unit"}
                        </span>
                      </div>

                      {/* REQUESTED / RECEIVED QUANTITIES */}

                      <div
                        className={`mt-4 grid grid-cols-2 gap-3 ${
                          isRequestOnly
                            ? "sm:grid-cols-2"
                            : "sm:grid-cols-3"
                        }`}
                      >
                        <DetailValue
                          label="Requested quantity"
                          value={item.requestedQuantity ?? "—"}
                        />

                        {isRequestOnly ? (
                          <DetailValue
                            label="Purchase unit"
                            value={
                              item.purchaseUnit?.name ||
                              item.purchaseUnitName ||
                              "—"
                            }
                          />
                        ) : (
                          <>
                            <DetailValue
                              label="Quantity received"
                              value={
                                item.receivedQuantity ?? "Not recorded"
                              }
                            />

                            <DetailValue
                              label="Difference"
                              value={
                                difference === null
                                  ? "—"
                                  : difference > 0
                                    ? `+${difference}`
                                    : String(difference)
                              }
                            />
                          </>
                        )}
                      </div>

                      {!isRequestOnly && (
                        <>
                          <div className="mt-3">
                            {renderQuantityStatus(item)}
                          </div>

                          {/* RECEIVING DETAILS */}

                          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                            <DetailValue
                              label="Purchase price / unit"
                              value={
                                item.purchasePricePerPurchaseUnit != null
                                  ? formatCurrency(
                                      item.purchasePricePerPurchaseUnit
                                    )
                                  : "—"
                              }
                            />

                            <DetailValue
                              label="Expiry date"
                              value={
                                item.expiryDate
                                  ? formatReceiptDate(item.expiryDate)
                                  : "Not applicable"
                              }
                            />

                            <DetailValue
                              label="Product purchase total"
                              value={formatCurrency(lineTotal)}
                            />
                          </div>
                        </>
                      )}

                      {/* INITIAL SELLING PRICES */}

                      {!isRequestOnly && initialPrices.length > 0 && (
                        <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
                          <p className="mb-3 text-xs font-semibold text-gray-700 dark:text-gray-300">
                            {canManagePrices
                              ? "Selling price comparison"
                              : "Initial selling prices (at receipt)"}
                          </p>

                          {canManagePrices ? (
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[420px] text-left text-xs">
                                <thead>
                                  <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-700 dark:text-gray-400">
                                    <th className="py-2 pr-3 font-medium">
                                      Unit
                                    </th>

                                    <th className="px-3 py-2 font-medium">
                                      Initial price
                                    </th>

                                    <th className="py-2 pl-3 font-medium">
                                      Current price
                                    </th>
                                  </tr>
                                </thead>

                                <tbody>
                                  {initialPrices.map(
                                    (price, priceIndex) => {
                                      const currentPrice =
                                        currentPriceMap.get(
                                          price.productUnitId
                                        );

                                      const initialValue = Number(
                                        price.sellingPrice
                                      );

                                      const currentValue =
                                        currentPrice
                                          ? Number(
                                              currentPrice.sellingPrice
                                            )
                                          : null;

                                      const priceChanged =
                                        currentValue !== null &&
                                        Number.isFinite(initialValue) &&
                                        currentValue !== initialValue;

                                      return (
                                        <tr
                                          key={
                                            price.id ||
                                            price.productUnitId ||
                                            priceIndex
                                          }
                                          className="border-b border-gray-100 last:border-0 dark:border-gray-800"
                                        >
                                          <td className="py-3 pr-3 font-medium text-gray-900 dark:text-white">
                                            {price.productUnit?.name ||
                                              price.unitName ||
                                              "Unit"}
                                          </td>

                                          <td className="px-3 py-3 text-gray-600 dark:text-gray-300">
                                            {formatCurrency(
                                              price.sellingPrice
                                            )}
                                          </td>

                                          <td className="py-3 pl-3">
                                            {currentPrice ? (
                                              <span
                                                className={`font-semibold ${
                                                  priceChanged
                                                    ? "text-green-700 dark:text-green-400"
                                                    : "text-gray-700 dark:text-gray-300"
                                                }`}
                                              >
                                                {formatCurrency(
                                                  currentPrice.sellingPrice
                                                )}

                                                {priceChanged && (
                                                  <span className="ml-2 text-[10px] font-medium">
                                                    Updated
                                                  </span>
                                                )}
                                              </span>
                                            ) : (
                                              <span className="text-gray-400">
                                                Unavailable
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    }
                                  )}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {initialPrices.map(
                                (price, priceIndex) => (
                                  <span
                                    key={
                                      price.id ||
                                      price.productUnitId ||
                                      priceIndex
                                    }
                                    className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                  >
                                    {price.productUnit?.name ||
                                      price.unitName ||
                                      "Unit"}
                                    :{" "}
                                    <strong>
                                      {formatCurrency(
                                        price.sellingPrice
                                      )}
                                    </strong>
                                  </span>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* BATCH STATUS */}

                      {!isRequestOnly &&
                        receipt.status === "POSTED" &&
                        !batch?.id && (
                          <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
                            Batch information is unavailable for this receipt line.
                          </p>
                        )}

                      {!isRequestOnly &&
                        batch?.id &&
                        batch.status !== "ACTIVE" && (
                          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                            Selling prices cannot be changed because this batch is not active.
                          </p>
                        )}

                      {/* NOTES */}

                      {item.notes && (
                        <p className="mt-3 whitespace-pre-wrap text-xs text-gray-500 dark:text-gray-400">
                          <strong className="font-semibold text-gray-700 dark:text-gray-300">
                            Notes / specifications:
                          </strong>{" "}
                          {item.notes}
                        </p>
                      )}
                    </div>
                  );
                })}

                {items.length === 0 && (
                  <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                    No product lines found.
                  </p>
                )}
              </div>
            </section>

            {/* INVOICE FINANCIAL SUMMARY */}

            {hasInvoiceSummary && (
              <section className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
                  Supplier invoice summary
                </h3>

                <div className="space-y-2 text-sm">
                  <SummaryRow
                    label="Product purchase total"
                    value={receipt.productPurchaseTotal}
                  />

                  <SummaryRow
                    label="VAT"
                    value={receipt.vatAmount}
                  />

                  <SummaryRow
                    label="Transportation"
                    value={receipt.transportationCost}
                  />

                  <SummaryRow
                    label="Other charges"
                    value={receipt.otherCharges}
                  />

                  <SummaryRow
                    label="Discount"
                    value={receipt.discountAmount}
                    negative
                  />

                  <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900 dark:border-gray-700 dark:text-white">
                    <span>Invoice total</span>
                    <span>
                      {formatCurrency(receipt.invoiceTotal)}
                    </span>
                  </div>

                  <p className="pt-2 text-[11px] text-gray-400">
                    VAT, transportation, other charges and discounts
                    are tracked separately. They do not change product
                    purchase cost or profit.
                  </p>
                </div>
              </section>
            )}

            {/* POSTED DATE */}

            {receipt.postedAt && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Posted on {formatReceiptDate(receipt.postedAt)}
              </p>
            )}
          </div>

          {/* FOOTER ACTIONS */}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-white px-5 py-4 sm:flex-row sm:flex-wrap sm:justify-end dark:border-gray-800 dark:bg-gray-900">
            {/* DELETE DRAFT REQUEST */}

            {canEdit && isRequestOnly && canManagePrices && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 size={16} />
                Delete request
              </button>
            )}

            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Close
              </button>
            </Dialog.Close>

            {/* DOWNLOAD REQUEST */}

            {isRequestOnly && (
              <button
                type="button"
                onClick={() => onDownloadRequest?.(receipt)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-50 dark:border-blue-900 dark:text-blue-300 dark:hover:bg-blue-950/40"
              >
                <Download size={16} />
                Download request
              </button>
            )}

            {/* EDIT REQUEST */}

            {canEdit && isRequestOnly && (
              <button
                type="button"
                onClick={() => onEdit?.(receipt, "request")}
                className="rounded-xl border border-green-200 px-4 py-2.5 text-sm font-semibold text-green-800 hover:bg-green-50 dark:border-green-900 dark:text-green-300 dark:hover:bg-green-950/40"
              >
                Edit request
              </button>
            )}

            {/* RECORD / UPDATE DELIVERY */}

            {canEdit && (
              <button
                type="button"
                onClick={() => onRecordDelivery?.(receipt)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Truck size={16} />
                {hasDeliveryData
                  ? "Update delivery"
                  : "Record delivery"}
              </button>
            )}

            {/* POST ONLY AFTER DELIVERY */}

            {canPost && !isRequestOnly && (
              <button
                type="button"
                onClick={() => onPost?.(receipt)}
                className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
              >
                Post receipt
              </button>
            )}
          </div>

          {/* DELETE CONFIRMATION */}

          {confirmDelete && (
            <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
              <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-request-title"
                aria-describedby="delete-request-description"
                className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400">
                  <Trash2 size={22} />
                </div>

                <h3
                  id="delete-request-title"
                  className="mt-4 text-lg font-bold text-gray-900 dark:text-white"
                >
                  Delete purchase request?
                </h3>

                <p
                  id="delete-request-description"
                  className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400"
                >
                  Are you sure you want to permanently delete purchase
                  request{" "}
                  <strong className="text-gray-900 dark:text-white">
                    {receipt.receiptNumber}
                  </strong>
                  ? This action cannot be undone.
                </p>

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDelete}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    {isDeleting ? "Deleting..." : "Yes, delete request"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function InfoCard({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
      <div className="mb-2 flex items-center gap-2 text-gray-400">
        {icon}
        <span className="text-xs">{label}</span>
      </div>

      <p className="break-words text-sm font-semibold text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}

function DetailValue({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}

function SummaryRow({ label, value, negative = false }) {
  return (
    <div className="flex justify-between gap-4 text-gray-600 dark:text-gray-400">
      <span>{label}</span>

      <span className="font-medium text-gray-900 dark:text-white">
        {negative ? "-" : ""}
        {formatCurrency(value)}
      </span>
    </div>
  );
}

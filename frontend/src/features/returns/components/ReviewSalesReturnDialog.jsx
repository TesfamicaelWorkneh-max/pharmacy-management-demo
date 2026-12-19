
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Package,
  X,
  XCircle,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import Select from "@/components/ui/Select";

import {
  useApproveSaleReturn,
  useRejectSaleReturn,
  useSaleReturn,
} from "../hooks/useReturns";

const DISPOSITIONS = [
  { value: "RESTOCK", label: "Restock inventory" },
  { value: "QUARANTINE", label: "Quarantine stock" },
  { value: "WRITE_OFF", label: "Write off / Dispose" },
];

export default function ReviewSalesReturnDialog({
  saleReturn,
  open,
  onClose,
}) {
  const [reviewNotes, setReviewNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [items, setItems] = useState([]);

  const approveMutation = useApproveSaleReturn();
  const rejectMutation = useRejectSaleReturn();

  const detailQuery = useSaleReturn(
    open ? saleReturn?.id : null
  );

  const detailData = detailQuery.data?.data;

  const detailedReturn =
    detailData?.saleReturn ??
    detailData?.return ??
    detailData;

  const reviewReturn = useMemo(() => {
    if (!saleReturn) return null;

    return {
      ...saleReturn,
      ...(detailedReturn &&
      typeof detailedReturn === "object"
        ? detailedReturn
        : {}),
    };
  }, [saleReturn, detailedReturn]);

  const returnItems = Array.isArray(reviewReturn?.items)
    ? reviewReturn.items
    : [];

  const isPending =
    approveMutation.isPending ||
    rejectMutation.isPending;

  const isLoadingItems =
    open &&
    Boolean(saleReturn?.id) &&
    detailQuery.isLoading &&
    returnItems.length === 0;

  useEffect(() => {
    if (!open || !saleReturn?.id) return;

    setReviewNotes("");
    setRejectReason("");
    setItems([]);
  }, [open, saleReturn?.id]);

  useEffect(() => {
    if (!open || returnItems.length === 0) return;

    setItems(
      returnItems.map((item) => ({
        returnItemId: item.id,
        approvedQuantity: String(
          item.requestedBaseQuantity ??
            item.requestedQuantity ??
            0
        ),
        disposition: "WRITE_OFF",
      }))
    );
  }, [open, saleReturn?.id, returnItems]);

  const updateItem = (returnItemId, changes) => {
    setItems((previous) =>
      previous.map((item) =>
        item.returnItemId === returnItemId
          ? { ...item, ...changes }
          : item
      )
    );
  };

  const handleApprove = async (event) => {
    event.preventDefault();

    if (isLoadingItems || returnItems.length === 0) {
      toast.error("Return items are not available yet.");
      return;
    }

    if (items.length !== returnItems.length) {
      toast.error("Please wait until all return items are loaded.");
      return;
    }

    const invalidItem = items.find((item) => {
      const returnItem = returnItems.find(
        (line) => line.id === item.returnItemId
      );

      const quantity = Number(item.approvedQuantity);

      const maxQuantity = Number(
        returnItem?.requestedBaseQuantity ??
          returnItem?.requestedQuantity ??
          0
      );

      return (
        !Number.isFinite(quantity) ||
        quantity < 0 ||
        quantity > maxQuantity
      );
    });

    if (invalidItem) {
      toast.error("Check the approved quantities.");
      return;
    }

    try {
      await approveMutation.mutateAsync({
        returnId: saleReturn.id,
        payload: {
          reviewNotes: reviewNotes.trim() || undefined,
          items: items.map((item) => {
            const quantity = Number(item.approvedQuantity);

            return {
              returnItemId: item.returnItemId,
              approvedQuantity: item.approvedQuantity,
              ...(quantity > 0
                ? { disposition: item.disposition }
                : {}),
            };
          }),
        },
      });

      toast.success("Sales return approved.");
      onClose();
    } catch (error) {
      toast.error(
        error?.message || "Failed to approve return."
      );
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error("Enter a rejection reason.");
      return;
    }

    try {
      await rejectMutation.mutateAsync({
        returnId: saleReturn.id,
        payload: {
          reason: rejectReason.trim(),
        },
      });

      toast.success("Sales return rejected.");
      onClose();
    } catch (error) {
      toast.error(
        error?.message || "Failed to reject return."
      );
    }
  };

  if (!open || !saleReturn) return null;

  const totalApproved = items.reduce(
    (sum, item) =>
      sum + Number(item.approvedQuantity || 0),
    0
  );

  const totalRequested = returnItems.reduce(
    (sum, item) =>
      sum +
      Number(
        item.requestedBaseQuantity ??
          item.requestedQuantity ??
          0
      ),
    0
  );

  const fullyApproved =
    totalRequested > 0 &&
    totalApproved === totalRequested;

  const panel =
    "rounded-xl border border-slate-800 bg-[#111c2e]";

  const mutedText = "text-slate-400";

  const inputClass =
    "h-10 w-full rounded-lg border border-slate-700 bg-[#0c1626] px-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#101a2a] shadow-2xl">

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-800 bg-[#101a2a] px-5 py-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
              <ClipboardCheck size={23} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-white sm:text-xl">
                  Review Sales Return
                </h2>

                <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">
                  Pending Review
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                {saleReturn.returnNumber}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <form
          onSubmit={handleApprove}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-6 overflow-y-auto bg-[#101a2a] p-5 sm:p-8">

            {/* Summary */}
            <section className="grid gap-4 md:grid-cols-3">
              <div className={`${panel} p-5`}>
                <div className={`flex items-center gap-2 text-sm ${mutedText}`}>
                  <ClipboardCheck size={16} />
                  Return Items
                </div>

                <p className="mt-4 text-2xl font-bold text-white">
                  {isLoadingItems ? "—" : returnItems.length}
                </p>
              </div>

              <div className={`${panel} p-5`}>
                <div className={`flex items-center gap-2 text-sm ${mutedText}`}>
                  <Package size={16} />
                  Approved Quantity
                </div>

                <p className="mt-4 text-2xl font-bold text-white">
                  {totalApproved.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Out of {totalRequested.toLocaleString()} requested
                </p>
              </div>

              <div className={`${panel} p-5`}>
                <div className={`flex items-center gap-2 text-sm ${mutedText}`}>
                  <ShieldCheck size={16} />
                  Review Progress
                </div>

                <p className="mt-4 text-lg font-bold text-white">
                  {fullyApproved
                    ? "Fully approved"
                    : totalApproved > 0
                      ? "Partially approved"
                      : "Awaiting decision"}
                </p>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{
                      width: `${
                        totalRequested > 0
                          ? Math.min(
                              100,
                              (totalApproved / totalRequested) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </section>

            {/* Products */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Package size={19} className="text-slate-300" />
                    <h3 className="text-base font-bold text-white">
                      Returned Products
                    </h3>
                  </div>

                  <p className="mt-1 text-sm text-slate-400">
                    Review product condition, quantity and inventory disposition.
                  </p>
                </div>

                <span className="shrink-0 text-xs text-slate-400">
                  {returnItems.length} product line(s)
                </span>
              </div>

              {isLoadingItems && (
                <div className={`${panel} flex items-center justify-center gap-3 p-10 text-sm text-slate-400`}>
                  <Loader2 size={18} className="animate-spin" />
                  Loading return items...
                </div>
              )}

              {!isLoadingItems &&
                detailQuery.isError &&
                returnItems.length === 0 && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-400">
                    Failed to load return details.

                    <button
                      type="button"
                      onClick={() => detailQuery.refetch()}
                      className="ml-2 font-semibold underline"
                    >
                      Try again
                    </button>
                  </div>
                )}

              {!isLoadingItems &&
                !detailQuery.isError &&
                returnItems.length === 0 && (
                  <div className={`${panel} p-8 text-center text-sm text-slate-400`}>
                    No return items were found.
                  </div>
                )}

              <div className="space-y-3">
                {items.map((item, index) => {
                  const returnItem = returnItems.find(
                    (line) => line.id === item.returnItemId
                  );

                  const requestedQuantity = Number(
                    returnItem?.requestedBaseQuantity ??
                      returnItem?.requestedQuantity ??
                      0
                  );

                  const approvedQuantity = Number(
                    item.approvedQuantity || 0
                  );

                  const productName =
                    returnItem?.product?.name ||
                    returnItem?.productName ||
                    returnItem?.productNameSnapshot ||
                    returnItem?.saleItem?.productNameSnapshot ||
                    "Returned product";

                  const sku =
                    returnItem?.product?.sku ||
                    returnItem?.sku ||
                    returnItem?.skuSnapshot ||
                    returnItem?.saleItem?.skuSnapshot;

                  const unitName =
                    returnItem?.unitName ||
                    returnItem?.saleItem?.unitNameSnapshot ||
                    "Units";

                  const condition =
                    returnItem?.itemCondition?.replaceAll("_", " ") ||
                    "Unavailable";

                  return (
                    <div
                      key={item.returnItemId}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-[#111c2e]"
                    >
                      {/* Product heading */}
                      <div className="flex items-start gap-3 border-b border-slate-800 px-4 py-4 sm:px-5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                          <Package size={20} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-white">
                              {productName}
                            </h4>

                            <span className="text-xs text-slate-500">
                              #{index + 1}
                            </span>
                          </div>

                          {sku && (
                            <p className="mt-1 font-mono text-xs text-slate-400">
                              SKU: {sku}
                            </p>
                          )}

                          <div className="mt-2 flex flex-wrap gap-2">
                            <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
                              Requested: {requestedQuantity} {unitName}
                            </span>

                            <span className="rounded-md bg-amber-500/10 px-2.5 py-1 text-xs font-medium capitalize text-amber-400">
                              {condition}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Decision fields */}
                      <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-slate-300">
                            Approved Quantity
                          </label>

                          <input
                            type="number"
                            min="0"
                            max={requestedQuantity}
                            step="0.001"
                            value={item.approvedQuantity}
                            onChange={(event) =>
                              updateItem(item.returnItemId, {
                                approvedQuantity: event.target.value,
                              })
                            }
                            className={inputClass}
                          />

                          <p className="text-xs text-slate-500">
                            Maximum: {requestedQuantity} {unitName}
                          </p>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-slate-300">
                            Inventory Disposition
                          </label>

                          <Select
                            options={DISPOSITIONS}
                            value={
                              DISPOSITIONS.find(
                                (option) =>
                                  option.value === item.disposition
                              ) || DISPOSITIONS[2]
                            }
                            onChange={(option) =>
                              updateItem(item.returnItemId, {
                                disposition:
                                  option?.value || "WRITE_OFF",
                              })
                            }
                            isDisabled={approvedQuantity <= 0}
                            isSearchable={false}
                            className="text-sm"
                          />

                          <p className="text-xs text-slate-500">
                            Choose how approved stock will be handled.
                          </p>
                        </div>
                      </div>

                      {approvedQuantity < requestedQuantity && (
                        <div className="flex items-center gap-2 border-t border-slate-800 bg-amber-500/5 px-4 py-3 text-xs text-amber-400">
                          <AlertTriangle size={15} />

                          {approvedQuantity === 0
                            ? "No quantity will be approved."
                            : `${requestedQuantity - approvedQuantity} ${unitName} will remain unapproved.`}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Notes */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare size={18} className="text-slate-300" />
                <h3 className="text-base font-bold text-white">
                  Review Information
                </h3>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className={`${panel} p-4`}>
                  <label className="mb-2 block text-sm font-semibold text-slate-200">
                    Review Notes
                  </label>

                  <textarea
                    rows={4}
                    value={reviewNotes}
                    onChange={(event) =>
                      setReviewNotes(event.target.value)
                    }
                    className="w-full resize-y rounded-lg border border-slate-700 bg-[#0c1626] p-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-blue-500"
                    placeholder="Add inspection notes..."
                  />
                </div>

                <div className={`${panel} p-4`}>
                  <label className="mb-2 block text-sm font-semibold text-red-400">
                    Rejection Reason
                  </label>

                  <textarea
                    rows={4}
                    value={rejectReason}
                    onChange={(event) =>
                      setRejectReason(event.target.value)
                    }
                    className="w-full resize-y rounded-lg border border-slate-700 bg-[#0c1626] p-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-red-500"
                    placeholder="Reason for rejecting the entire return..."
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-800 bg-[#101a2a] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck size={16} />
              Manager review action
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              >
                <X size={16} />
                Cancel
              </button>

              <button
                type="button"
                onClick={handleReject}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-5 text-sm font-medium text-red-400 transition hover:bg-red-500/15 disabled:opacity-50"
              >
                {rejectMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <XCircle size={16} />
                )}
                Reject Return
              </button>

              <button
                type="submit"
                disabled={
                  isPending ||
                  isLoadingItems ||
                  items.length === 0 ||
                  items.length !== returnItems.length
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {approveMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={16} />
                )}

                {approveMutation.isPending
                  ? "Approving..."
                  : "Approve Return"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

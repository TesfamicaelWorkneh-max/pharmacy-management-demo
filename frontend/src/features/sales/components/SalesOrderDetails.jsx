
"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  Package,
  Send,
  User,
  UserRoundCheck,
  RotateCcw,
  Ban,
  Save,
  ShoppingCart,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  useSalesOrder,
  useSubmitSalesOrder,
  useClaimSalesOrder,
  useReturnSalesOrderToSeller,
  useCancelSalesOrder,
  useUpdateSalesOrderNotes,
} from "@/features/sales/hooks/useSales";

import { OrderStatusBadge } from "./SalesOrderList";
import SalesOrderItems from "./SalesOrderItems";
import CheckoutManagement from "./CheckoutManagement";

// ==================================================
// HELPERS
// ==================================================

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Addis_Ababa",
  }).format(parsedDate);
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

function getOrderFromResponse(response) {
  return (
    response?.data?.order ??
    response?.order ??
    response?.data ??
    response ??
    null
  );
}

// --------------------------------------------------
// ITEM SNAPSHOT HELPERS
// --------------------------------------------------

function getItemSnapshot(item) {
  return {
    productName:
      item.productNameSnapshot ||
      item.product?.name ||
      "Unknown product",

    sku:
      item.skuSnapshot ||
      item.product?.sku ||
      "—",

    unitName:
      item.unitNameSnapshot ||
      item.productUnit?.name ||
      "—",

    unitAbbreviation:
      item.unitAbbreviationSnapshot ||
      item.productUnit?.abbreviation ||
      "—",

    quantity: item.quantity ?? "—",
  };
}

// ==================================================
// CONFIRMATION DIALOG
// ==================================================

function ConfirmActionDialog({
  title,
  message,
  confirmText,
  danger = false,
  loading,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl dark:bg-gray-900">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {title}
        </h3>

        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {message}
        </p>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300"
          >
            Go back
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
              danger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}

            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function SalesOrderDetails({
  orderId,
  user,
  onClose,
}) {
  const role = user?.role;
  const userId = user?.id;

  // ------------------------------------------------
  // LOCAL STATE
  // ------------------------------------------------

  const [sellerNotes, setSellerNotes] = useState("");
  const [cashierNotes, setCashierNotes] = useState("");

  const [returnReason, setReturnReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");

  const [actionError, setActionError] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // ------------------------------------------------
  // ORDER QUERY
  // ------------------------------------------------

  const {
    data: orderResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useSalesOrder(orderId);

  const order = getOrderFromResponse(orderResponse);

  // ------------------------------------------------
  // MUTATIONS
  // ------------------------------------------------

  const submitMutation = useSubmitSalesOrder();
  const claimMutation = useClaimSalesOrder();
  const returnMutation = useReturnSalesOrderToSeller();
  const cancelMutation = useCancelSalesOrder();
  const notesMutation = useUpdateSalesOrderNotes();

  const isSubmitting = submitMutation.isPending;
  const isClaiming = claimMutation.isPending;
  const isReturning = returnMutation.isPending;
  const isCancelling = cancelMutation.isPending;
  const isSavingNotes = notesMutation.isPending;

  const isBusy =
    isSubmitting ||
    isClaiming ||
    isReturning ||
    isCancelling ||
    isSavingNotes;

  // ------------------------------------------------
  // ROLE CHECKS
  // ------------------------------------------------

  const isSeller = role === "SELLER";
  const isCashier = role === "CASHIER";
  const isManager = role === "MANAGER";

  const isOwnOrder =
    order?.sellerId === userId ||
    order?.seller?.id === userId;

  const isAssignedCashier =
    order?.cashierId === userId ||
    order?.cashier?.id === userId;

  // ------------------------------------------------
  // PERMISSIONS
  // ------------------------------------------------

  const canEditSellerOrder =
    isSeller &&
    isOwnOrder &&
    ["DRAFT", "RETURNED_TO_SELLER"].includes(order?.status);

  const canSubmit =
    canEditSellerOrder &&
    (order?.items?.length ?? 0) > 0;

  const canClaim =
    isCashier &&
    order?.status === "SUBMITTED";

  const canReturn =
    isCashier &&
    isAssignedCashier &&
    order?.status === "IN_REVIEW";

  const canCheckout =
    isCashier &&
    isAssignedCashier &&
    order?.status === "IN_REVIEW";

  const canCancel =
    order &&
    order.status !== "CANCELLED" &&
    order.status !== "CONVERTED_TO_SALE" &&
    (
      isManager ||
      (
        isSeller &&
        isOwnOrder &&
        ["DRAFT", "RETURNED_TO_SELLER"].includes(order.status)
      ) ||
      (
        isCashier &&
        isAssignedCashier &&
        order.status === "IN_REVIEW"
      )
    );

  const canEditSellerNotes =
    isSeller &&
    isOwnOrder &&
    ["DRAFT", "RETURNED_TO_SELLER"].includes(order?.status);

  const canEditCashierNotes =
    isCashier &&
    isAssignedCashier &&
    order?.status === "IN_REVIEW";

  // ------------------------------------------------
  // SYNC NOTES WITH ORDER
  // ------------------------------------------------

  useEffect(() => {
    if (!order) return;

    setSellerNotes(order.sellerNotes ?? "");
    setCashierNotes(order.cashierNotes ?? "");
  }, [
    order?.id,
    order?.sellerNotes,
    order?.cashierNotes,
  ]);

  // ==================================================
  // ORDER ACTIONS
  // ==================================================

  const runAction = async (action) => {
    setActionError("");

    try {
      switch (action) {
        case "submit": {
          await submitMutation.mutateAsync(orderId);

          toast.success("Sales order submitted successfully.");

          break;
        }

        case "claim": {
          await claimMutation.mutateAsync(orderId);

          toast.success("Sales order claimed successfully.");

          break;
        }

        case "return": {
          if (returnReason.trim().length < 3) {
            setActionError(
              "Enter a return reason of at least 3 characters."
            );

            return;
          }

          await returnMutation.mutateAsync({
            orderId,
            payload: {
              reason: returnReason.trim(),
            },
          });

          toast.success("Order returned to the seller.");

          setReturnReason("");

          break;
        }

        case "cancel": {
          if (cancelReason.trim().length < 3) {
            setActionError(
              "Enter a cancellation reason of at least 3 characters."
            );

            return;
          }

          await cancelMutation.mutateAsync({
            orderId,
            payload: {
              reason: cancelReason.trim(),
            },
          });

          toast.success("Sales order cancelled.");

          setCancelReason("");

          break;
        }

        default:
          return;
      }

      setConfirmAction(null);
    } catch (error) {
      const message = getErrorMessage(error);

      setActionError(message);

      toast.error(message);
    }
  };

  // ==================================================
  // SAVE NOTES
  // ==================================================

  const handleSaveNotes = async () => {
    const payload = {};

    if (canEditSellerNotes) {
      payload.sellerNotes = sellerNotes.trim() || null;
    }

    if (canEditCashierNotes) {
      payload.cashierNotes = cashierNotes.trim() || null;
    }

    if (!Object.keys(payload).length) return;

    setActionError("");

    try {
      await notesMutation.mutateAsync({
        orderId,
        payload,
      });

      toast.success("Order notes saved.");
    } catch (error) {
      const message = getErrorMessage(error);

      setActionError(message);

      toast.error(message);
    }
  };

  // ==================================================
  // CHECKOUT COMPLETED
  // ==================================================

  const handleSaleCompleted = async () => {
    setIsCheckoutOpen(false);

    await refetch();
  };

  // ==================================================
  // LOADING
  // ==================================================

  if (isLoading) {
    return (
      <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin" />

        Loading order details...
      </div>
    );
  }

  // ==================================================
  // ERROR
  // ==================================================

  if (isError || !order) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-gray-100"
        >
          <ArrowLeft className="h-4 w-4" />

          Back
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30">
          <p className="text-sm text-red-700 dark:text-red-300">
            {getErrorMessage(error)}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700 dark:text-red-300"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // ==================================================
  // NORMALIZED ITEMS
  // ==================================================

  const items = order.items ?? [];

  // ==================================================
  // UI
  // ==================================================

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-gray-100"
          >
            <ArrowLeft className="h-4 w-4" />

            Back to orders
          </button>

          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            {order.orderNumber}
          </h2>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />

            {isFetching && (
              <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            )}
          </div>

          <p className="mt-2 text-sm text-gray-500">
            Created {formatDate(order.createdAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="self-start rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Close
        </button>
      </div>

      {/* ORDER INFO */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

        <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <User className="h-4 w-4" />

            Seller
          </div>

          <p className="mt-2 font-medium text-gray-900 dark:text-gray-100">
            {order.seller?.username ?? "—"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <UserRoundCheck className="h-4 w-4" />

            Cashier
          </div>

          <p className="mt-2 font-medium text-gray-900 dark:text-gray-100">
            {order.cashier?.username ?? "Not assigned"}
          </p>

          {order.claimedAt && (
            <p className="mt-1 text-xs text-gray-500">
              Claimed {formatDate(order.claimedAt)}
            </p>
          )}
        </div>
      </div>

      {/* ORDER ITEMS */}

      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <Package className="h-4 w-4 text-blue-600" />

          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
            Order items
          </h3>

          <span className="ml-auto text-xs text-gray-500">
            {items.length} {items.length === 1 ? "item" : "items"}
          </span>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {items.map((item) => {
            const snapshot = getItemSnapshot(item);

            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {snapshot.productName}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    SKU: {snapshot.sku}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Unit: {snapshot.unitName} ({snapshot.unitAbbreviation})
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {snapshot.quantity}
                  </p>

                  <p className="text-xs text-gray-500">
                    Quantity
                  </p>
                </div>
              </div>
            );
          })}

          {items.length === 0 && (
            <p className="p-4 text-sm text-gray-500">
              No items found.
            </p>
          )}
        </div>
      </div>

      {/* SELLER / CASHIER NOTES */}

      {(canEditSellerNotes ||
        canEditCashierNotes ||
        order.sellerNotes ||
        order.cashierNotes) && (
        <div className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">

          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-blue-600" />

            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              Order notes
            </h3>
          </div>

          {(canEditSellerNotes || order.sellerNotes) && (
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Seller notes
              </label>

              {canEditSellerNotes ? (
                <textarea
                  rows={3}
                  maxLength={500}
                  value={sellerNotes}
                  disabled={isBusy}
                  onChange={(event) =>
                    setSellerNotes(event.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                />
              ) : (
                <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {order.sellerNotes || "No seller notes."}
                </p>
              )}
            </div>
          )}

          {(canEditCashierNotes || order.cashierNotes) && (
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Cashier notes
              </label>

              {canEditCashierNotes ? (
                <textarea
                  rows={3}
                  maxLength={500}
                  value={cashierNotes}
                  disabled={isBusy}
                  onChange={(event) =>
                    setCashierNotes(event.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                />
              ) : (
                <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {order.cashierNotes || "No cashier notes."}
                </p>
              )}
            </div>
          )}

          {(canEditSellerNotes || canEditCashierNotes) && (
            <button
              type="button"
              onClick={handleSaveNotes}
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {isSavingNotes ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}

              Save notes
            </button>
          )}
        </div>
      )}

      {/* RETURN ORDER TO SELLER */}

      {canReturn && (
        <div className="space-y-3 rounded-xl border border-orange-200 bg-orange-50/50 p-4 dark:border-orange-900 dark:bg-orange-950/20">

          <h3 className="font-semibold text-orange-800 dark:text-orange-300">
            Return order to seller
          </h3>

          <p className="text-sm text-gray-600 dark:text-gray-400">
            The seller will be able to edit this order and submit it again.
          </p>

          <textarea
            rows={2}
            value={returnReason}
            disabled={isBusy}
            onChange={(event) =>
              setReturnReason(event.target.value)
            }
            maxLength={500}
            placeholder="Reason for returning this order..."
            className="w-full rounded-lg border border-orange-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 dark:border-orange-900 dark:bg-gray-900 dark:text-gray-100"
          />

          <button
            type="button"
            onClick={() => runAction("return")}
            disabled={isBusy || returnReason.trim().length < 3}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {isReturning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}

            Return to seller
          </button>
        </div>
      )}

      {/* CANCEL ORDER */}

      {canCancel && (
        <div className="space-y-3 rounded-xl border border-red-200 p-4 dark:border-red-900">

          <h3 className="font-semibold text-red-700 dark:text-red-300">
            Cancel order
          </h3>

          <p className="text-sm text-gray-500">
            This order will be cancelled and cannot continue through checkout.
          </p>

          <textarea
            rows={2}
            value={cancelReason}
            disabled={isBusy}
            onChange={(event) =>
              setCancelReason(event.target.value)
            }
            maxLength={500}
            placeholder="Reason for cancellation..."
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />

          <button
            type="button"
            onClick={() =>
              setConfirmAction({
                type: "cancel",
                title: "Cancel sales order?",
                message: "Are you sure you want to cancel this order?",
                confirmText: "Cancel order",
                danger: true,
              })
            }
            disabled={isBusy || cancelReason.trim().length < 3}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            <Ban className="h-4 w-4" />

            Cancel order
          </button>
        </div>
      )}

      {/* ORDER ACTIONS */}

      <div className="flex flex-wrap gap-3 border-t border-gray-200 pt-4 dark:border-gray-800">

        {canSubmit && (
          <button
            type="button"
            onClick={() =>
              setConfirmAction({
                type: "submit",
                title: "Submit sales order?",
                message: "The order will be sent to the cashier queue for review.",
                confirmText: "Submit order",
              })
            }
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />

            Submit order
          </button>
        )}

        {canClaim && (
          <button
            type="button"
            onClick={() =>
              setConfirmAction({
                type: "claim",
                title: "Claim sales order?",
                message: "This order will be assigned to you for review and checkout.",
                confirmText: "Claim order",
              })
            }
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <UserRoundCheck className="h-4 w-4" />

            Claim order
          </button>
        )}

        {canCheckout && (
          <button
            type="button"
            onClick={() => setIsCheckoutOpen(true)}
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            <ShoppingCart className="h-4 w-4" />

            Open checkout
          </button>
        )}

        {order.status === "CONVERTED_TO_SALE" && (
          <div className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-sm font-medium text-green-700 dark:bg-green-950/30 dark:text-green-300">
            <CheckCircle2 className="h-4 w-4" />

            Sale completed
          </div>
        )}

        {order.status === "CANCELLED" && (
          <div className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 dark:bg-red-950/30 dark:text-red-300">
            <Ban className="h-4 w-4" />

            Order cancelled
          </div>
        )}
      </div>

      {/* ORDER HISTORY */}

      {order.events?.length > 0 && (
        <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">

          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-600" />

            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              Order history
            </h3>
          </div>

          <div className="space-y-4">
            {order.events.map((event) => (
              <div
                key={event.id}
                className="flex gap-3"
              >
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />

                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {(event.eventType ?? event.type ?? "")
                      .replaceAll("_", " ")}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {event.actor?.username ?? "System"}
                    {" · "}
                    {formatDate(event.createdAt)}
                  </p>

                  {event.reason && (
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      {event.reason}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SALES ORDER ITEM EDITOR */}

      {canEditSellerOrder && (
        <SalesOrderItems
          order={order}
          user={user}
        />
      )}

      {/* ERRORS */}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

          {actionError}
        </div>
      )}

      {/* CONFIRMATION DIALOG */}

      {confirmAction && (
        <ConfirmActionDialog
          {...confirmAction}
          loading={isBusy}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => runAction(confirmAction.type)}
        />
      )}

      {/* CHECKOUT MODAL */}

      {isCheckoutOpen && canCheckout && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-6">

          <div className="relative my-auto max-h-[95vh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6 dark:bg-gray-950">

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-100 dark:border-gray-800 dark:hover:bg-gray-800"
              aria-label="Close checkout"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5 pr-12">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                Checkout
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Order {order.orderNumber}
              </p>
            </div>

            <CheckoutManagement
              order={order}
              user={user}
              onClose={() => setIsCheckoutOpen(false)}
              onSaleCompleted={handleSaleCompleted}
            />
          </div>
        </div>
      )}
    </div>
  );
}

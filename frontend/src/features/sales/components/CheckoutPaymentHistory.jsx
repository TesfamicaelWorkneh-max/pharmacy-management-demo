
"use client";

import { useState } from "react";
import {
  Check,
  Loader2,
  X,
  Ban,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

import {
  useConfirmPayment,
  useFailPayment,
  useVoidPayment,
} from "@/features/sales/hooks/useSales";

const formatMoney = (value) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
  }).format(Number(value ?? 0));

const STATUS_STYLES = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  VOIDED: "bg-gray-100 text-gray-700",
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Payment action failed.";

export default function CheckoutPaymentHistory({
  orderId,
  payments = [],
}) {
  const [reasonByPayment, setReasonByPayment] = useState({});
  const [errorMessage, setErrorMessage] = useState("");

  const confirmMutation = useConfirmPayment();
  const failMutation = useFailPayment();
  const voidMutation = useVoidPayment();

  const busy =
    confirmMutation.isPending ||
    failMutation.isPending ||
    voidMutation.isPending;

  const runAction = async (payment, action) => {
    setErrorMessage("");

    try {
      if (action === "confirm") {
        await confirmMutation.mutateAsync({
          orderId,
          paymentId: payment.id,
        });

        toast.success("Payment confirmed.");
      }

      if (action === "fail") {
        const reason = reasonByPayment[payment.id]?.trim();

        if (!reason || reason.length < 3) {
          setErrorMessage("Enter a reason of at least 3 characters.");
          return;
        }

        await failMutation.mutateAsync({
          orderId,
          paymentId: payment.id,
          payload: { reason },
        });

        toast.success("Payment marked as failed.");
      }

      if (action === "void") {
        const reason = reasonByPayment[payment.id]?.trim();

        if (!reason || reason.length < 3) {
          setErrorMessage("Enter a reason of at least 3 characters.");
          return;
        }

        await voidMutation.mutateAsync({
          orderId,
          paymentId: payment.id,
          payload: { reason },
        });

        toast.success("Payment voided.");
      }
    } catch (error) {
      const message = getErrorMessage(error);
      setErrorMessage(message);
      toast.error(message);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-blue-600" />

        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          Payment history
        </h3>
      </div>

      {payments.length === 0 && (
        <p className="text-sm text-gray-500">
          No payments have been recorded yet.
        </p>
      )}

      {payments.map((payment) => {
        const statusClass =
          STATUS_STYLES[payment.status] ??
          "bg-gray-100 text-gray-700";

        const canConfirm = payment.status === "PENDING";
        const canFail = payment.status === "PENDING";
        const canVoid = ["PENDING", "FAILED"].includes(payment.status);

        return (
          <div
            key={payment.id}
            className="space-y-3 rounded-lg border border-gray-100 p-3 dark:border-gray-800"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100">
                  {payment.method}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  {formatMoney(payment.amount)}
                </p>

                {payment.referenceNumber && (
                  <p className="mt-1 text-xs text-gray-500">
                    Ref: {payment.referenceNumber}
                  </p>
                )}

                {payment.notes && (
                  <p className="mt-1 text-xs text-gray-500">
                    {payment.notes}
                  </p>
                )}
              </div>

              <span
                className={`inline-flex self-start rounded-full px-2.5 py-1 text-xs font-medium ${statusClass}`}
              >
                {payment.status}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs text-gray-500 sm:grid-cols-2">
              <p>Recorded by: {payment.recordedBy?.username ?? "—"}</p>
              <p>Confirmed by: {payment.confirmedBy?.username ?? "—"}</p>
            </div>

            {(canFail || canVoid) && (
              <input
                value={reasonByPayment[payment.id] ?? ""}
                onChange={(event) =>
                  setReasonByPayment((current) => ({
                    ...current,
                    [payment.id]: event.target.value,
                  }))
                }
                maxLength={500}
                placeholder="Reason required for fail/void actions"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
            )}

            <div className="flex flex-wrap gap-2">
              {canConfirm && (
                <button
                  type="button"
                  onClick={() => runAction(payment, "confirm")}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {confirmMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Confirm
                </button>
              )}

              {canFail && (
                <button
                  type="button"
                  onClick={() => runAction(payment, "fail")}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900"
                >
                  <X className="h-3.5 w-3.5" />
                  Mark failed
                </button>
              )}

              {canVoid && (
                <button
                  type="button"
                  onClick={() => runAction(payment, "void")}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Void
                </button>
              )}
            </div>
          </div>
        );
      })}

      {errorMessage && (
        <p className="text-sm text-red-600 dark:text-red-400">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

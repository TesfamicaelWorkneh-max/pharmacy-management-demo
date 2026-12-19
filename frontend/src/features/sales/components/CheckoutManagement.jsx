
"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";

import {
  useCheckoutQuote,
  usePaymentsForOrder,
  useFinalizeCheckout,
} from "@/features/sales/hooks/useSales";

import CheckoutQuote from "./CheckoutQuote";
import CheckoutPaymentForm from "./CheckoutPaymentForm";
import CheckoutPaymentHistory from "./CheckoutPaymentHistory";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Checkout action failed.";

const moneyToCents = (value) => {
  const amount = Number(value ?? 0);

  if (!Number.isFinite(amount)) return 0;

  return Math.round(amount * 100);
};

export default function CheckoutManagement({
  order,
  user,
  onClose,
  onSaleCompleted,
}) {
  const orderId = order?.id;

  const isAssignedCashier =
    user?.role === "CASHIER" &&
    order?.cashier?.id === user?.id &&
    order?.status === "IN_REVIEW";

  const {
    data: quoteResponse,
    isLoading: quoteLoading,
    isError: quoteError,
    error: quoteErrorObject,
    refetch: refetchQuote,
  } = useCheckoutQuote(orderId);

  const {
    data: paymentResponse,
    isLoading: paymentsLoading,
  } = usePaymentsForOrder(orderId);

  const finalizeMutation = useFinalizeCheckout();

  const quote =
    quoteResponse?.data?.quote ??
    quoteResponse?.quote ??
    quoteResponse?.data ??
    null;

  const payments =
    paymentResponse?.data?.payments ??
    paymentResponse?.payments ??
    [];

  const activePayments = payments.filter(
    (payment) =>
      ["PENDING", "CONFIRMED"].includes(payment.status) &&
      !payment.saleId
  );

  const pendingPayments = activePayments.filter(
    (payment) => payment.status === "PENDING"
  );

  const confirmedPayments = activePayments.filter(
    (payment) => payment.status === "CONFIRMED"
  );

  const confirmedCents = useMemo(
    () =>
      confirmedPayments.reduce(
        (total, payment) => total + moneyToCents(payment.amount),
        0
      ),
    [confirmedPayments]
  );

  const totalCents = moneyToCents(quote?.totalAmount);

  const outstandingCents = Math.max(
    0,
    totalCents - confirmedCents
  );

  const isFullyPaid =
    Boolean(quote) &&
    confirmedCents === totalCents &&
    totalCents > 0;

  const canFinalize =
    isAssignedCashier &&
    isFullyPaid &&
    pendingPayments.length === 0 &&
    !quoteLoading &&
    !paymentsLoading &&
    !finalizeMutation.isPending;

  const [finalizeError, setFinalizeError] = useState("");

  const handleFinalize = async () => {
    if (!canFinalize) return;

    setFinalizeError("");

    try {
      const result = await finalizeMutation.mutateAsync(orderId);

      toast.success("Sale completed successfully.");
      onSaleCompleted?.(result);
    } catch (error) {
      const message = getErrorMessage(error);
      setFinalizeError(message);
      toast.error(message);
    }
  };

  if (!isAssignedCashier) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
        Checkout is available only to the cashier assigned to this order while it is in review.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-gray-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-blue-600" />

            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              Checkout · {order.orderNumber}
            </h2>
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Review the quote, record and confirm payments, then finalize the sale.
          </p>
        </div>
      </div>

      {/* QUOTE */}

      <CheckoutQuote
        quote={quote}
        isLoading={quoteLoading}
        error={quoteError ? quoteErrorObject : null}
        onRetry={refetchQuote}
      />

      {/* PAYMENT TOTALS */}

      {quote && (
        <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Quote total</span>
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              {(totalCents / 100).toFixed(2)} ETB
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-gray-500">Confirmed payments</span>
            <span className="font-semibold text-green-600">
              {(confirmedCents / 100).toFixed(2)} ETB
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-3 dark:border-gray-800">
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              Outstanding
            </span>

            <span className="text-lg font-bold text-blue-600">
              {(outstandingCents / 100).toFixed(2)} ETB
            </span>
          </div>

          {pendingPayments.length > 0 && (
            <p className="mt-3 text-sm text-amber-600">
              There are {pendingPayments.length} pending payment(s). Confirm, fail, or void them before finalizing.
            </p>
          )}
        </div>
      )}

      {/* PAYMENTS */}

      <CheckoutPaymentForm
        orderId={orderId}
        quote={quote}
        outstandingAmount={outstandingCents / 100}
        hasPendingPayment={pendingPayments.length > 0}
      />

      {paymentsLoading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading payment history...
        </div>
      ) : (
        <CheckoutPaymentHistory
          orderId={orderId}
          payments={payments}
        />
      )}

      {/* FINALIZE */}

      <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          Finalize sale
        </h3>

        <p className="text-sm text-gray-500">
          Finalization deducts allocated stock, records the sale, links confirmed payments, and completes the sales order.
        </p>

        {!isFullyPaid && quote && (
          <p className="text-sm text-amber-600">
            Confirmed payments must exactly match the quote total.
          </p>
        )}

        <button
          type="button"
          onClick={handleFinalize}
          disabled={!canFinalize}
          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {finalizeMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          Finalize sale
        </button>

        {finalizeError && (
          <p className="text-sm text-red-600 dark:text-red-400">
            {finalizeError}
          </p>
        )}
      </div>
    </div>
  );
}

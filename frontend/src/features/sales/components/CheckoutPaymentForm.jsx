
"use client";

import { useState } from "react";
import { Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";

import Select from "@/components/ui/Select";
import { useCreatePayment } from "@/features/sales/hooks/useSales";

const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CBE", label: "CBE" },
  { value: "TELEBIRR", label: "Telebirr" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Could not record payment.";

export default function CheckoutPaymentForm({
  orderId,
  quote,
  outstandingAmount,
  hasPendingPayment,
}) {
  const [method, setMethod] = useState("CASH");
  const [amount, setAmount] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const createPaymentMutation = useCreatePayment();

  const isElectronic = method !== "CASH";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!quote?.quoteFingerprint) {
      setErrorMessage("A valid checkout quote is required.");
      return;
    }

    if (
      !/^\d{1,14}(\.\d{1,2})?$/.test(amount.trim()) ||
      Number(amount) <= 0
    ) {
      setErrorMessage("Enter a valid positive payment amount.");
      return;
    }

    if (isElectronic && !referenceNumber.trim()) {
      setErrorMessage("Enter the transaction reference number.");
      return;
    }

    if (Number(amount) > Number(outstandingAmount)) {
      setErrorMessage("Payment cannot exceed the outstanding amount.");
      return;
    }

    if (hasPendingPayment) {
      setErrorMessage(
        "Confirm, fail, or void the existing pending payment before adding another."
      );
      return;
    }

    try {
      await createPaymentMutation.mutateAsync({
        orderId,
        payload: {
          method,
          amount: amount.trim(),
          quoteFingerprint: quote.quoteFingerprint,
          referenceNumber: isElectronic
            ? referenceNumber.trim()
            : null,
          notes: notes.trim() || null,
        },
      });

      toast.success("Payment recorded as pending.");

      setAmount("");
      setReferenceNumber("");
      setNotes("");
    } catch (error) {
      const message = getErrorMessage(error);

      setErrorMessage(message);
      toast.error(message);
    }
  };

  const isSubmitting = createPaymentMutation.isPending;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
    >
      <div className="flex items-center gap-2">
        <Wallet className="h-4 w-4 text-blue-600" />

        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          Record payment
        </h3>
      </div>

      <p className="text-sm text-gray-500">
        Outstanding:{" "}
        <span className="font-semibold text-gray-900 dark:text-gray-100">
          {Number(outstandingAmount).toFixed(2)} ETB
        </span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* PAYMENT METHOD */}

        <div>
          <Select
            label="Payment method"
            options={METHODS}
            value={
              METHODS.find((item) => item.value === method) || null
            }
            onChange={(selected) => {
              setMethod(selected?.value || "CASH");
              setReferenceNumber("");
              setErrorMessage("");
            }}
            isDisabled={isSubmitting}
            isSearchable={false}
            isClearable={false}
            placeholder="Select payment method"
          />
        </div>

        {/* AMOUNT */}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Amount (ETB)
          </label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            disabled={isSubmitting}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            className={inputClass}
          />
        </div>

        {/* TRANSACTION REFERENCE */}

        {isElectronic && (
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Transaction reference
            </label>

            <input
              value={referenceNumber}
              maxLength={100}
              disabled={isSubmitting}
              onChange={(event) =>
                setReferenceNumber(event.target.value)
              }
              placeholder="Enter bank or mobile payment reference"
              className={inputClass}
            />
          </div>
        )}

        {/* NOTES */}

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Notes
          </label>

          <textarea
            rows={2}
            maxLength={500}
            value={notes}
            disabled={isSubmitting}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Optional payment notes"
            className={inputClass}
          />
        </div>
      </div>

      {errorMessage && (
        <p className="text-sm text-red-600 dark:text-red-400">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isSubmitting && (
          <Loader2 className="h-4 w-4 animate-spin" />
        )}

        Record payment
      </button>
    </form>
  );
}

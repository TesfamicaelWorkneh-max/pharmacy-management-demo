
"use client";

import { useState } from "react";
import {
  Banknote,
  CheckCircle2,
  Loader2,
  Receipt,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import Select from "@/components/ui/Select";

import { useRecordSaleReturnRefund } from "../hooks/useReturns";
import { formatCurrency } from "../utils/returns.utils";

const METHODS = [
  { value: "CASH", label: "Cash", description: "Physical cash payout" },
  { value: "CBE", label: "CBE", description: "Commercial Bank of Ethiopia" },
  { value: "TELEBIRR", label: "Telebirr", description: "Mobile money payout" },
  {
    value: "BANK_TRANSFER",
    label: "Bank Transfer",
    description: "Direct bank transaction",
  },
];

export default function RecordRefundDialog({
  saleReturn,
  open,
  onClose,
}) {
  const [method, setMethod] = useState("CASH");
  const [amount, setAmount] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useRecordSaleReturnRefund();

  if (!open || !saleReturn) return null;

  const electronic = method !== "CASH";

  const handleSubmit = async (event) => {
    event.preventDefault();

    const refundAmount = Number(amount);

    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      toast.error("Refund amount must be greater than zero.");
      return;
    }

    if (electronic && !referenceNumber.trim()) {
      toast.error("Payment reference is required.");
      return;
    }

    try {
      await mutation.mutateAsync({
        returnId: saleReturn.id,
        payload: {
          method,
          amount,
          referenceNumber: referenceNumber.trim() || undefined,
          notes: notes.trim() || undefined,
        },
      });

      toast.success("Customer refund payout recorded.");

      setAmount("");
      setReferenceNumber("");
      setNotes("");
      setMethod("CASH");

      onClose();
    } catch (error) {
      toast.error(error?.message || "Failed to record refund.");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-2 backdrop-blur-md sm:p-5">
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0f172a] text-slate-100 shadow-2xl shadow-black/40">
        {/* Header */}
        <div className="shrink-0 border-b border-slate-800 bg-[#111c30] px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-emerald-400">
                <Wallet size={23} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                    Record customer refund
                  </h2>

                  <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Approved return
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-400">
                  Record the actual payout made to the customer.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-semibold text-slate-200">
                    {saleReturn.returnNumber}
                  </span>
                  <span className="text-slate-500">
                    Refund payout
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={mutation.isPending}
              aria-label="Close refund dialog"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white disabled:opacity-50"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable content */}
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
            {/* Refund summary */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-700 bg-[#111c30] p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                  <Receipt size={16} />
                  Approved refund
                </div>

                <p className="mt-4 text-3xl font-bold tracking-tight tabular-nums text-white">
                  {formatCurrency(saleReturn.refundAmount)}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Total refund amount approved by the manager.
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-400">
                  <CheckCircle2 size={16} />
                  Payout information
                </div>

                <p className="mt-4 text-lg font-bold text-white">
                  Customer refund
                </p>

                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Enter the amount actually paid. Partial payouts are supported.
                </p>
              </div>
            </div>

            {/* Payment details */}
            <section className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  Payment details
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Select the payment method and enter the payout information.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700 bg-[#111c30] p-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">
                    Payment method
                  </label>

                  <Select
                    options={METHODS}
                    value={METHODS.find(
                      (option) => option.value === method
                    )}
                    onChange={(option) => {
                      setMethod(option?.value || "CASH");
                      setReferenceNumber("");
                    }}
                    isSearchable={false}
                    className="text-sm"
                  />

                  <p className="text-xs text-slate-500">
                    Choose how the customer received the refund.
                  </p>
                </div>

                <div className="mt-5 space-y-2">
                  <label className="text-sm font-semibold text-slate-200">
                    Payout amount (ETB)
                  </label>

                  <div className="relative">
                    <Banknote
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(event) =>
                        setAmount(event.target.value)
                      }
                      placeholder="0.00"
                      className="h-12 w-full rounded-xl border border-slate-700 bg-[#0b1424] pl-11 pr-4 text-lg font-bold tabular-nums text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                    />
                  </div>

                  <p className="text-xs text-slate-500">
                    Enter the amount actually paid to the customer. Partial payouts are allowed.
                  </p>
                </div>

                {electronic && (
                  <div className="mt-5 space-y-2">
                    <label className="text-sm font-semibold text-slate-200">
                      Transaction reference
                      <span className="ml-1 text-red-400">*</span>
                    </label>

                    <input
                      required
                      value={referenceNumber}
                      onChange={(event) =>
                        setReferenceNumber(event.target.value)
                      }
                      placeholder="Enter bank or mobile transaction reference"
                      className="h-12 w-full rounded-xl border border-slate-700 bg-[#0b1424] px-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                    />

                    <p className="text-xs text-slate-500">
                      Required for CBE, Telebirr, and bank transfers.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Notes */}
            <section className="space-y-2">
              <label className="text-sm font-semibold text-slate-200">
                Payout notes
              </label>

              <textarea
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional payout details or remarks..."
                className="w-full resize-y rounded-xl border border-slate-700 bg-[#111c30] p-4 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
              />
            </section>
          </div>

          {/* Fixed footer */}
          <div className="flex shrink-0 flex-col gap-4 border-t border-slate-700 bg-[#111c30] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <ShieldCheck size={17} />
              Refund payment record
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={mutation.isPending}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-600 px-5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Receipt size={17} />
                )}

                {mutation.isPending
                  ? "Recording payout..."
                  : "Record payout"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

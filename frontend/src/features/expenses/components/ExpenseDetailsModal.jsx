
"use client";

import {
  X,
  Receipt,
  CalendarDays,
  UserRound,
  Wallet,
  FileText,
  Loader2,
} from "lucide-react";

import { useExpense } from "../hooks/useExpenses";

import {
  formatExpenseAmount,
  formatExpenseDate,
  getPaymentMethodLabel,
  getExpenseStatusLabel,
} from "../utils/expenses.utils";

const statusClass = {
  DRAFT:
    "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  POSTED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  VOIDED:
    "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400",
};

function DetailItem({ label, value, icon: Icon }) {
  const displayValue =
    typeof value === "string" || typeof value === "number"
      ? value
      : "—";

  return (
    <div className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
      <p className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
        {Icon && <Icon size={14} />}
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-semibold text-gray-900 dark:text-white">
        {displayValue || "—"}
      </p>
    </div>
  );
}

export default function ExpenseDetailsModal({
  open,
  onClose,
  expenseId,
  token,
}) {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useExpense({
    expenseId: open ? expenseId : null,
    token,
  });

  if (!open) return null;

  const expense = data?.expense || data;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <Receipt size={20} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Expense details
              </h2>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Expense record and audit information
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* CONTENT */}

        <div className="overflow-y-auto p-5 sm:p-6">
          {isLoading ? (
            <div className="flex min-h-60 items-center justify-center">
              <Loader2
                size={28}
                className="animate-spin text-emerald-600"
              />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                Unable to load expense details
              </p>

              <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                {error?.message || "Please try again."}
              </p>

              <button
                type="button"
                onClick={() => refetch()}
                className="mt-3 text-sm font-semibold text-red-700 underline dark:text-red-300"
              >
                Retry
              </button>
            </div>
          ) : expense ? (
            <div className="space-y-6">
              {/* TOP SUMMARY */}

              <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-white/80">
                      Expense amount
                    </p>

                    <h3 className="mt-2 text-3xl font-bold tracking-tight">
                      {formatExpenseAmount(expense.amount)}
                    </h3>

                    <p className="mt-3 text-sm text-white/80">
                      {expense.expenseNumber || expense.id}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      expense.status === "POSTED"
                        ? "bg-white/20 text-white"
                        : expense.status === "VOIDED"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {getExpenseStatusLabel(expense.status)}
                  </span>
                </div>
              </div>

              {/* GENERAL INFORMATION */}

              <div>
                <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
                  General information
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailItem
                    label="Title"
                    value={expense.title}
                    icon={FileText}
                  />

                  <DetailItem
                    label="Category"
                    value={expense.category?.name || "Uncategorized"}
                    icon={Receipt}
                  />

                  <DetailItem
                    label="Expense date"
                    value={formatExpenseDate(expense.expenseDate)}
                    icon={CalendarDays}
                  />

                  <DetailItem
                    label="Payment method"
                    value={getPaymentMethodLabel(expense.paymentMethod)}
                    icon={Wallet}
                  />

                  <DetailItem
                    label="Payee"
                    value={expense.payee}
                    icon={UserRound}
                  />

                  <DetailItem
                    label="Reference number"
                    value={expense.referenceNumber}
                    icon={FileText}
                  />
                </div>
              </div>

              {/* DESCRIPTION */}

              {expense.description && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
                    Description
                  </h3>

                  <p className="whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                    {expense.description}
                  </p>
                </div>
              )}

              {/* NOTES */}

              {expense.notes && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
                    Internal notes
                  </h3>

                  <p className="whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                    {expense.notes}
                  </p>
                </div>
              )}

              {/* RECEIPT */}

              {(expense.receiptUrl || expense.receiptFileId) && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
                    Receipt
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 p-4 dark:border-gray-800">
                    {expense.receiptUrl && (
                      <a
                        href={expense.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-emerald-600 underline dark:text-emerald-400"
                      >
                        Open receipt
                      </a>
                    )}

                    {expense.receiptFileId && (
                      <span className="text-xs text-gray-500">
                        File ID: {expense.receiptFileId}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* AUDIT INFORMATION */}

              <div>
                <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
                  Audit information
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailItem
                    label="Created by"
                    value={
                      expense.createdBy?.username ||
                      expense.createdBy?.fullName ||
                      expense.createdById
                    }
                    icon={UserRound}
                  />

                  <DetailItem
                    label="Created at"
                    value={
                      expense.createdAt
                        ? new Date(expense.createdAt).toLocaleString(
                            "en-GB",
                            {
                              timeZone: "Africa/Addis_Ababa",
                            },
                          )
                        : "—"
                    }
                    icon={CalendarDays}
                  />

                  <DetailItem
                    label="Posted by"
                    value={
                      expense.postedBy?.username ||
                      expense.postedBy?.fullName ||
                      expense.postedById
                    }
                    icon={UserRound}
                  />

                  <DetailItem
                    label="Posted at"
                    value={
                      expense.postedAt
                        ? new Date(expense.postedAt).toLocaleString(
                            "en-GB",
                            {
                              timeZone: "Africa/Addis_Ababa",
                            },
                          )
                        : "—"
                    }
                    icon={CalendarDays}
                  />

                  <DetailItem
                    label="Voided by"
                    value={
                      expense.voidedBy?.username ||
                      expense.voidedBy?.fullName ||
                      expense.voidedById
                    }
                    icon={UserRound}
                  />

                  <DetailItem
                    label="Voided at"
                    value={
                      expense.voidedAt
                        ? new Date(expense.voidedAt).toLocaleString(
                            "en-GB",
                            {
                              timeZone: "Africa/Addis_Ababa",
                            },
                          )
                        : "—"
                    }
                    icon={CalendarDays}
                  />
                </div>
              </div>

              {/* VOID REASON */}

              {expense.voidReason && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Void reason
                  </p>

                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {expense.voidReason}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-gray-500">
              Expense not found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

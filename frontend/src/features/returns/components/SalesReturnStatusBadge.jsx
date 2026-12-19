
"use client";

const STATUS_STYLES = {
  PENDING:
    "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",

  APPROVED:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",

  REJECTED:
    "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300",
};

const REFUND_STYLES = {
  PENDING:
    "bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300",

  PAID:
    "bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300",
};

export default function SalesReturnStatusBadge({
  status,
  type = "return",
}) {
  const styles =
    type === "refund"
      ? REFUND_STYLES
      : STATUS_STYLES;

  const label =
    type === "refund"
      ? status === "PAID"
        ? "Paid"
        : "Pending"
      : status === "PENDING"
        ? "Pending Review"
        : status === "APPROVED"
          ? "Approved"
          : status === "REJECTED"
            ? "Rejected"
            : status || "Unknown";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        styles[status] ||
        "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
      }`}
    >
      {label}
    </span>
  );
}

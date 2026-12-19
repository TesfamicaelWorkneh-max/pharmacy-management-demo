
"use client";

export default function StockReceiptStatusBadge({ status }) {
  const posted = status === "POSTED";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        posted
          ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400"
          : "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
      }`}
    >
      <span
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
          posted ? "bg-green-500" : "bg-amber-500"
        }`}
      />
      {posted ? "Posted" : status === "DRAFT" ? "Draft" : status || "Unknown"}
    </span>
  );
}

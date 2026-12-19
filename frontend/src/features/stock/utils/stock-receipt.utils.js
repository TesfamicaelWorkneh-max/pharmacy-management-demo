
export const RECEIPT_STATUSES = {
  DRAFT: "DRAFT",
  POSTED: "POSTED",
};

export const RECEIPT_STATUS_FILTERS = [
  { value: "ALL", label: "All receipts" },
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
];

export const formatReceiptStatus = (status) => {
  if (status === "POSTED") return "Posted";
  if (status === "DRAFT") return "Draft";
  return status || "Unknown";
};

export const isReceiptDraft = (receipt) =>
  receipt?.status === RECEIPT_STATUSES.DRAFT;

export const isReceiptPosted = (receipt) =>
  receipt?.status === RECEIPT_STATUSES.POSTED;

export const canEditReceipt = (receipt) =>
  isReceiptDraft(receipt);

export const canPostReceipt = (receipt) =>
  isReceiptDraft(receipt);

export const getReceiptNumber = (receipt) =>
  receipt?.receiptNumber || "—";

export const getReceiptSupplier = (receipt) =>
  receipt?.supplier?.name ||
  receipt?.supplierName ||
  "Unknown supplier";

export const getReceiptItemCount = (receipt) =>
  Array.isArray(receipt?.items) ? receipt.items.length : 0;

export const getReceiptTotal = (receipt) =>
  Number(receipt?.invoiceTotal ?? 0);

export const formatCurrency = (value, currency = "ETB") => {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "—";

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatReceiptDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
};

export const filterStockReceipts = (
  receipts = [],
  search = "",
  status = "ALL"
) => {
  const normalizedSearch = search.trim().toLowerCase();

  return receipts.filter((receipt) => {
    const matchesStatus =
      status === "ALL" || receipt?.status === status;

    const searchableText = [
      receipt?.receiptNumber,
      receipt?.supplierName,
      receipt?.supplier?.name,
      receipt?.invoiceNumber,
      receipt?.invoiceReference,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      !normalizedSearch ||
      searchableText.includes(normalizedSearch);

    return matchesStatus && matchesSearch;
  });
};

export const getReceiptSummary = (receipts = []) => {
  return receipts.reduce(
    (summary, receipt) => {
      summary.total += 1;

      if (receipt?.status === "DRAFT") {
        summary.drafts += 1;
      }

      if (receipt?.status === "POSTED") {
        summary.posted += 1;
      }

      summary.value += Number(receipt?.invoiceTotal ?? 0);

      return summary;
    },
    {
      total: 0,
      drafts: 0,
      posted: 0,
      value: 0,
    }
  );
};

export const getReceiptErrorMessage = (error) =>
  error?.message || "Unable to complete this operation.";

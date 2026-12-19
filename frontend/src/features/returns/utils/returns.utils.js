
export const RETURN_STATUS_OPTIONS = [
  { label: "All Statuses", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

export const REFUND_STATUS_OPTIONS = [
  { label: "All Refunds", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Paid", value: "PAID" },
];

export const formatCurrency = (value) => {
  const amount = Number(value ?? 0);

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatReturnDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

export const getReturnStatusLabel = (status) => {
  const labels = {
    PENDING: "Pending Review",
    APPROVED: "Approved",
    REJECTED: "Rejected",
  };

  return labels[status] || status || "Unknown";
};

export const getRefundStatusLabel = (status) => {
  const labels = {
    PENDING: "Refund Pending",
    PAID: "Refund Paid",
  };

  return labels[status] || status || "Unknown";
};

export const getReturnItemCount = (saleReturn) => {
  return saleReturn?.items?.length ?? 0;
};

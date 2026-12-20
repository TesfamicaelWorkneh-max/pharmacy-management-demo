
const ADDIS_TIME_ZONE = "Africa/Addis_Ababa";

export const formatCurrency = (value, currency = "ETB") => {
  const amount = Number(value ?? 0);

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
};

export const formatNumber = (value) =>
  new Intl.NumberFormat("en-ET", {
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));

export const formatPercentage = (value) => {
  if (value === null || value === undefined) return "—";

  const percentage = Number(value);

  if (!Number.isFinite(percentage)) return "—";

  return `${percentage > 0 ? "+" : ""}${percentage.toFixed(2)}%`;
};

export const formatReportDate = (value, options = {}) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    timeZone: ADDIS_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
};

export const formatReportDateTime = (value) =>
  formatReportDate(value, {
    hour: "2-digit",
    minute: "2-digit",
  });

export const getAddisDateString = (date = new Date()) => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ADDIS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

// --------------------------------------------------
// DATE VALIDATION
// --------------------------------------------------

const isValidDateString = (dateString) => {
  if (typeof dateString !== "string") return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }

  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

// --------------------------------------------------
// ADDIS ABABA DATE CONVERSION
// --------------------------------------------------

// Convert an HTML date input value into an ISO datetime
// using the Addis Ababa timezone (+03:00).

export const toAddisStartDate = (dateString) => {
  if (!isValidDateString(dateString)) return "";

  return new Date(`${dateString}T00:00:00+03:00`).toISOString();
};

export const toAddisEndDate = (dateString) => {
  if (!isValidDateString(dateString)) return "";

  return new Date(`${dateString}T23:59:59.999+03:00`).toISOString();
};

// --------------------------------------------------
// PAYMENT LABELS
// --------------------------------------------------

export const PAYMENT_METHOD_LABELS = {
  CASH: "Cash",
  CBE: "CBE",
  TELEBIRR: "Telebirr",
  BANK_TRANSFER: "Bank Transfer",
};

// --------------------------------------------------
// RETURN LABELS
// --------------------------------------------------

export const RETURN_DISPOSITION_LABELS = {
  RESTOCK: "Restocked",
  QUARANTINE: "Quarantined",
  WRITE_OFF: "Written Off",
};

// --------------------------------------------------
// REFUND STATUS LABELS
// --------------------------------------------------

export const REFUND_STATUS_LABELS = {
  PENDING: "Pending",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Paid",
};

// --------------------------------------------------
// CHANGE COLORS
// --------------------------------------------------

export const getChangeColor = (value) => {
  if (value === null || value === undefined) return "text-gray-500";

  const number = Number(value);

  if (number > 0) return "text-emerald-600 dark:text-emerald-400";
  if (number < 0) return "text-red-600 dark:text-red-400";

  return "text-gray-500";
};

// --------------------------------------------------
// PERIOD LABELS
// --------------------------------------------------

export const getPeriodLabel = (period) => {
  const labels = {
    day: "Daily",
    week: "Weekly",
    month: "Monthly",
    year: "Yearly",
  };

  return labels[period] || "Daily";
};


export const EXPENSE_CATEGORIES = [
  { value: "RENT", label: "Rent" },
  { value: "SALARY", label: "Salary" },
  { value: "UTILITIES", label: "Utilities" },
  { value: "INTERNET", label: "Internet" },
  { value: "TRANSPORT", label: "Transport" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "OFFICE_SUPPLIES", label: "Office Supplies" },
  { value: "TAX", label: "Tax" },
  { value: "MARKETING", label: "Marketing" },
  { value: "BANK_CHARGES", label: "Bank Charges" },
  { value: "OTHER", label: "Other" },
];

export const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CBE", label: "CBE" },
  { value: "TELEBIRR", label: "Telebirr" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
];

export const EXPENSE_STATUSES = [
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
  { value: "VOIDED", label: "Voided" },
];

export const formatExpenseAmount = (amount) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

export const formatExpenseDate = (date) => {
  if (!date) return "—";

  const value = String(date).slice(0, 10);
  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
};

export const getExpenseCategoryLabel = (category) =>
  EXPENSE_CATEGORIES.find((item) => item.value === category)
    ?.label || category || "Other";

export const getPaymentMethodLabel = (method) =>
  PAYMENT_METHODS.find((item) => item.value === method)
    ?.label || method || "—";

export const getExpenseStatusLabel = (status) =>
  EXPENSE_STATUSES.find((item) => item.value === status)
    ?.label || status || "—";

export const getAddisDate = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

export const getExpenseErrorMessage = (error) => {
  if (error?.message) return error.message;
  return "Something went wrong. Please try again.";
};

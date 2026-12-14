export const EMPLOYEE_ROLES = [
  { value: "CASHIER", label: "Cashier" },
  { value: "SELLER", label: "Seller" },
];

export const formatEmployeeDate = (date) => {
  if (!date) return "—";

  return new Intl.DateTimeFormat("en-ET", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
};

export const getEmployeeInitials = (username) => {
  if (!username) return "—";

  return username.slice(0, 2).toUpperCase();
};

export const getEmployeeStats = (employees = []) => ({
  total: employees.length,
  active: employees.filter((employee) => employee.isActive).length,
  inactive: employees.filter((employee) => !employee.isActive).length,
});
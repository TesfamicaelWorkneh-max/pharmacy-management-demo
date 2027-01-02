
"use client";

import { useMemo, useState } from "react";
import {
  Receipt,
  Plus,
  RefreshCw,
  Eye,
  Pencil,
  CheckCircle2,
  Ban,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Clock3,
  CircleCheck,
  AlertCircle,
  Loader2,
  CalendarDays,
} from "lucide-react";
import { toast } from "sonner";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import { useAuth } from "@/features/auth/hooks/useAuth";

import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

import {
  useExpenses,
  usePostExpense,
  useVoidExpense,
} from "../hooks/useExpenses";

import { useExpenseCategories } from "../hooks/useExpenseCategories";

import ExpenseFormModal from "./ExpenseFormModal";
import ExpenseDetailsModal from "./ExpenseDetailsModal";
import ExpenseSkeleton from "./ExpenseSkeleton";

import {
  PAYMENT_METHODS,
  EXPENSE_STATUSES,
  formatExpenseAmount,
  formatExpenseDate,
  getPaymentMethodLabel,
  getExpenseStatusLabel,
} from "../utils/expenses.utils";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const PAGE_SIZE = 10;

const initialFilters = {
  search: "",
  categoryId: "",
  status: "",
  paymentMethod: "",
  startDate: "",
  endDate: "",
};

const datePickerClass =
  "h-[42px] w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

function parseDateInput(value) {
  if (!value) return null;

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function formatDateInput(date) {
  if (!date) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// --------------------------------------------------
// RESPONSE NORMALIZER
// --------------------------------------------------

function normalizeExpenseList(response) {
  if (Array.isArray(response)) {
    return {
      expenses: response,
      pagination: {},
      total: response.length,
    };
  }

  const candidates = [
    response?.expenses,
    response?.data?.expenses,
    response?.data?.data?.expenses,
    response?.data,
    response?.results,
  ];

  const expenses = candidates.find(Array.isArray) || [];

  const pagination =
    response?.pagination ||
    response?.data?.pagination ||
    response?.data?.data?.pagination ||
    {};

  const total =
    pagination.total ??
    response?.total ??
    response?.data?.total ??
    expenses.length;

  return {
    expenses,
    pagination,
    total,
  };
}

// --------------------------------------------------
// STATUS BADGE
// --------------------------------------------------

function ExpenseStatusBadge({ status }) {
  const styles = {
    DRAFT:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
    POSTED:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
    VOIDED:
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ||
        "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      }`}
    >
      {getExpenseStatusLabel(status)}
    </span>
  );
}

// --------------------------------------------------
// KPI CARD
// --------------------------------------------------

function ExpenseKpiCard({
  title,
  amount,
  description,
  icon: Icon,
  iconClass,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-3 text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
            {amount}
          </p>

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

function ExpenseEmptyState({ hasFilters, onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500 dark:bg-gray-800">
        <Receipt size={26} />
      </div>

      <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
        {hasFilters ? "No matching expenses" : "No expenses yet"}
      </h3>

      <p className="mt-2 max-w-sm text-sm text-gray-500 dark:text-gray-400">
        {hasFilters
          ? "Try adjusting your filters or search terms."
          : "Create your first expense record to start tracking pharmacy operating costs."}
      </p>

      {!hasFilters && (
        <button
          type="button"
          onClick={onCreate}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus size={17} />
          Add expense
        </button>
      )}
    </div>
  );
}

// --------------------------------------------------
// MAIN CONTAINER
// --------------------------------------------------

export default function ExpensesContainer() {
  const { accessToken, user } = useAuth();

  const isManager = user?.role === "MANAGER";

  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsExpenseId, setDetailsExpenseId] = useState(null);

  const [isRefreshing, setIsRefreshing] = useState(false);

  // ----------------------------------------------
  // CONFIRMATION DIALOG STATE
  // ----------------------------------------------

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmExpense, setConfirmExpense] = useState(null);

  const [voidReason, setVoidReason] = useState("");

  // ----------------------------------------------
  // DYNAMIC EXPENSE CATEGORIES
  // ----------------------------------------------

  const {
    categories = [],
    isLoading: categoriesLoading,
    isError: categoriesError,
  } = useExpenseCategories({
    params: {
      isActive: true,
    },
    token: accessToken,
  });

  // ----------------------------------------------
  // QUERY PARAMS
  // ----------------------------------------------

  const params = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: filters.search.trim() || undefined,
      categoryId: filters.categoryId || undefined,
      status: filters.status || undefined,
      paymentMethod: filters.paymentMethod || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    }),
    [page, filters],
  );

  // ----------------------------------------------
  // QUERY
  // ----------------------------------------------

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useExpenses({
    params,
    token: accessToken,
  });

  // ----------------------------------------------
  // NORMALIZE API RESPONSE
  // ----------------------------------------------

  const normalizedResponse = useMemo(
    () => normalizeExpenseList(response),
    [response],
  );

  const expenses = normalizedResponse.expenses;
  const pagination = normalizedResponse.pagination;
  const total = normalizedResponse.total;

  const totalPages =
    pagination.totalPages ??
    Math.max(1, Math.ceil(total / PAGE_SIZE));

  // ----------------------------------------------
  // MUTATIONS
  // ----------------------------------------------

  const postMutation = usePostExpense();
  const voidMutation = useVoidExpense();

  const isConfirmPending =
    postMutation.isPending || voidMutation.isPending;

  // ----------------------------------------------
  // PAGE SUMMARY
  // ----------------------------------------------

  const summary = useMemo(() => {
    const posted = expenses.filter(
      (expense) => expense.status === "POSTED",
    );

    const drafts = expenses.filter(
      (expense) => expense.status === "DRAFT",
    );

    const voided = expenses.filter(
      (expense) => expense.status === "VOIDED",
    );

    return {
      postedAmount: posted.reduce(
        (sum, expense) => sum + Number(expense.amount || 0),
        0,
      ),

      draftAmount: drafts.reduce(
        (sum, expense) => sum + Number(expense.amount || 0),
        0,
      ),

      postedCount: posted.length,
      draftCount: drafts.length,
      voidedCount: voided.length,
    };
  }, [expenses]);

  // ----------------------------------------------
  // FILTER HANDLERS
  // ----------------------------------------------

  const handleFilterChange = (name, value) => {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));

    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(initialFilters);
    setPage(1);
  };

  const hasFilters = Object.values(filters).some(
    (value) => Boolean(value),
  );

  // ----------------------------------------------
  // CREATE / EDIT
  // ----------------------------------------------

  const handleCreate = () => {
    setSelectedExpense(null);
    setFormOpen(true);
  };

  const handleEdit = (expense) => {
    if (expense.status !== "DRAFT") {
      toast.error("Only draft expenses can be edited.");
      return;
    }

    setSelectedExpense(expense);
    setFormOpen(true);
  };

  // ----------------------------------------------
  // DETAILS
  // ----------------------------------------------

  const handleView = (expense) => {
    setDetailsExpenseId(expense.id);
    setDetailsOpen(true);
  };

  // ----------------------------------------------
  // OPEN POST CONFIRMATION
  // ----------------------------------------------

  const handlePost = (expense) => {
    if (expense.status !== "DRAFT") {
      toast.error("Only draft expenses can be posted.");
      return;
    }

    setConfirmExpense(expense);
    setConfirmAction("POST");
    setVoidReason("");
    setConfirmOpen(true);
  };

  // ----------------------------------------------
  // OPEN VOID CONFIRMATION
  // ----------------------------------------------

  const handleVoid = (expense) => {
    if (expense.status !== "POSTED") {
      toast.error("Only posted expenses can be voided.");
      return;
    }

    setConfirmExpense(expense);
    setConfirmAction("VOID");
    setVoidReason("");
    setConfirmOpen(true);
  };

  // ----------------------------------------------
  // CONFIRM ACTION
  // ----------------------------------------------

  const handleConfirmAction = async () => {
    if (!confirmExpense || !confirmAction) return;

    try {
      if (confirmAction === "POST") {
        await postMutation.mutateAsync({
          expenseId: confirmExpense.id,
          token: accessToken,
        });

        toast.success("Expense posted successfully.");
      }

      if (confirmAction === "VOID") {
        const reason = voidReason.trim();

        if (reason.length < 3) {
          toast.error(
            "Please enter a reason of at least 3 characters.",
          );
          return;
        }

        await voidMutation.mutateAsync({
          expenseId: confirmExpense.id,
          payload: {
            voidReason: reason,
          },
          token: accessToken,
        });

        toast.success("Expense voided successfully.");
      }

      setConfirmOpen(false);
      setConfirmExpense(null);
      setConfirmAction(null);
      setVoidReason("");
    } catch (error) {
      toast.error(
        error?.message ||
          (confirmAction === "POST"
            ? "Unable to post expense."
            : "Unable to void expense."),
      );
    }
  };

  // ----------------------------------------------
  // REFRESH
  // ----------------------------------------------

  const handleRefresh = async () => {
    setIsRefreshing(true);

    try {
      await Promise.all([
        refetch(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  // ----------------------------------------------
  // AUTH GUARD
  // ----------------------------------------------

  if (!isManager) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/30">
        <div className="flex items-center gap-3">
          <AlertCircle className="text-red-600 dark:text-red-400" />

          <div>
            <h2 className="font-semibold text-red-800 dark:text-red-300">
              Access denied
            </h2>

            <p className="mt-1 text-sm text-red-700 dark:text-red-400">
              Expense management is available to pharmacy managers only.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------
  // FILTER SELECT OPTIONS
  // ----------------------------------------------

  const categoryOptions = [
    {
      value: "",
      label: "All categories",
    },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
    })),
  ];

  const statusOptions = [
    {
      value: "",
      label: "All statuses",
    },
    ...EXPENSE_STATUSES,
  ];

  const paymentOptions = [
    {
      value: "",
      label: "All payment methods",
    },
    ...PAYMENT_METHODS,
  ];

  // ----------------------------------------------
  // RENDER
  // ----------------------------------------------

  return (
    <div className="space-y-6 pb-8">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <Receipt size={21} />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Expense Management
            </h1>
          </div>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Record, review, and manage pharmacy operating expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing || isFetching}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <RefreshCw
              size={16}
              className={
                isRefreshing || isFetching
                  ? "animate-spin"
                  : ""
              }
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus size={17} />
            Add expense
          </button>
        </div>
      </div>

      {/* LOADING */}

      {isLoading ? (
        <ExpenseSkeleton />
      ) : (
        <>
          {/* KPI CARDS */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ExpenseKpiCard
              title="Posted expenses"
              amount={formatExpenseAmount(summary.postedAmount)}
              description={`${summary.postedCount} posted records on this page`}
              icon={Wallet}
              iconClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
            />

            <ExpenseKpiCard
              title="Draft expenses"
              amount={formatExpenseAmount(summary.draftAmount)}
              description={`${summary.draftCount} draft records on this page`}
              icon={Clock3}
              iconClass="bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
            />

            <ExpenseKpiCard
              title="Posted records"
              amount={summary.postedCount}
              description="Records awaiting no further posting"
              icon={CircleCheck}
              iconClass="bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
            />

            <ExpenseKpiCard
              title="Voided records"
              amount={summary.voidedCount}
              description="Excluded from expense reporting"
              icon={Ban}
              iconClass="bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
            />
          </div>

          {/* FILTERS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Expense filters
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Search and filter your expense records.
                </p>
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
              {/* SEARCH */}

              <div className="xl:col-span-2">
                <SearchInput
                  label=""
                  value={filters.search}
                  onChange={(value) =>
                    handleFilterChange("search", value)
                  }
                  placeholder="Search title, payee, reference..."
                />
              </div>

              {/* CATEGORY */}

              <Select
                value={
                  categoryOptions.find(
                    (option) =>
                      option.value === filters.categoryId,
                  ) || categoryOptions[0]
                }
                onChange={(option) =>
                  handleFilterChange(
                    "categoryId",
                    option?.value || "",
                  )
                }
                options={categoryOptions}
                isClearable={false}
                isSearchable
                placeholder={
                  categoriesLoading
                    ? "Loading categories..."
                    : "Category"
                }
              />

              {/* STATUS */}

              <Select
                value={
                  statusOptions.find(
                    (option) =>
                      option.value === filters.status,
                  ) || statusOptions[0]
                }
                onChange={(option) =>
                  handleFilterChange(
                    "status",
                    option?.value || "",
                  )
                }
                options={statusOptions}
                isClearable={false}
                isSearchable={false}
                placeholder="Status"
              />

              {/* PAYMENT METHOD */}

              <Select
                value={
                  paymentOptions.find(
                    (option) =>
                      option.value === filters.paymentMethod,
                  ) || paymentOptions[0]
                }
                onChange={(option) =>
                  handleFilterChange(
                    "paymentMethod",
                    option?.value || "",
                  )
                }
                options={paymentOptions}
                isClearable={false}
                isSearchable
                placeholder="Payment method"
              />

              {/* START DATE */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Start date
                </label>

                <DatePicker
                  selected={parseDateInput(filters.startDate)}
                  onChange={(date) =>
                    handleFilterChange(
                      "startDate",
                      formatDateInput(date),
                    )
                  }
                  selectsStart
                  startDate={parseDateInput(filters.startDate)}
                  endDate={parseDateInput(filters.endDate)}
                  maxDate={parseDateInput(filters.endDate)}
                  dateFormat="dd/MM/yyyy"
                  placeholderText="Select start date"
                  isClearable
                  showPopperArrow={false}
                  className={datePickerClass}
                  wrapperClassName="w-full"
                />
              </div>

              {/* END DATE */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  End date
                </label>

                <DatePicker
                  selected={parseDateInput(filters.endDate)}
                  onChange={(date) =>
                    handleFilterChange(
                      "endDate",
                      formatDateInput(date),
                    )
                  }
                  selectsEnd
                  startDate={parseDateInput(filters.startDate)}
                  endDate={parseDateInput(filters.endDate)}
                  minDate={parseDateInput(filters.startDate)}
                  dateFormat="dd/MM/yyyy"
                  placeholderText="Select end date"
                  isClearable
                  showPopperArrow={false}
                  className={datePickerClass}
                  wrapperClassName="w-full"
                />
              </div>
            </div>

            {categoriesError && (
              <p className="mt-3 text-xs text-red-600 dark:text-red-400">
                Unable to load expense categories. Please refresh the page.
              </p>
            )}
          </div>

          {/* ERROR */}

          {isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={20}
                  className="mt-0.5 text-red-600 dark:text-red-400"
                />

                <div>
                  <h3 className="text-sm font-semibold text-red-800 dark:text-red-300">
                    Unable to load expenses
                  </h3>

                  <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                    {error?.message ||
                      "Something went wrong while loading expense records."}
                  </p>

                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="mt-3 text-sm font-semibold text-red-700 underline dark:text-red-300"
                  >
                    Try again
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TABLE */}

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Expense records
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {total} record{total === 1 ? "" : "s"} found
                </p>
              </div>

              {isFetching && (
                <Loader2
                  size={17}
                  className="animate-spin text-emerald-600"
                />
              )}
            </div>

            {!isError && expenses.length === 0 ? (
              <ExpenseEmptyState
                hasFilters={hasFilters}
                onCreate={handleCreate}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:bg-gray-950 dark:text-gray-400">
                      <th className="px-5 py-3.5">Expense</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Payment</th>
                      <th className="px-5 py-3.5">Payee</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {expenses.map((expense) => (
                      <tr
                        key={expense.id}
                        className="transition hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                      >
                        <td className="px-5 py-4">
                          <p className="max-w-[240px] truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {expense.title}
                          </p>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {expense.expenseNumber || expense.id}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                          {expense.category?.name || "Uncategorized"}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                          <span className="inline-flex items-center gap-2">
                            <CalendarDays
                              size={14}
                              className="text-gray-400"
                            />

                            {formatExpenseDate(expense.expenseDate)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                          {getPaymentMethodLabel(expense.paymentMethod)}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                          {expense.payee || "—"}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                          {formatExpenseAmount(expense.amount)}
                        </td>

                        <td className="px-5 py-4">
                          <ExpenseStatusBadge status={expense.status} />
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleView(expense)}
                              title="View details"
                              className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/30 dark:hover:text-blue-400"
                            >
                              <Eye size={17} />
                            </button>

                            {expense.status === "DRAFT" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(expense)}
                                  title="Edit draft"
                                  className="rounded-lg p-2 text-gray-500 transition hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/30 dark:hover:text-amber-400"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handlePost(expense)}
                                  disabled={postMutation.isPending}
                                  title="Post expense"
                                  className="rounded-lg p-2 text-gray-500 transition hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50 dark:hover:bg-emerald-950/30 dark:hover:text-emerald-400"
                                >
                                  <CheckCircle2 size={17} />
                                </button>
                              </>
                            )}

                            {expense.status === "POSTED" && (
                              <button
                                type="button"
                                onClick={() => handleVoid(expense)}
                                disabled={voidMutation.isPending}
                                title="Void expense"
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                              >
                                <Ban size={17} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* PAGINATION */}

            {expenses.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Page {page} of {totalPages} · {total} total records
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || isFetching}
                    onClick={() =>
                      setPage((previous) =>
                        Math.max(1, previous - 1),
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={page >= totalPages || isFetching}
                    onClick={() =>
                      setPage((previous) =>
                        Math.min(totalPages, previous + 1),
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* CREATE / EDIT MODAL */}

      <ExpenseFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        expense={selectedExpense}
        token={accessToken}
      />

      {/* DETAILS MODAL */}

      <ExpenseDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        expenseId={detailsExpenseId}
        token={accessToken}
      />

      {/* POST / VOID CONFIRMATION */}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (isConfirmPending) return;

          setConfirmOpen(open);

          if (!open) {
            setConfirmExpense(null);
            setConfirmAction(null);
            setVoidReason("");
          }
        }}
        title={
          confirmAction === "POST"
            ? "Post expense"
            : "Void posted expense"
        }
        description={
          confirmAction === "POST"
            ? "Please review this expense before posting it."
            : "Voiding an expense will exclude it from financial reports."
        }
        confirmText={
          confirmAction === "POST"
            ? "Post expense"
            : "Void expense"
        }
        cancelText="Cancel"
        variant={confirmAction === "POST" ? "success" : "danger"}
        onConfirm={handleConfirmAction}
        isPending={isConfirmPending}
      >
        {confirmExpense && (
          <div className="space-y-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/70">
              <p className="font-semibold text-gray-900 dark:text-white">
                {confirmExpense.title}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {confirmExpense.expenseNumber || confirmExpense.id}
              </p>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Amount
                </span>

                <span className="text-base font-bold text-gray-900 dark:text-white">
                  {formatExpenseAmount(confirmExpense.amount)}
                </span>
              </div>
            </div>

            {confirmAction === "POST" && (
              <p>
                Once posted, this expense will be included in financial reports.
              </p>
            )}

            {confirmAction === "VOID" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="expense-void-reason"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Reason for voiding
                </label>

                <textarea
                  id="expense-void-reason"
                  value={voidReason}
                  onChange={(event) =>
                    setVoidReason(event.target.value)
                  }
                  rows={3}
                  maxLength={500}
                  placeholder="Explain why this expense is being voided..."
                  disabled={isConfirmPending}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Minimum 3 characters. This reason will be saved in the expense record.
                </p>
              </div>
            )}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}

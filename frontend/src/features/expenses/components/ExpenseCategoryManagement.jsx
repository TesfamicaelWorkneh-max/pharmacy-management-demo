
"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Receipt,
  CheckCircle2,
  CircleX,
  Wallet,
  Layers3,
  Power,
  PowerOff,
  AlertTriangle,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  useExpenseCategories,
  useCreateExpenseCategory,
  useUpdateExpenseCategory,
  useActivateExpenseCategory,
  useDeactivateExpenseCategory,
} from "../hooks/useExpenseCategories";

import ExpenseCategoryTable from "./ExpenseCategoryTable";
import ExpenseCategoryFormDialog from "./ExpenseCategoryFormDialog";

import AppDialog from "@/components/ui/AppDialog";

export default function ExpenseCategoryManagement({
  token,
  isManager = false,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [confirmCategory, setConfirmCategory] = useState(null);
  const [pendingId, setPendingId] = useState(null);

  // --------------------------------------------------
  // QUERIES
  // --------------------------------------------------

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useExpenseCategories({
    params: {},
    token,
  });

  const categories = data?.categories ?? [];

  // --------------------------------------------------
  // MUTATIONS
  // --------------------------------------------------

  const createMutation = useCreateExpenseCategory();
  const updateMutation = useUpdateExpenseCategory();
  const activateMutation = useActivateExpenseCategory();
  const deactivateMutation = useDeactivateExpenseCategory();

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending;

  // --------------------------------------------------
  // SUMMARY
  // --------------------------------------------------

  const summary = useMemo(() => {
    const total = categories.length;

    const active = categories.filter(
      (category) => category.isActive
    ).length;

    const inactive = total - active;

    const expenseCount = categories.reduce(
      (totalCount, category) =>
        totalCount + (category._count?.expenses ?? 0),
      0
    );

    return {
      total,
      active,
      inactive,
      expenseCount,
    };
  }, [categories]);

  // --------------------------------------------------
  // FILTERING
  // --------------------------------------------------

  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !normalizedSearch ||
        category.name?.toLowerCase().includes(normalizedSearch) ||
        category.description?.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && category.isActive) ||
        (statusFilter === "INACTIVE" && !category.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  // --------------------------------------------------
  // OPEN CREATE
  // --------------------------------------------------

  const handleCreate = () => {
    if (!isManager) return;

    setSelectedCategory(null);
    setFormOpen(true);
  };

  // --------------------------------------------------
  // OPEN EDIT
  // --------------------------------------------------

  const handleEdit = (category) => {
    if (!isManager) return;

    setSelectedCategory(category);
    setFormOpen(true);
  };

  // --------------------------------------------------
  // CREATE / UPDATE
  // --------------------------------------------------

  const handleSubmit = async (payload) => {
    if (!isManager || !token) return;

    try {
      if (selectedCategory) {
        await updateMutation.mutateAsync({
          categoryId: selectedCategory.id,
          payload,
          token,
        });

        toast.success("Expense category updated successfully.");
      } else {
        await createMutation.mutateAsync({
          payload,
          token,
        });

        toast.success("Expense category created successfully.");
      }

      setFormOpen(false);
      setSelectedCategory(null);
    } catch (error) {
      toast.error(
        error?.message ||
          "Could not save the expense category."
      );
    }
  };

  // --------------------------------------------------
  // OPEN STATUS CONFIRMATION
  // --------------------------------------------------

  const handleToggleStatus = (category) => {
    if (!isManager) return;

    setConfirmCategory(category);
  };

  // --------------------------------------------------
  // ACTIVATE / DEACTIVATE
  // --------------------------------------------------

  const handleConfirmStatus = async () => {
    if (!confirmCategory || !token || !isManager) return;

    const category = confirmCategory;

    setPendingId(category.id);

    try {
      if (category.isActive) {
        await deactivateMutation.mutateAsync({
          categoryId: category.id,
          token,
        });

        toast.success(
          `"${category.name}" has been deactivated.`
        );
      } else {
        await activateMutation.mutateAsync({
          categoryId: category.id,
          token,
        });

        toast.success(
          `"${category.name}" has been activated.`
        );
      }

      setConfirmCategory(null);
    } catch (error) {
      toast.error(
        error?.message ||
          `Could not ${
            category.isActive ? "deactivate" : "activate"
          } this category.`
      );
    } finally {
      setPendingId(null);
    }
  };

  // --------------------------------------------------
  // ACCESS CONTROL
  // --------------------------------------------------

  if (!isManager) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <AlertTriangle className="mx-auto mb-3 h-9 w-9 text-amber-500" />

        <h2 className="font-semibold text-gray-900 dark:text-gray-100">
          Access restricted
        </h2>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Only managers can manage expense categories.
        </p>
      </div>
    );
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-green-50 p-2.5 text-green-700 dark:bg-green-950/40 dark:text-green-400">
              <Layers3 size={21} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">
                Expense Categories
              </h1>

              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                Organize and manage your pharmacy expense categories.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <RefreshCw
              size={16}
              className={isFetching ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-800"
          >
            <Plus size={17} />
            Add category
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total categories"
          value={summary.total}
          icon={Layers3}
          description="All registered categories"
          color="blue"
          isLoading={isLoading}
        />

        <SummaryCard
          title="Active categories"
          value={summary.active}
          icon={CheckCircle2}
          description="Available for new expenses"
          color="green"
          isLoading={isLoading}
        />

        <SummaryCard
          title="Inactive categories"
          value={summary.inactive}
          icon={CircleX}
          description="Currently unavailable"
          color="gray"
          isLoading={isLoading}
        />

        <SummaryCard
          title="Recorded expenses"
          value={summary.expenseCount}
          icon={Wallet}
          description="Expenses linked to these categories"
          color="purple"
          isLoading={isLoading}
        />
      </div>

      {/* CATEGORY MANAGEMENT PANEL */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {/* FILTER HEADER */}
        <div className="space-y-4 border-b border-gray-100 p-4 dark:border-gray-800 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                All categories
              </h2>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {filteredCategories.length} of {categories.length} categories
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Receipt size={15} />
              Expense organization
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {/* SEARCH */}
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  title="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* STATUS FILTER */}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200 sm:w-48"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active only</option>
              <option value="INACTIVE">Inactive only</option>
            </select>
          </div>
        </div>

        {/* TABLE */}
        <ExpenseCategoryTable
          categories={filteredCategories}
          isLoading={isLoading}
          isError={isError}
          isManager={isManager}
          onEdit={handleEdit}
          onToggleStatus={handleToggleStatus}
          pendingId={pendingId}
        />
      </div>

      {/* CREATE / EDIT DIALOG */}
      <ExpenseCategoryFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!isSaving) {
            setFormOpen(open);

            if (!open) {
              setSelectedCategory(null);
            }
          }
        }}
        category={selectedCategory}
        onSubmit={handleSubmit}
        isPending={isSaving}
      />

      {/* ACTIVATE / DEACTIVATE CONFIRMATION */}
      <AppDialog
        open={Boolean(confirmCategory)}
        onOpenChange={(open) => {
          if (!pendingId && !open) {
            setConfirmCategory(null);
          }
        }}
        title={
          confirmCategory?.isActive
            ? "Deactivate category?"
            : "Activate category?"
        }
        description={
          confirmCategory?.isActive
            ? "This category will no longer be available when recording new expenses. Existing expense records will remain unchanged."
            : "This category will become available when recording new expenses."
        }
        maxWidth="max-w-md"
        closeDisabled={Boolean(pendingId)}
      >
        {confirmCategory && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/60">
              <div className="rounded-lg bg-white p-2 text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                {confirmCategory.isActive ? (
                  <PowerOff size={19} />
                ) : (
                  <Power size={19} />
                )}
              </div>

              <div className="min-w-0">
                <p className="font-semibold text-gray-900 dark:text-gray-100">
                  {confirmCategory.name}
                </p>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {confirmCategory._count?.expenses ?? 0} linked expenses
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
              <button
                type="button"
                disabled={Boolean(pendingId)}
                onClick={() => setConfirmCategory(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmStatus}
                disabled={Boolean(pendingId)}
                className={`rounded-xl px-4 py-2.5 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  confirmCategory.isActive
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-700 hover:bg-green-800"
                }`}
              >
                {pendingId
                  ? "Please wait..."
                  : confirmCategory.isActive
                    ? "Deactivate"
                    : "Activate"}
              </button>
            </div>
          </div>
        )}
      </AppDialog>
    </div>
  );
}

// --------------------------------------------------
// SUMMARY CARD
// --------------------------------------------------

function SummaryCard({
  title,
  value,
  icon: Icon,
  description,
  color,
  isLoading,
}) {
  const colorStyles = {
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    green: "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300",
    gray: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    purple: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          {isLoading ? (
            <div className="mt-2 h-8 w-16 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
          ) : (
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100">
              {value.toLocaleString()}
            </p>
          )}

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${colorStyles[color]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

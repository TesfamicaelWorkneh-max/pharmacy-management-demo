
"use client";

import { useEffect, useMemo, useState, forwardRef } from "react";
import {
  X,
  Receipt,
  Loader2,
  Save,
  CalendarDays,
  Plus,
  Tag,
  Check,
} from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { toast } from "sonner";

import Select from "@/components/ui/Select";

import {
  useCreateExpense,
  useUpdateExpense,
} from "../hooks/useExpenses";

import {
  useExpenseCategories,
  useCreateExpenseCategory,
} from "../hooks/useExpenseCategories";

import {
  PAYMENT_METHODS,
  getAddisDate,
} from "../utils/expenses.utils";

// --------------------------------------------------
// INITIAL FORM
// --------------------------------------------------

const initialForm = () => ({
  title: "",
  description: "",
  categoryId: "",
  amount: "",
  expenseDate: getAddisDate(),
  paymentMethod: "CASH",
  referenceNumber: "",
  payee: "",
  receiptUrl: "",
  receiptFileId: "",
  notes: "",
});

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

const parseLocalDate = (dateString) => {
  if (!dateString) return null;

  const [year, month, day] = dateString
    .slice(0, 10)
    .split("-")
    .map(Number);

  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
};

const formatLocalDate = (date) => {
  if (!date || Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// --------------------------------------------------
// CUSTOM DATE PICKER INPUT
// --------------------------------------------------

const ExpenseDatePickerInput = forwardRef(
  ({ value, onClick, disabled }, ref) => (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${inputClass} flex items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <span className={value ? "" : "text-gray-400"}>
        {value || "Select expense date"}
      </span>

      <CalendarDays
        size={17}
        className="shrink-0 text-emerald-600 dark:text-emerald-400"
      />
    </button>
  )
);

ExpenseDatePickerInput.displayName = "ExpenseDatePickerInput";

// --------------------------------------------------
// QUICK CATEGORY MODAL
// --------------------------------------------------

function QuickCategoryModal({
  open,
  onClose,
  onCreated,
  token,
}) {
  const createMutation = useCreateExpenseCategory();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const isSaving = createMutation.isPending;

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
    }
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 3) {
      toast.error("Category name must contain at least 3 characters.");
      return;
    }

    if (trimmedName.length > 100) {
      toast.error("Category name cannot exceed 100 characters.");
      return;
    }

    try {
      const response = await createMutation.mutateAsync({
        payload: {
          name: trimmedName,
          description: description.trim() || null,
        },
        token,
      });

      const category =
        response?.data?.category ??
        response?.category ??
        response?.data ??
        response;

      if (!category?.id) {
        throw new Error(
          "Category was created, but its ID was not returned."
        );
      }

      toast.success("Expense category created.");

      onCreated(category);
      onClose();
    } catch (error) {
      toast.error(
        error?.message || "Unable to create category."
      );
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <Tag size={19} />
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Quick category
              </h3>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                Add a new expense category.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
          >
            <X size={19} />
          </button>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className={labelClass}>
              Category name *
            </label>

            <input
              autoFocus
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              maxLength={100}
              required
              placeholder="e.g. Equipment maintenance"
              className={inputClass}
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass}>
              Description
            </label>

            <textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              rows={3}
              maxLength={500}
              placeholder="Optional category description"
              className={inputClass}
              disabled={isSaving}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Plus size={16} />
              )}

              {isSaving ? "Creating..." : "Create category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --------------------------------------------------
// EXPENSE FORM MODAL
// --------------------------------------------------

export default function ExpenseFormModal({
  open,
  onClose,
  expense,
  token,
}) {
  const createMutation = useCreateExpense();
  const updateMutation = useUpdateExpense();

  const createCategoryMutation = useCreateExpenseCategory();

  const {
    data: categoryData,
    isLoading: isLoadingCategories,
    isError: isCategoryError,
    refetch: refetchCategories,
  } = useExpenseCategories({
    params: { isActive: true },
    token,
  });

  const categories = useMemo(
    () =>
      (categoryData?.categories || []).filter(
        (category) => category.isActive
      ),
    [categoryData]
  );

  const isEditing = Boolean(expense?.id);

  const isSaving =
    createMutation.isPending || updateMutation.isPending;

  const [form, setForm] = useState(initialForm);
  const [isQuickCategoryOpen, setIsQuickCategoryOpen] =
    useState(false);

  // --------------------------------------------------
  // INITIALIZE FORM
  // --------------------------------------------------

  useEffect(() => {
    if (!open) return;

    if (expense) {
      setForm({
        title: expense.title || "",
        description: expense.description || "",
        categoryId:
          expense.categoryId ||
          expense.category?.id ||
          "",
        amount:
          expense.amount !== undefined
            ? String(expense.amount)
            : "",
        expenseDate: String(
          expense.expenseDate || getAddisDate()
        ).slice(0, 10),
        paymentMethod: expense.paymentMethod || "CASH",
        referenceNumber: expense.referenceNumber || "",
        payee: expense.payee || "",
        receiptUrl: expense.receiptUrl || "",
        receiptFileId: expense.receiptFileId || "",
        notes: expense.notes || "",
      });
    } else {
      setForm(initialForm());
    }
  }, [open, expense]);

  // --------------------------------------------------
  // FORM CHANGE
  // --------------------------------------------------

  const updateField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    updateField(name, value);
  };

  // --------------------------------------------------
  // CATEGORY OPTIONS
  // --------------------------------------------------

  const categoryOptions = useMemo(
    () =>
      categories.map((category) => ({
        value: category.id,
        label: category.name,
      })),
    [categories]
  );

  const selectedCategory =
    categoryOptions.find(
      (option) => option.value === form.categoryId
    ) || null;

  // --------------------------------------------------
  // SELECTED PAYMENT METHOD
  // --------------------------------------------------

  const selectedPaymentMethod =
    PAYMENT_METHODS.find(
      (option) => option.value === form.paymentMethod
    ) || null;

  // --------------------------------------------------
  // QUICK CATEGORY CREATED
  // --------------------------------------------------

  const handleCategoryCreated = async (category) => {
    await refetchCategories();

    updateField("categoryId", category.id);
  };

  // --------------------------------------------------
  // SUBMIT
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!form.title.trim()) {
      toast.error("Expense title is required.");
      return;
    }

    if (!form.categoryId) {
      toast.error("Please select an expense category.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a valid expense amount.");
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(form.amount)) {
      toast.error("Amount must have up to 2 decimal places.");
      return;
    }

    if (!form.expenseDate) {
      toast.error("Expense date is required.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      categoryId: form.categoryId,
      amount: form.amount,
      expenseDate: form.expenseDate,
      paymentMethod: form.paymentMethod,
      referenceNumber: form.referenceNumber.trim() || null,
      payee: form.payee.trim() || null,
      receiptUrl: form.receiptUrl.trim() || null,
      receiptFileId: form.receiptFileId.trim() || null,
      notes: form.notes.trim() || null,
    };

    try {
      if (isEditing) {
        await updateMutation.mutateAsync({
          expenseId: expense.id,
          payload,
          token,
        });

        toast.success("Expense draft updated.");
      } else {
        await createMutation.mutateAsync({
          payload,
          token,
        });

        toast.success("Expense draft created.");
      }

      onClose();
    } catch (error) {
      toast.error(
        error?.message || "Unable to save expense."
      );
    }
  };

  if (!open) return null;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5">
        <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">

          {/* HEADER */}

          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                <Receipt size={20} />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {isEditing ? "Edit expense draft" : "New expense"}
                </h2>

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Save as a draft before posting.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
            >
              <X size={20} />
            </button>
          </div>

          {/* FORM */}

          <form
            onSubmit={handleSubmit}
            className="overflow-y-auto p-5 sm:p-6"
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              {/* TITLE */}

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Expense title *
                </label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={150}
                  required
                  placeholder="e.g. Monthly pharmacy rent"
                  className={inputClass}
                />
              </div>

              {/* CATEGORY */}

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Category *
                  </label>

                  <button
                    type="button"
                    onClick={() => setIsQuickCategoryOpen(true)}
                    disabled={isSaving || createCategoryMutation.isPending}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 transition hover:text-emerald-700 disabled:opacity-50 dark:text-emerald-400"
                  >
                    <Plus size={14} />
                    Create new
                  </button>
                </div>

                <Select
                  options={categoryOptions}
                  value={selectedCategory}
                  onChange={(option) =>
                    updateField(
                      "categoryId",
                      option?.value || ""
                    )
                  }
                  isClearable={false}
                  isSearchable
                  isDisabled={
                    isSaving ||
                    isLoadingCategories ||
                    isCategoryError
                  }
                  placeholder={
                    isLoadingCategories
                      ? "Loading categories..."
                      : isCategoryError
                        ? "Unable to load categories"
                        : "Select category"
                  }
                />

                {isCategoryError && (
                  <button
                    type="button"
                    onClick={() => refetchCategories()}
                    className="mt-1 text-xs text-red-600 hover:underline dark:text-red-400"
                  >
                    Retry loading categories
                  </button>
                )}

                {!isLoadingCategories &&
                  !isCategoryError &&
                  categories.length === 0 && (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      No active categories. Create one to continue.
                    </p>
                  )}
              </div>

              {/* AMOUNT */}

              <div>
                <label className={labelClass}>
                  Amount (ETB) *
                </label>

                <input
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={handleChange}
                  required
                  placeholder="0.00"
                  className={inputClass}
                />
              </div>

              {/* EXPENSE DATE */}

              <div>
                <label className={labelClass}>
                  Expense date *
                </label>

                <DatePicker
                  selected={parseLocalDate(form.expenseDate)}
                  onChange={(date) =>
                    updateField(
                      "expenseDate",
                      formatLocalDate(date)
                    )
                  }
                  dateFormat="dd/MM/yyyy"
                  customInput={
                    <ExpenseDatePickerInput disabled={isSaving} />
                  }
                  wrapperClassName="w-full"
                  popperClassName="expense-datepicker-popper"
                  calendarClassName="expense-datepicker-calendar"
                  showPopperArrow={false}
                  isClearable={false}
                  disabled={isSaving}
                  placeholderText="Select expense date"
                />
              </div>

              {/* PAYMENT METHOD */}

              <div>
                <Select
                  label="Payment method *"
                  options={PAYMENT_METHODS}
                  value={selectedPaymentMethod}
                  onChange={(option) =>
                    updateField(
                      "paymentMethod",
                      option?.value || "CASH"
                    )
                  }
                  isClearable={false}
                  isSearchable={false}
                  isDisabled={isSaving}
                  placeholder="Select payment method"
                />
              </div>

              {/* PAYEE */}

              <div>
                <label className={labelClass}>
                  Payee / Recipient
                </label>

                <input
                  name="payee"
                  value={form.payee}
                  onChange={handleChange}
                  maxLength={150}
                  placeholder="Person or organization paid"
                  className={inputClass}
                />
              </div>

              {/* REFERENCE NUMBER */}

              <div>
                <label className={labelClass}>
                  Reference number
                </label>

                <input
                  name="referenceNumber"
                  value={form.referenceNumber}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="Receipt or transaction reference"
                  className={inputClass}
                />
              </div>

              {/* RECEIPT URL */}

              <div>
                <label className={labelClass}>
                  Receipt URL
                </label>

                <input
                  name="receiptUrl"
                  type="url"
                  value={form.receiptUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>

              {/* RECEIPT FILE ID */}

              <div>
                <label className={labelClass}>
                  Receipt file ID
                </label>

                <input
                  name="receiptFileId"
                  value={form.receiptFileId}
                  onChange={handleChange}
                  placeholder="Uploaded receipt file identifier"
                  className={inputClass}
                />
              </div>

              {/* DESCRIPTION */}

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  maxLength={1000}
                  placeholder="Additional information about this expense"
                  className={inputClass}
                />
              </div>

              {/* INTERNAL NOTES */}

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Internal notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={2}
                  maxLength={1000}
                  placeholder="Notes for pharmacy management"
                  className={inputClass}
                />
              </div>
            </div>

            {/* FOOTER */}

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 dark:border-gray-800 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  isSaving ||
                  isLoadingCategories ||
                  categories.length === 0
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}

                {isSaving ? "Saving..." : "Save draft"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* QUICK CATEGORY MODAL */}

      <QuickCategoryModal
        open={isQuickCategoryOpen}
        onClose={() => setIsQuickCategoryOpen(false)}
        onCreated={handleCategoryCreated}
        token={token}
      />
    </>
  );
}

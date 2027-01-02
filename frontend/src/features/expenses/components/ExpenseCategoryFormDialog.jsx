
"use client";

import { useEffect, useState } from "react";
import {
  X,
  Tag,
  Loader2,
  Plus,
  Save,
} from "lucide-react";
import { toast } from "sonner";

export default function ExpenseCategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSubmit,
  isPending = false,
}) {
  const isEditing = Boolean(category);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;

    setName(category?.name ?? "");
    setDescription(category?.description ?? "");
  }, [open, category]);

  const handleClose = () => {
    if (isPending) return;
    onOpenChange(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isPending) return;

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (trimmedName.length < 2) {
      toast.error(
        "Category name must contain at least 2 characters."
      );
      return;
    }

    if (trimmedName.length > 100) {
      toast.error(
        "Category name cannot exceed 100 characters."
      );
      return;
    }

    if (trimmedDescription.length > 500) {
      toast.error(
        "Description cannot exceed 500 characters."
      );
      return;
    }

    await onSubmit({
      name: trimmedName,
      description: trimmedDescription || null,
    });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">

        {/* HEADER */}

        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <Tag size={19} />
            </div>

            <div className="min-w-0">
              <h2 className="font-semibold text-gray-900 dark:text-white">
                {isEditing
                  ? "Edit expense category"
                  : "Create expense category"}
              </h2>

              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {isEditing
                  ? "Update the category information."
                  : "Add a category to organize pharmacy expenses."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="space-y-5 overflow-y-auto p-5 sm:p-6"
        >
          {/* CATEGORY NAME */}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Category name
              <span className="ml-1 text-red-500">*</span>
            </label>

            <input
              autoFocus
              type="text"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              placeholder="e.g. Electricity, Rent, Transportation"
              maxLength={100}
              required
              disabled={isPending}
              autoComplete="off"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />

            <p className="mt-1.5 text-right text-xs text-gray-400">
              {name.length}/100
            </p>
          </div>

          {/* DESCRIPTION */}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Description
              <span className="ml-1 font-normal text-gray-400">
                (Optional)
              </span>
            </label>

            <textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Describe what this expense category is used for."
              maxLength={500}
              rows={4}
              disabled={isPending}
              className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />

            <p className="mt-1.5 text-right text-xs text-gray-400">
              {description.length}/500
            </p>
          </div>

          {/* FOOTER */}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 dark:border-gray-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={isPending}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              <X size={16} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={isPending || name.trim().length < 2}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  {isEditing ? (
                    <Save size={17} />
                  ) : (
                    <Plus size={17} />
                  )}

                  {isEditing
                    ? "Save changes"
                    : "Create category"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

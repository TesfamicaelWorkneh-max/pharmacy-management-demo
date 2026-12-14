
"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import AppDialog from "@/components/ui/AppDialog";
import Select from "@/components/ui/Select";

export default function SubcategoryFormDialog({
  open,
  onOpenChange,
  subcategory,
  categories = [],
  onSubmit,
  isPending,
}) {
  const isEditing = Boolean(subcategory);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const activeCategories = useMemo(
    () =>
      categories
        .filter((category) => category.isActive)
        .map((category) => ({
          value: category.id,
          label: `${category.name} · ${category.productProfile}`,
        })),
    [categories]
  );

  useEffect(() => {
    if (!open) return;

    setName(subcategory?.name ?? "");
    setCategoryId(subcategory?.categoryId ?? "");
  }, [open, subcategory]);

  const selectedCategory = activeCategories.find(
    (option) => option.value === categoryId
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      toast.error("Subcategory name must contain at least 2 characters.");
      return;
    }

    if (!categoryId) {
      toast.error("Please select a parent category.");
      return;
    }

    await onSubmit({
      name: trimmedName,
      categoryId,
    });
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit subcategory" : "Create subcategory"}
      description={
        isEditing
          ? "Update the subcategory name or its parent category."
          : "Create a subcategory under an existing category."
      }
      maxWidth="max-w-lg"
      closeDisabled={isPending}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Subcategory name
          </label>

          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Pain Relief"
            maxLength={80}
            required
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
        </div>

        <div>
          <Select
            label="Parent category"
            value={selectedCategory ?? null}
            onChange={(option) => setCategoryId(option?.value ?? "")}
            options={activeCategories}
            placeholder="Select a category..."
            isClearable
            isDisabled={isPending}
            noOptionsMessage={() => "No active categories available"}
          />

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Only active categories can receive subcategories.
          </p>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
          <button
            type="button"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isPending || activeCategories.length === 0}
            className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Create subcategory"}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}

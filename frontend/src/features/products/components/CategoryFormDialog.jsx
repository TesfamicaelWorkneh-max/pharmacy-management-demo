
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import AppDialog from "@/components/ui/AppDialog";
import Select from "@/components/ui/Select";

const profileOptions = [
  { value: "MEDICINE", label: "Medicine" },
  { value: "COSMETIC", label: "Cosmetic" },
  { value: "GENERAL", label: "General" },
];

export default function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSubmit,
  isPending,
}) {
  const isEditing = Boolean(category);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [productProfile, setProductProfile] = useState("GENERAL");

  useEffect(() => {
    if (!open) return;

    setName(category?.name ?? "");
    setDescription(category?.description ?? "");
    setProductProfile(category?.productProfile ?? "GENERAL");
  }, [open, category]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      toast.error("Category name must contain at least 2 characters.");
      return;
    }

    await onSubmit({
      name: trimmedName,
      description: description.trim() || null,
      productProfile,
    });
  };

  const profileLocked =
    isEditing && (category?._count?.products ?? 0) > 0;

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit category" : "Create category"}
      description={
        isEditing
          ? "Update the category information."
          : "Create a category for organizing pharmacy products."
      }
      maxWidth="max-w-lg"
      closeDisabled={isPending}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Category name
          </label>

          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Medicines"
            maxLength={80}
            required
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Description
          </label>

          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional category description"
            maxLength={500}
            rows={3}
            className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
        </div>

        <div>
          <Select
            label="Product profile"
            value={profileOptions.find(
              (option) => option.value === productProfile
            )}
            onChange={(option) =>
              setProductProfile(option?.value ?? "GENERAL")
            }
            options={profileOptions}
            isDisabled={profileLocked || isPending}
            isSearchable={false}
          />

          {profileLocked && (
            <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
              The product profile cannot be changed because this category
              already contains products.
            </p>
          )}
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
            disabled={isPending}
            className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Create category"}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}


"use client";

import { useEffect, useState } from "react";

import AppDialog from "@/components/ui/AppDialog";

export default function BrandFormDialog({
  open,
  onOpenChange,
  brand,
  onSubmit,
  isPending,
}) {
  const [name, setName] = useState("");

  useEffect(() => {
    if (open) {
      setName(brand?.name ?? "");
    }
  }, [open, brand]);

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2) return;
    if (trimmedName.length > 80) return;

    onSubmit({ name: trimmedName });
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isPending) onOpenChange(nextOpen);
      }}
      title={brand ? "Edit brand" : "Add brand"}
      description={
        brand
          ? "Update the brand name."
          : "Register a new brand for your pharmacy products."
      }
      maxWidth="max-w-md"
      closeDisabled={isPending}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="brand-name"
            className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Brand name
          </label>

          <input
            id="brand-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter brand name"
            maxLength={80}
            minLength={2}
            required
            autoFocus
            disabled={isPending}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
          />

          <p className="mt-1.5 text-xs text-gray-400">
            Enter between 2 and 80 characters.
          </p>
        </div>

        <div className="flex justify-end gap-3">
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
            disabled={
              isPending ||
              name.trim().length < 2 ||
              name.trim().length > 80
            }
            className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending
              ? "Saving..."
              : brand
                ? "Save changes"
                : "Create brand"}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}

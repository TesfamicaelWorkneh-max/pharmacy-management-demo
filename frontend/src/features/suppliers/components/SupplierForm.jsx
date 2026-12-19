
"use client";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  address: "",
  contactName: "",
  notes: "",
};

function getFormValues(supplier) {
  if (!supplier) return EMPTY_FORM;

  return {
    name: supplier.name ?? "",
    phone: supplier.phone ?? "",
    email: supplier.email ?? "",
    address: supplier.address ?? "",
    contactName: supplier.contactName ?? "",
    notes: supplier.notes ?? "",
  };
}

const fields = [
  { name: "name", label: "Supplier name", required: true },
  { name: "contactName", label: "Contact person" },
  { name: "phone", label: "Phone number", type: "tel" },
  { name: "email", label: "Email address", type: "email" },
  { name: "address", label: "Address" },
];

export default function SupplierForm({
  open,
  onOpenChange,
  supplier,
  onSubmit,
  isSubmitting = false,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(getFormValues(supplier));
      setError("");
    }
  }, [open, supplier]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const payload = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [
        key,
        value.trim() || null,
      ])
    );

    if (!payload.name) {
      setError("Supplier name is required.");
      return;
    }

    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setError("Enter a valid email address.");
      return;
    }

    try {
      await onSubmit(payload);
      onOpenChange(false);
    } catch (err) {
      setError(err.message || "Unable to save supplier.");
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />

        <Dialog.Content
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl outline-none dark:border-gray-800 dark:bg-gray-950"
        >
          <div className="mb-6 flex items-start justify-between">
            <div>
              <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-white">
                {supplier ? "Edit supplier" : "Add supplier"}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {supplier
                  ? "Update the supplier's contact information."
                  : "Enter the supplier's details to add them to your records."}
              </Dialog.Description>
            </div>

            <Dialog.Close
              disabled={isSubmitting}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
              aria-label="Close"
            >
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map((field) => (
              <div key={field.name}>
                <label
                  htmlFor={`supplier-${field.name}`}
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {field.label}
                  {field.required && <span className="ml-1 text-red-500">*</span>}
                </label>

                <input
                  id={`supplier-${field.name}`}
                  name={field.name}
                  type={field.type || "text"}
                  required={field.required}
                  value={form[field.name]}
                  onChange={handleChange}
                  maxLength={field.name === "name" ? 150 : 255}
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/15 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            ))}

            <div>
              <label
                htmlFor="supplier-notes"
                className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Notes
              </label>
              <textarea
                id="supplier-notes"
                name="notes"
                rows={3}
                maxLength={500}
                value={form.notes}
                onChange={handleChange}
                disabled={isSubmitting}
                className="w-full resize-y rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/15 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-400"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting
                  ? "Saving..."
                  : supplier
                    ? "Save changes"
                    : "Create supplier"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}


"use client";

import { useEffect, useState } from "react";
import {
  ClipboardList,
  Loader2,
  PackagePlus,
  X,
} from "lucide-react";
import { toast } from "sonner";

import AppDialog from "@/components/ui/AppDialog";
import { useCreateProductRequest } from "../hooks/useProductDemand";

const INITIAL_FORM = {
  productName: "",
  strength: "",
  dosageForm: "",
  brandName: "",
  requestedQuantity: "",
  quantityUnit: "",
  notes: "",
};

const validateForm = (form) => {
  const errors = {};

  if (!form.productName.trim()) {
    errors.productName = "Product name is required.";
  } else if (form.productName.trim().length < 2) {
    errors.productName = "Product name must contain at least 2 characters.";
  } else if (form.productName.trim().length > 150) {
    errors.productName = "Product name cannot exceed 150 characters.";
  }

  if (form.strength.length > 80) {
    errors.strength = "Strength cannot exceed 80 characters.";
  }

  if (form.dosageForm.length > 80) {
    errors.dosageForm = "Dosage form cannot exceed 80 characters.";
  }

  if (form.brandName.length > 120) {
    errors.brandName = "Brand name cannot exceed 120 characters.";
  }

  if (form.quantityUnit.length > 40) {
    errors.quantityUnit = "Unit cannot exceed 40 characters.";
  }

  if (form.notes.length > 500) {
    errors.notes = "Notes cannot exceed 500 characters.";
  }

  if (form.requestedQuantity.trim()) {
    const quantity = form.requestedQuantity.trim();

    if (
      !/^(?:0|[1-9]\d{0,10})(?:\.\d{1,3})?$/.test(quantity) ||
      Number(quantity) <= 0
    ) {
      errors.requestedQuantity =
        "Enter a positive quantity with up to 3 decimal places.";
    }
  }

  return errors;
};

const inputClass =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

function FormField({
  label,
  name,
  value,
  onChange,
  placeholder,
  error,
  disabled,
  maxLength,
  required = false,
}) {
  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      <input
        id={name}
        name={name}
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        className={`${inputClass} ${
          error ? "border-red-500 focus:border-red-500" : ""
        }`}
      />

      {error && (
        <p className="mt-1 text-xs text-red-500">{error}</p>
      )}
    </div>
  );
}

export default function ProductDemandForm({
  open,
  onOpenChange,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const createMutation = useCreateProductRequest();

  const isSubmitting = createMutation.isPending;

  useEffect(() => {
    if (open) {
      setForm(INITIAL_FORM);
      setErrors({});
    }
  }, [open]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const handleClose = (nextOpen) => {
    if (isSubmitting) return;

    onOpenChange?.(nextOpen);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = validateForm(form);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      toast.error("Please correct the highlighted fields.");
      return;
    }

    const payload = {
      productName: form.productName.trim(),
      strength: form.strength.trim(),
      dosageForm: form.dosageForm.trim(),
      brandName: form.brandName.trim(),
      requestedQuantity: form.requestedQuantity.trim() || null,
      quantityUnit: form.quantityUnit.trim(),
      notes: form.notes.trim(),
    };

    try {
      await createMutation.mutateAsync(payload);

      toast.success("Product demand registered successfully.");

      setForm(INITIAL_FORM);
      setErrors({});
      onOpenChange?.(false);
    } catch (error) {
      toast.error(
        error?.message || "Unable to register product demand.",
      );
    }
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={handleClose}
      title="Register product demand"
      description="Record a product requested by a customer that is currently unavailable."
      maxWidth="max-w-2xl"
      closeDisabled={isSubmitting}
    >
      <form
        id="product-demand-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {/* PRODUCT INFORMATION */}

        <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
            <PackagePlus size={20} />
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Customer product request
            </p>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Enter the product details as accurately as possible.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label="Product name"
              name="productName"
              value={form.productName}
              onChange={handleChange}
              placeholder="e.g. Cetirizine"
              error={errors.productName}
              disabled={isSubmitting}
              maxLength={150}
              required
            />
          </div>

          <FormField
            label="Strength"
            name="strength"
            value={form.strength}
            onChange={handleChange}
            placeholder="e.g. 10mg"
            error={errors.strength}
            disabled={isSubmitting}
            maxLength={80}
          />

          <FormField
            label="Dosage form"
            name="dosageForm"
            value={form.dosageForm}
            onChange={handleChange}
            placeholder="e.g. Tablet, Syrup, Cream"
            error={errors.dosageForm}
            disabled={isSubmitting}
            maxLength={80}
          />

          <FormField
            label="Brand name"
            name="brandName"
            value={form.brandName}
            onChange={handleChange}
            placeholder="Enter brand name (optional)"
            error={errors.brandName}
            disabled={isSubmitting}
            maxLength={120}
          />

          <div>
            <FormField
              label="Requested quantity"
              name="requestedQuantity"
              value={form.requestedQuantity}
              onChange={handleChange}
              placeholder="e.g. 2"
              error={errors.requestedQuantity}
              disabled={isSubmitting}
            />
          </div>

          <FormField
            label="Quantity unit"
            name="quantityUnit"
            value={form.quantityUnit}
            onChange={handleChange}
            placeholder="e.g. Box, Strip, Bottle"
            error={errors.quantityUnit}
            disabled={isSubmitting}
            maxLength={40}
          />
        </div>

        {/* NOTES */}

        <div>
          <label htmlFor="demand-notes" className={labelClass}>
            Additional notes
          </label>

          <textarea
            id="demand-notes"
            name="notes"
            rows={3}
            maxLength={500}
            value={form.notes}
            onChange={handleChange}
            disabled={isSubmitting}
            placeholder="Any additional product details or customer requirements..."
            className={`w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white ${
              errors.notes ? "border-red-500" : ""
            }`}
          />

          <div className="mt-1 flex justify-between">
            {errors.notes ? (
              <p className="text-xs text-red-500">{errors.notes}</p>
            ) : (
              <p className="text-xs text-gray-400">
                Optional information
              </p>
            )}

            <span className="text-xs text-gray-400">
              {form.notes.length}/500
            </span>
          </div>
        </div>

        {/* FOOTER ACTIONS */}

        <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => handleClose(false)}
            disabled={isSubmitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <X size={16} />
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Registering...
              </>
            ) : (
              <>
                <ClipboardList size={17} />
                Register demand
              </>
            )}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}

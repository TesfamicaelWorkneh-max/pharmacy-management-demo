"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Power,
  PowerOff,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";

import AppDialog from "@/components/ui/AppDialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

import { useProductUnitMutations } from "@/features/products/hooks/useProductMutations";

const EMPTY_FORM = {
  name: "",
  abbreviation: "",
  barcode: "",
  conversionToBaseUnit: "",
  isSellable: true,
  isPurchasable: false,
};

function UnitForm({
  unit,
  isPending,
  error,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (unit) {
      setForm({
        name: unit.name || "",
        abbreviation: unit.abbreviation || "",
        barcode: unit.barcode || "",
        conversionToBaseUnit: String(
          unit.conversionToBaseUnit ?? ""
        ),
        isSellable: unit.isSellable ?? true,
        isPurchasable: unit.isPurchasable ?? false,
      });
    } else {
      setForm({ ...EMPTY_FORM });
    }

    setValidationError("");
  }, [unit]);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setValidationError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError("");

    const name = form.name.trim();
    const abbreviation = form.abbreviation.trim();
    const barcode = form.barcode.trim();
    const conversion = form.conversionToBaseUnit.trim();

    if (!name) {
      setValidationError("Unit name is required.");
      return;
    }

    if (name.length > 50) {
      setValidationError(
        "Unit name cannot exceed 50 characters."
      );
      return;
    }

    if (abbreviation.length > 20) {
      setValidationError(
        "Abbreviation cannot exceed 20 characters."
      );
      return;
    }

    if (barcode.length > 100) {
      setValidationError(
        "Barcode cannot exceed 100 characters."
      );
      return;
    }

    const conversionPattern =
      /^\d{1,8}(?:\.\d{1,6})?$/;

    if (!conversionPattern.test(conversion)) {
      setValidationError(
        "Enter a valid conversion with up to 8 integer digits and 6 decimal places."
      );
      return;
    }

    if (!/[1-9]/.test(conversion)) {
      setValidationError(
        "Conversion must be greater than zero."
      );
      return;
    }

    onSubmit({
      name,
      abbreviation: abbreviation || null,
      barcode: barcode || null,
      conversionToBaseUnit: conversion,
      isSellable: form.isSellable,
      isPurchasable: form.isPurchasable,
    });
  };

  const inputClass =
    "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Unit name <span className="text-red-500">*</span>
          </label>

          <input
            value={form.name}
            onChange={(event) =>
              updateField("name", event.target.value)
            }
            placeholder="e.g. Box"
            required
            maxLength={50}
            disabled={isPending}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Abbreviation
          </label>

          <input
            value={form.abbreviation}
            onChange={(event) =>
              updateField("abbreviation", event.target.value)
            }
            placeholder="e.g. box"
            maxLength={20}
            disabled={isPending}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Barcode
          </label>

          <input
            value={form.barcode}
            onChange={(event) =>
              updateField("barcode", event.target.value)
            }
            placeholder="Optional barcode"
            maxLength={100}
            disabled={isPending}
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Base units per unit{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            type="number"
            inputMode="decimal"
            min="0.000001"
            max="99999999.999999"
            step="0.000001"
            value={form.conversionToBaseUnit}
            onChange={(event) =>
              updateField(
                "conversionToBaseUnit",
                event.target.value
              )
            }
            placeholder="e.g. 100"
            required
            disabled={isPending || unit?.isBaseUnit}
            className={inputClass}
          />

          <p className="mt-1.5 text-xs leading-5 text-gray-500 dark:text-gray-400">
            How many base units are contained in one of this
            unit. For example, if the base unit is Tablet, one
            Box containing 100 Tablets has a conversion of 100.
          </p>

          {unit?.isBaseUnit && (
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
              The base unit conversion is fixed at 1.
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">
          Unit permissions
        </p>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={form.isSellable}
            onChange={(event) =>
              updateField("isSellable", event.target.checked)
            }
            disabled={isPending}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-green-700"
          />

          <span>
            <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
              Sellable
            </span>

            <span className="text-xs text-gray-500 dark:text-gray-400">
              Allow employees to sell this product using this unit.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={form.isPurchasable}
            onChange={(event) =>
              updateField("isPurchasable", event.target.checked)
            }
            disabled={isPending}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-green-700"
          />

          <span>
            <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
              Purchasable
            </span>

            <span className="text-xs text-gray-500 dark:text-gray-400">
              Allow stock to be received using this unit.
            </span>
          </span>
        </label>
      </div>

      {(validationError || error) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
        >
          {validationError || error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end dark:border-gray-800">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={
            isPending ||
            !form.name.trim() ||
            !form.conversionToBaseUnit.trim()
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && (
            <LoaderCircle size={17} className="animate-spin" />
          )}

          {isPending
            ? "Saving..."
            : unit
              ? "Save changes"
              : "Add unit"}
        </button>
      </div>
    </form>
  );
}

export default function ProductUnitManagement({
  product,
  isManager = false,
}) {
  const mutations = useProductUnitMutations(product?.id);

  const [activeUnit, setActiveUnit] = useState(null);
  const [dialogMode, setDialogMode] = useState(null);
  const [unitToDeactivate, setUnitToDeactivate] = useState(null);
  const [actionError, setActionError] = useState("");

  const isFormOpen =
    dialogMode === "create" || dialogMode === "edit";

  const currentMutation =
    dialogMode === "create"
      ? mutations.create
      : mutations.update;

  const closeForm = () => {
    if (currentMutation?.isPending) return;

    setDialogMode(null);
    setActiveUnit(null);
    setActionError("");
  };

  const handleCreate = () => {
    setActiveUnit(null);
    setActionError("");
    setDialogMode("create");
  };

  const handleEdit = (unit) => {
    if (!unit.isActive) return;

    setActiveUnit(unit);
    setActionError("");
    setDialogMode("edit");
  };

  const handleSave = async (data) => {
    setActionError("");

    try {
      if (dialogMode === "create") {
        await mutations.create.mutateAsync(data);
        toast.success("Product unit added successfully.");
      } else {
        await mutations.update.mutateAsync({
          unitId: activeUnit.id,
          data,
        });

        toast.success("Product unit updated successfully.");
      }

      setDialogMode(null);
      setActiveUnit(null);
    } catch (error) {
      setActionError(
        error?.message || "Could not save this unit."
      );
    }
  };

  const handleDeactivate = async () => {
    if (!unitToDeactivate) return;

    setActionError("");

    try {
      await mutations.deactivate.mutateAsync(
        unitToDeactivate.id
      );

      toast.success("Product unit deactivated.");
      setUnitToDeactivate(null);
    } catch (error) {
      setActionError(
        error?.message || "Could not deactivate this unit."
      );
    }
  };

  const handleReactivate = async (unit) => {
    try {
      await mutations.reactivate.mutateAsync(unit.id);

      toast.success("Product unit reactivated.");
    } catch (error) {
      toast.error(
        error?.message || "Could not reactivate this unit."
      );
    }
  };

  const units = product?.units || [];

  return (
    <>
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {units.length} registered{" "}
              {units.length === 1 ? "unit" : "units"}
            </p>
          </div>

          {isManager && (
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
            >
              <Plus size={17} />
              Add unit
            </button>
          )}
        </div>

        {units.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
            No units registered.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    Unit
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    Conversion
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    Barcode
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    Usage
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    Status
                  </th>

                  {isManager && (
                    <th className="px-4 py-3 text-right font-semibold">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {units.map((unit) => (
                  <tr key={unit.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {unit.name}
                        {unit.abbreviation
                          ? ` (${unit.abbreviation})`
                          : ""}
                      </p>

                      {unit.isBaseUnit && (
                        <span className="text-xs font-medium text-green-700 dark:text-green-400">
                          Base unit
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                      {unit.conversionToBaseUnit}
                    </td>

                    <td className="px-4 py-3 font-mono text-xs text-gray-600 dark:text-gray-300">
                      {unit.barcode || "—"}
                    </td>

                    <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                      {[
                        unit.isSellable && "Sellable",
                        unit.isPurchasable && "Purchasable",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          unit.isActive
                            ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {unit.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    {isManager && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title={
                              unit.isActive
                                ? "Edit unit"
                                : "Inactive units cannot be edited"
                            }
                            aria-label={`Edit ${unit.name}`}
                            disabled={!unit.isActive}
                            onClick={() => handleEdit(unit)}
                            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                          >
                            <Pencil size={16} />
                          </button>

                          {unit.isActive ? (
                            <button
                              type="button"
                              title={
                                unit.isBaseUnit
                                  ? "The base unit cannot be deactivated"
                                  : "Deactivate unit"
                              }
                              aria-label={`Deactivate ${unit.name}`}
                              disabled={unit.isBaseUnit}
                              onClick={() => {
                                setActionError("");
                                setUnitToDeactivate(unit);
                              }}
                              className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30 dark:text-gray-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            >
                              <PowerOff size={16} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              title="Reactivate unit"
                              aria-label={`Reactivate ${unit.name}`}
                              onClick={() => handleReactivate(unit)}
                              disabled={mutations.reactivate.isPending}
                              className="rounded-lg p-2 text-gray-500 transition hover:bg-green-50 hover:text-green-700 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-green-950/40 dark:hover:text-green-400"
                            >
                              <Power size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AppDialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
        title={
          dialogMode === "edit"
            ? "Edit product unit"
            : "Add product unit"
        }
        description={
          dialogMode === "edit"
            ? `Update the settings for ${activeUnit?.name || "this unit"}.`
            : "Add another packaging or selling unit for this product."
        }
        maxWidth="max-w-xl"
        closeDisabled={currentMutation?.isPending}
      >
        <UnitForm
          key={`${dialogMode}-${activeUnit?.id || "new"}`}
          unit={activeUnit}
          isPending={currentMutation?.isPending}
          error={actionError}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      </AppDialog>

      <ConfirmDialog
        open={Boolean(unitToDeactivate)}
        onOpenChange={(open) => {
          if (!open && !mutations.deactivate.isPending) {
            setUnitToDeactivate(null);
            setActionError("");
          }
        }}
        title="Deactivate product unit?"
        description="This unit will no longer be available for new product operations."
        confirmText="Deactivate unit"
        cancelText="Keep unit active"
        onConfirm={handleDeactivate}
        isPending={mutations.deactivate.isPending}
        variant="danger"
      >
        Are you sure you want to deactivate{" "}
        <strong className="font-semibold text-gray-900 dark:text-white">
          {unitToDeactivate?.name}
        </strong>
        ? Existing inventory and historical transactions may still
        reference this unit.

        {actionError && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">
            {actionError}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
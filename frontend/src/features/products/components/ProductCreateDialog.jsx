
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Package,
  Pill,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

import AppDialog from "@/components/ui/AppDialog";
import Select from "@/components/ui/Select";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

import {
  useCategories,
  useSubcategories,
  useBrands,
} from "../hooks/useProductReferences";

import { useProductMutations } from "../hooks/useProductMutations";

const createInitialUnit = () => ({
  name: "",
  abbreviation: "",
  barcode: "",
  conversionToBaseUnit: "1",
  isBaseUnit: true,
  isSellable: true,
  isPurchasable: false,
});

const initialForm = () => ({
  name: "",
  sku: "",
  description: "",
  categoryId: "",
  subcategoryId: "",
  brandId: "",
  reorderLevel: "10",

  medicineDetails: {
    genericName: "",
    strength: "",
    dosageForm: "",
    requiresPrescription: false,
  },

  cosmeticDetails: {
    productType: "",
    skinType: "",
    hairType: "",
    ingredients: "",
    shade: "",
    netContent: "",
    netContentUnit: "",
  },

  units: [createInitialUnit()],
});

function mapProductToForm(product) {
  return {
    ...initialForm(),

    name: product.name ?? "",
    sku: product.sku ?? "",
    description: product.description ?? "",

    categoryId:
      product.categoryId ?? product.category?.id ?? "",

    subcategoryId:
      product.subcategoryId ?? product.subcategory?.id ?? "",

    brandId:
      product.brandId ?? product.brand?.id ?? "",

    reorderLevel: String(product.reorderLevel ?? "10"),

    medicineDetails: {
      genericName:
        product.medicineDetails?.genericName ?? "",
      strength:
        product.medicineDetails?.strength ?? "",
      dosageForm:
        product.medicineDetails?.dosageForm ?? "",
      requiresPrescription:
        product.medicineDetails?.requiresPrescription ?? false,
    },

    cosmeticDetails: {
      productType:
        product.cosmeticDetails?.productType ?? "",
      skinType:
        product.cosmeticDetails?.skinType ?? "",
      hairType:
        product.cosmeticDetails?.hairType ?? "",
      ingredients:
        product.cosmeticDetails?.ingredients ?? "",
      shade:
        product.cosmeticDetails?.shade ?? "",
      netContent:
        product.cosmeticDetails?.netContent == null
          ? ""
          : String(product.cosmeticDetails.netContent),
      netContentUnit:
        product.cosmeticDetails?.netContentUnit ?? "",
    },

    // Units are managed through ProductUnitManagement.
    units: [],
  };
}

const inputClass =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

const sectionClass =
  "rounded-2xl border border-gray-200 p-5 dark:border-gray-700";

function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  disabled = false,
  ...props
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-60`}
        {...props}
      />
    </div>
  );
}

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="rounded-xl bg-green-50 p-2.5 text-green-700 dark:bg-green-950/40 dark:text-green-400">
        <Icon size={19} />
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function ProductCreateDialog({
  open,
  onOpenChange,
  product = null,
  productLoading = false,
  productError = null,
}) {
  const isEditing = Boolean(product);

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});

  // REFERENCE QUERIES
  const {
    data: categories = [],
    isLoading: categoriesLoading,
  } = useCategories();

  const {
    data: brands = [],
    isLoading: brandsLoading,
  } = useBrands();

  const {
    data: subcategories = [],
    isLoading: subcategoriesLoading,
  } = useSubcategories(form.categoryId);

  // MUTATIONS
  const { create, update } = useProductMutations();

  const isSaving = create.isPending || update.isPending;

  // SELECTED CATEGORY
  const selectedCategory = useMemo(
    () =>
      categories.find(
        (category) => category.id === form.categoryId
      ) ??
      (product?.category?.id === form.categoryId
        ? product.category
        : null),
    [categories, form.categoryId, product]
  );

  const profile = selectedCategory?.productProfile;

  // ACTIVE REFERENCE DATA
  const activeCategories = categories.filter(
    (category) =>
      category.isActive &&
      (
        !isEditing ||
        category.productProfile ===
          product?.category?.productProfile
      )
  );

  const activeSubcategories = subcategories.filter(
    (subcategory) => subcategory.isActive
  );

  const activeBrands = brands.filter(
    (brand) => brand.isActive
  );

  // RESET / PREFILL FORM
  useEffect(() => {
    if (!open) {
      setForm(initialForm());
      setErrors({});
      return;
    }

    if (productLoading) return;

    if (product) {
      setForm(mapProductToForm(product));
      setErrors({});
    } else {
      setForm(initialForm());
      setErrors({});
    }
  }, [open, product, productLoading]);

  // FIELD HANDLERS
  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));
  };

  const updateDetails = (group, field, value) => {
    setForm((current) => ({
      ...current,
      [group]: {
        ...current[group],
        [field]: value,
      },
    }));
  };

  const updateUnit = (index, field, value) => {
    setForm((current) => ({
      ...current,
      units: current.units.map((unit, unitIndex) =>
        unitIndex === index
          ? { ...unit, [field]: value }
          : unit
      ),
    }));
  };

  const addUnit = () => {
    setForm((current) => ({
      ...current,
      units: [
        ...current.units,
        {
          ...createInitialUnit(),
          isBaseUnit: false,
          conversionToBaseUnit: "",
        },
      ],
    }));
  };

  const removeUnit = (index) => {
    setForm((current) => ({
      ...current,
      units: current.units.filter(
        (_, unitIndex) => unitIndex !== index
      ),
    }));
  };

  const setBaseUnit = (index) => {
    setForm((current) => ({
      ...current,
      units: current.units.map((unit, unitIndex) => ({
        ...unit,
        isBaseUnit: unitIndex === index,
        conversionToBaseUnit:
          unitIndex === index
            ? "1"
            : unit.isBaseUnit
              ? ""
              : unit.conversionToBaseUnit,
      })),
    }));
  };

  // FORM VALIDATION
  const validate = () => {
    const nextErrors = {};

    if (form.name.trim().length < 2) {
      nextErrors.name =
        "Product name must contain at least 2 characters.";
    }

    if (form.name.trim().length > 150) {
      nextErrors.name =
        "Product name cannot exceed 150 characters.";
    }

    if (
      form.sku.trim().length < 2 ||
      form.sku.trim().length > 50
    ) {
      nextErrors.sku =
        "SKU must contain between 2 and 50 characters.";
    }

    if (!form.categoryId) {
      nextErrors.categoryId = "Select a category.";
    }

    if (
      !/^\d+(?:\.\d{1,3})?$/.test(form.reorderLevel) ||
      Number(form.reorderLevel) < 0
    ) {
      nextErrors.reorderLevel =
        "Enter a valid reorder level with up to 3 decimal places.";
    }

    if (
      form.subcategoryId &&
      !subcategories.some(
        (subcategory) =>
          subcategory.id === form.subcategoryId &&
          subcategory.isActive
      )
    ) {
      const isExistingSubcategory =
        isEditing &&
        product?.subcategory?.id === form.subcategoryId &&
        product?.category?.id === form.categoryId;

      if (!isExistingSubcategory) {
        nextErrors.subcategoryId =
          "Select a valid subcategory for this category.";
      }
    }

    if (!isEditing) {
      if (form.units.length === 0) {
        nextErrors.units = "At least one unit is required.";
      }

      const baseUnits = form.units.filter(
        (unit) => unit.isBaseUnit
      );

      if (baseUnits.length !== 1) {
        nextErrors.units =
          "Select exactly one base unit.";
      }

      const unitNames = form.units.map((unit) =>
        unit.name.trim().toLowerCase()
      );

      if (
        unitNames.some((name) => !name) ||
        new Set(unitNames).size !== unitNames.length
      ) {
        nextErrors.units =
          "Every unit needs a unique name.";
      }

      const barcodes = form.units
        .map((unit) => unit.barcode.trim())
        .filter(Boolean);

      if (new Set(barcodes).size !== barcodes.length) {
        nextErrors.units =
          "Unit barcodes must be unique.";
      }

      form.units.forEach((unit, index) => {
        if (
          !/^\d+(?:\.\d{1,6})?$/.test(
            unit.conversionToBaseUnit
          ) ||
          !/[1-9]/.test(unit.conversionToBaseUnit)
        ) {
          nextErrors.units =
            `Unit ${index + 1} needs a positive conversion with up to 6 decimal places.`;
        }

        if (
          unit.isBaseUnit &&
          unit.conversionToBaseUnit !== "1"
        ) {
          nextErrors.units =
            "Base unit conversion must be 1.";
        }
      });
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // SUBMIT
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validate()) {
      toast.error("Please correct the highlighted form errors.");
      return;
    }

    if (!profile) {
      toast.error("Please select a valid product category.");
      return;
    }

    const payload = isEditing
      ? {
          name: form.name.trim(),
          sku: form.sku.trim(),
          description: form.description.trim() || null,
          reorderLevel: form.reorderLevel,
        }
      : {
          name: form.name.trim(),
          sku: form.sku.trim(),
          description: form.description.trim() || undefined,
          categoryId: form.categoryId,
          subcategoryId: form.subcategoryId || null,
          brandId: form.brandId || null,
          reorderLevel: form.reorderLevel,
          units: form.units.map((unit) => ({
            name: unit.name.trim(),
            abbreviation: unit.abbreviation.trim() || null,
            barcode: unit.barcode.trim() || null,
            conversionToBaseUnit: unit.conversionToBaseUnit,
            isBaseUnit: unit.isBaseUnit,
            isSellable: unit.isSellable,
            isPurchasable: unit.isPurchasable,
          })),
        };

    // EDIT RELATION CHANGES
    if (isEditing) {
      const originalCategoryId =
        product.categoryId ?? product.category?.id;

      const originalSubcategoryId =
        product.subcategoryId ??
        product.subcategory?.id ??
        null;

      const originalBrandId =
        product.brandId ?? product.brand?.id ?? null;

      if (form.categoryId !== originalCategoryId) {
        payload.categoryId = form.categoryId;

        if (form.subcategoryId) {
          payload.subcategoryId = form.subcategoryId;
        }
      } else if (
        form.subcategoryId !== originalSubcategoryId
      ) {
        payload.subcategoryId =
          form.subcategoryId || null;
      }

      if (form.brandId !== originalBrandId) {
        payload.brandId = form.brandId || null;
      }
    }

    // PROFILE DETAILS
    if (profile === "MEDICINE") {
      payload.medicineDetails = {
        genericName:
          form.medicineDetails.genericName.trim() || null,
        strength:
          form.medicineDetails.strength.trim() || null,
        dosageForm:
          form.medicineDetails.dosageForm.trim() || null,
        requiresPrescription:
          form.medicineDetails.requiresPrescription,
      };
    }

    if (profile === "COSMETIC") {
      const cosmetic = form.cosmeticDetails;

      payload.cosmeticDetails = {
        productType: cosmetic.productType.trim() || null,
        skinType: cosmetic.skinType.trim() || null,
        hairType: cosmetic.hairType.trim() || null,
        ingredients: cosmetic.ingredients.trim() || null,
        shade: cosmetic.shade.trim() || null,
        netContent: cosmetic.netContent.trim() || null,
        netContentUnit:
          cosmetic.netContentUnit.trim() || null,
      };
    }

    try {
      if (isEditing) {
        await update.mutateAsync({
          id: product.id,
          data: payload,
        });

        toast.success("Product updated successfully.");
      } else {
        await create.mutateAsync(payload);

        toast.success("Product created successfully.");
      }

      onOpenChange(false);
    } catch (error) {
      toast.error(
        error.message || "Unable to save product."
      );
    }
  };

  // SELECT OPTIONS
  const categoryOptions = activeCategories.map(
    (category) => ({
      value: category.id,
      label: category.name,
    })
  );

  const subcategoryOptions = activeSubcategories.map(
    (item) => ({
      value: item.id,
      label: item.name,
    })
  );

  const brandOptions = activeBrands.map(
    (brand) => ({
      value: brand.id,
      label: brand.name,
    })
  );

  const selectedCategoryOption =
    categoryOptions.find(
      (option) => option.value === form.categoryId
    ) ??
    (
      isEditing &&
      product?.category &&
      product.category.id === form.categoryId
        ? {
            value: product.category.id,
            label: product.category.name,
          }
        : null
    );

  const selectedSubcategoryOption =
    subcategoryOptions.find(
      (option) => option.value === form.subcategoryId
    ) ??
    (
      isEditing &&
      product?.subcategory &&
      product.subcategory.id === form.subcategoryId &&
      product.category?.id === form.categoryId
        ? {
            value: product.subcategory.id,
            label: product.subcategory.name,
          }
        : null
    );

  const selectedBrandOption =
    brandOptions.find(
      (option) => option.value === form.brandId
    ) ??
    (
      isEditing &&
      product?.brand &&
      product.brand.id === form.brandId
        ? {
            value: product.brand.id,
            label: product.brand.name,
          }
        : null
    );

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit product" : "Add new product"}
      description={
        isEditing
          ? "Update product information and classification."
          : "Create a product and configure its initial selling and purchasing units."
      }
      maxWidth="max-w-4xl"
      closeDisabled={isSaving}
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="h-11 rounded-xl border border-gray-200 px-5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="create-product-form"
            disabled={
              isSaving ||
              categoriesLoading ||
              productLoading ||
              Boolean(productError)
            }
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-green-700 px-6 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <LoadingSpinner size="sm" />
            ) : (
              <Plus size={17} />
            )}

            {isSaving
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Create product"}
          </button>
        </div>
      }
    >
      {productLoading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3">
          <LoadingSpinner />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Loading product information...
          </p>
        </div>
      ) : productError ? (
        <div className="flex min-h-64 flex-col items-center justify-center text-center">
          <AlertCircle
            size={32}
            className="mb-3 text-red-500"
          />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Could not load product
          </h3>

          <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
            {productError.message ||
              "Something went wrong while loading this product."}
          </p>
        </div>
      ) : (
        <form
          id="create-product-form"
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          {/* BASIC INFORMATION */}
          <section className={sectionClass}>
            <SectionHeading
              icon={Package}
              title="Basic information"
              description="Enter the product identity and classification."
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Product name"
                value={form.name}
                onChange={(value) =>
                  updateField("name", value)
                }
                placeholder="e.g. Paracetamol 500mg"
                required
              />

              <FormField
                label="SKU"
                value={form.sku}
                onChange={(value) =>
                  updateField("sku", value)
                }
                placeholder="e.g. PARA-500-001"
                required
              />

              <Select
                label="Category"
                options={categoryOptions}
                value={selectedCategoryOption}
                onChange={(option) => {
                  const nextCategoryId = option?.value ?? "";

                  setForm((current) => ({
                    ...current,
                    categoryId: nextCategoryId,
                    subcategoryId: "",
                  }));

                  setErrors((current) => ({
                    ...current,
                    categoryId: "",
                    subcategoryId: "",
                  }));
                }}
                placeholder={
                  categoriesLoading
                    ? "Loading categories..."
                    : "Select category"
                }
                isLoading={categoriesLoading}
                isDisabled={categoriesLoading}
                error={errors.categoryId}
              />

              <Select
                label="Subcategory"
                options={subcategoryOptions}
                value={selectedSubcategoryOption}
                onChange={(option) =>
                  updateField(
                    "subcategoryId",
                    option?.value ?? ""
                  )
                }
                placeholder={
                  !form.categoryId
                    ? "Select a category first"
                    : subcategoriesLoading
                      ? "Loading subcategories..."
                      : "Select subcategory (optional)"
                }
                isDisabled={
                  !form.categoryId ||
                  subcategoriesLoading
                }
                isLoading={subcategoriesLoading}
                isClearable
                error={errors.subcategoryId}
              />

              <Select
                label="Brand"
                options={brandOptions}
                value={selectedBrandOption}
                onChange={(option) =>
                  updateField(
                    "brandId",
                    option?.value ?? ""
                  )
                }
                placeholder="Select brand (optional)"
                isLoading={brandsLoading}
                isDisabled={brandsLoading}
                isClearable
              />

              <FormField
                label="Reorder level"
                value={form.reorderLevel}
                onChange={(value) =>
                  updateField("reorderLevel", value)
                }
                placeholder="10"
                type="number"
                min="0"
                step="0.001"
              />
            </div>

            {errors.reorderLevel && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                {errors.reorderLevel}
              </p>
            )}

            <div className="mt-4">
              <label className={labelClass}>
                Description
              </label>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField(
                    "description",
                    event.target.value
                  )
                }
                rows={3}
                maxLength={1000}
                placeholder="Optional product description..."
                className="w-full resize-y rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </section>

          {/* MEDICINE INFORMATION */}
          {profile === "MEDICINE" && (
            <section className={sectionClass}>
              <SectionHeading
                icon={Pill}
                title="Medicine information"
                description="Additional information required for medicine products."
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="Generic name"
                  value={form.medicineDetails.genericName}
                  onChange={(value) =>
                    updateDetails(
                      "medicineDetails",
                      "genericName",
                      value
                    )
                  }
                  placeholder="e.g. Paracetamol"
                />

                <FormField
                  label="Strength"
                  value={form.medicineDetails.strength}
                  onChange={(value) =>
                    updateDetails(
                      "medicineDetails",
                      "strength",
                      value
                    )
                  }
                  placeholder="e.g. 500mg"
                />

                <FormField
                  label="Dosage form"
                  value={form.medicineDetails.dosageForm}
                  onChange={(value) =>
                    updateDetails(
                      "medicineDetails",
                      "dosageForm",
                      value
                    )
                  }
                  placeholder="e.g. Tablet, Syrup, Capsule"
                />

                <label className="flex min-h-11 items-center gap-3 rounded-xl border border-gray-200 px-3 dark:border-gray-700">
                  <input
                    type="checkbox"
                    checked={
                      form.medicineDetails.requiresPrescription
                    }
                    onChange={(event) =>
                      updateDetails(
                        "medicineDetails",
                        "requiresPrescription",
                        event.target.checked
                      )
                    }
                    className="h-4 w-4 accent-green-700"
                  />

                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Requires prescription
                  </span>
                </label>
              </div>
            </section>
          )}

          {/* COSMETIC INFORMATION */}
          {profile === "COSMETIC" && (
            <section className={sectionClass}>
              <SectionHeading
                icon={Sparkles}
                title="Cosmetic information"
                description="Additional product information for cosmetics."
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="Product type"
                  value={form.cosmeticDetails.productType}
                  onChange={(value) =>
                    updateDetails(
                      "cosmeticDetails",
                      "productType",
                      value
                    )
                  }
                  placeholder="e.g. Moisturizer"
                />

                <FormField
                  label="Skin type"
                  value={form.cosmeticDetails.skinType}
                  onChange={(value) =>
                    updateDetails(
                      "cosmeticDetails",
                      "skinType",
                      value
                    )
                  }
                  placeholder="e.g. Dry, Oily, All"
                />

                <FormField
                  label="Hair type"
                  value={form.cosmeticDetails.hairType}
                  onChange={(value) =>
                    updateDetails(
                      "cosmeticDetails",
                      "hairType",
                      value
                    )
                  }
                  placeholder="Optional"
                />

                <FormField
                  label="Shade"
                  value={form.cosmeticDetails.shade}
                  onChange={(value) =>
                    updateDetails(
                      "cosmeticDetails",
                      "shade",
                      value
                    )
                  }
                  placeholder="Optional"
                />

                <FormField
                  label="Net content"
                  value={form.cosmeticDetails.netContent}
                  onChange={(value) =>
                    updateDetails(
                      "cosmeticDetails",
                      "netContent",
                      value
                    )
                  }
                  placeholder="e.g. 250"
                  type="number"
                  min="0"
                  step="0.001"
                />

                <FormField
                  label="Net content unit"
                  value={form.cosmeticDetails.netContentUnit}
                  onChange={(value) =>
                    updateDetails(
                      "cosmeticDetails",
                      "netContentUnit",
                      value
                    )
                  }
                  placeholder="e.g. ml, g"
                />
              </div>

              <div className="mt-4">
                <label className={labelClass}>
                  Ingredients
                </label>

                <textarea
                  value={form.cosmeticDetails.ingredients}
                  onChange={(event) =>
                    updateDetails(
                      "cosmeticDetails",
                      "ingredients",
                      event.target.value
                    )
                  }
                  rows={3}
                  maxLength={2000}
                  placeholder="Optional ingredients..."
                  className="w-full resize-y rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </section>
          )}

          {/* GENERAL PROFILE */}
          {form.categoryId && profile === "GENERAL" && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300">
              This category uses the general product profile. No additional profile information is required.
            </div>
          )}

          {!form.categoryId && (
            <div className="rounded-xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
              Select a category to display the appropriate product information fields.
            </div>
          )}

          {/* UNITS — CREATE MODE ONLY */}
          {!isEditing && (
            <section className={sectionClass}>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <SectionHeading
                  icon={Package}
                  title="Product units"
                  description="Define how this product is measured, purchased and sold."
                />

                <button
                  type="button"
                  onClick={addUnit}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-green-200 px-3 text-sm font-medium text-green-700 transition hover:bg-green-50 dark:border-green-900 dark:text-green-400 dark:hover:bg-green-950/30"
                >
                  <Plus size={16} />
                  Add unit
                </button>
              </div>

              <div className="space-y-4">
                {form.units.map((unit, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                          {index + 1}
                        </span>

                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                          Unit {index + 1}
                        </span>

                        {unit.isBaseUnit && (
                          <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-950/40 dark:text-green-400">
                            Base unit
                          </span>
                        )}
                      </div>

                      {form.units.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeUnit(index)}
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                          aria-label={`Remove unit ${index + 1}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField
                        label="Unit name"
                        value={unit.name}
                        onChange={(value) =>
                          updateUnit(index, "name", value)
                        }
                        placeholder="e.g. Tablet, Box, Bottle"
                        required
                      />

                      <FormField
                        label="Abbreviation"
                        value={unit.abbreviation}
                        onChange={(value) =>
                          updateUnit(index, "abbreviation", value)
                        }
                        placeholder="e.g. tab, box"
                      />

                      <FormField
                        label="Barcode"
                        value={unit.barcode}
                        onChange={(value) =>
                          updateUnit(index, "barcode", value)
                        }
                        placeholder="Optional barcode"
                      />

                      <FormField
                        label="Conversion to base unit"
                        value={unit.conversionToBaseUnit}
                        onChange={(value) =>
                          updateUnit(
                            index,
                            "conversionToBaseUnit",
                            value
                          )
                        }
                        placeholder="e.g. 10"
                        type="number"
                        min="0"
                        step="0.000001"
                        disabled={unit.isBaseUnit}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
                      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input
                          type="radio"
                          checked={unit.isBaseUnit}
                          onChange={() => setBaseUnit(index)}
                          className="accent-green-700"
                        />
                        Base unit
                      </label>

                      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={unit.isSellable}
                          onChange={(event) =>
                            updateUnit(
                              index,
                              "isSellable",
                              event.target.checked
                            )
                          }
                          className="accent-green-700"
                        />
                        Sellable
                      </label>

                      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={unit.isPurchasable}
                          onChange={(event) =>
                            updateUnit(
                              index,
                              "isPurchasable",
                              event.target.checked
                            )
                          }
                          className="accent-green-700"
                        />
                        Purchasable
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              {errors.units && (
                <p className="mt-3 text-sm text-red-600 dark:text-red-400">
                  {errors.units}
                </p>
              )}

              <p className="mt-4 text-xs leading-5 text-gray-500 dark:text-gray-400">
                The base unit represents one smallest unit of stock.
                For example, if Tablet is the base unit, a Box
                containing 100 tablets should have a conversion
                factor of 100.
              </p>
            </section>
          )}

          {isEditing && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
              Product units are managed separately. Saving these
              changes will not modify existing units or inventory.
            </div>
          )}
        </form>
      )}
    </AppDialog>
  );
}

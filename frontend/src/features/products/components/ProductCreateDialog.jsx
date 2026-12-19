"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Package,
  Pill,
  Sparkles,
  AlertCircle,
  Search,
  Check,
  Loader2,
  X,
  Globe,
  Database,
} from "lucide-react";

import AppDialog from "@/components/ui/AppDialog";
import Select from "@/components/ui/Select";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

import {
  useCategories,
  useSubcategories,
  useBrands,
} from "../hooks/useProductReferences";

import { useProductMutations } from "../hooks/useProductMutations";
import { useProducts } from "../hooks/useProducts";

// --------------------------------------------------
// INITIAL FORM
// --------------------------------------------------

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

// --------------------------------------------------
// MAP EXISTING PRODUCT TO FORM
// --------------------------------------------------

function mapProductToForm(product) {
  return {
    ...initialForm(),

    name: product.name ?? "",
    sku: product.sku ?? "",
    description: product.description ?? "",

    categoryId: product.categoryId ?? product.category?.id ?? "",
    subcategoryId:
      product.subcategoryId ?? product.subcategory?.id ?? "",
    brandId: product.brandId ?? product.brand?.id ?? "",

    reorderLevel: String(product.reorderLevel ?? "10"),

    medicineDetails: {
      genericName: product.medicineDetails?.genericName ?? "",
      strength: product.medicineDetails?.strength ?? "",
      dosageForm: product.medicineDetails?.dosageForm ?? "",
      requiresPrescription:
        product.medicineDetails?.requiresPrescription ?? false,
    },

    cosmeticDetails: {
      productType: product.cosmeticDetails?.productType ?? "",
      skinType: product.cosmeticDetails?.skinType ?? "",
      hairType: product.cosmeticDetails?.hairType ?? "",
      ingredients: product.cosmeticDetails?.ingredients ?? "",
      shade: product.cosmeticDetails?.shade ?? "",
      netContent:
        product.cosmeticDetails?.netContent == null
          ? ""
          : String(product.cosmeticDetails.netContent),
      netContentUnit:
        product.cosmeticDetails?.netContentUnit ?? "",
    },

    units: [],
  };
}

// --------------------------------------------------
// ONLINE MEDICINE CATALOG
// --------------------------------------------------

function normalizeMedicineResult(item) {
  const openfda = item.openfda ?? {};
  const ingredients = item.active_ingredients ?? [];

  const brandName =
    item.brand_name ??
    openfda.brand_name?.[0] ??
    "";

  const genericName =
    item.generic_name ??
    openfda.generic_name?.[0] ??
    ingredients
      .map((ingredient) => ingredient.name)
      .filter(Boolean)
      .join(", ");

  const dosageForm =
    item.dosage_form ??
    openfda.dosage_form?.[0] ??
    "";

  const strength = ingredients
    .map((ingredient) => ingredient.strength)
    .filter(Boolean)
    .join(" + ");

  const name = brandName || genericName;

  if (!name) return null;

  return {
    id: [
      name,
      genericName,
      dosageForm,
      strength,
    ].join("-").toLowerCase(),

    name,
    brandName,
    genericName,
    dosageForm,
    strength,

    manufacturer:
      item.labeler_name ??
      openfda.manufacturer_name?.[0] ??
      "",

    route:
      item.route?.[0] ??
      openfda.route?.[0] ??
      "",

    source: "ONLINE",
  };
}

async function searchOnlineMedicines(searchTerm, signal) {
  const safeTerm = searchTerm
    .trim()
    .replace(/[\\"]/g, "")
    .slice(0, 80);

  if (safeTerm.length < 2) return [];

  const searchQuery =
    `brand_name:${safeTerm} OR generic_name:${safeTerm}`;

  const params = new URLSearchParams({
    search: searchQuery,
    limit: "20",
  });

  const response = await fetch(
    `https://api.fda.gov/drug/ndc.json?${params.toString()}`,
    { signal }
  );

  if (response.status === 404) return [];

  if (!response.ok) {
    throw new Error("Online medicine search is temporarily unavailable.");
  }

  const data = await response.json();

  const normalized = (data.results ?? [])
    .map(normalizeMedicineResult)
    .filter(Boolean);

  const unique = new Map();

  for (const item of normalized) {
    const key = [
      item.name.toLowerCase(),
      item.genericName.toLowerCase(),
      item.dosageForm.toLowerCase(),
      item.strength.toLowerCase(),
    ].join("|");

    if (!unique.has(key)) {
      unique.set(key, item);
    }
  }

  return Array.from(unique.values()).slice(0, 8);
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const inputClass =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

const sectionClass =
  "rounded-2xl border border-gray-200 p-5 dark:border-gray-700";

// --------------------------------------------------
// FORM FIELD
// --------------------------------------------------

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
        {required && <span className="ml-1 text-red-500">*</span>}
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

// --------------------------------------------------
// SECTION HEADING
// --------------------------------------------------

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

// --------------------------------------------------
// PRODUCT CREATE / EDIT DIALOG
// --------------------------------------------------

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
  const [submitError, setSubmitError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const [onlineMedicines, setOnlineMedicines] = useState([]);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [onlineSearchError, setOnlineSearchError] = useState("");

  // --------------------------------------------------
  // REFERENCE QUERIES
  // --------------------------------------------------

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

  // --------------------------------------------------
  // SEARCH DEBOUNCE
  // --------------------------------------------------

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchTerm]);

  // --------------------------------------------------
  // SELECTED CATEGORY
  // --------------------------------------------------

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

  // --------------------------------------------------
  // DATABASE PRODUCT SEARCH
  // --------------------------------------------------

  const {
    data: matchingProducts,
    isLoading: productsSearching,
    isFetching: productsFetching,
  } = useProducts(
    {
      search: debouncedSearch,
      status: "ACTIVE",
      limit: 8,
      page: 1,
    },
    open &&
      !isEditing &&
      showSuggestions &&
      debouncedSearch.length >= 2
  );

  const autocompleteProducts =
    matchingProducts?.products ?? [];

  // --------------------------------------------------
  // ONLINE MEDICINE SEARCH
  // --------------------------------------------------

  useEffect(() => {
    if (
      !open ||
      isEditing ||
      !showSuggestions ||
      profile !== "MEDICINE" ||
      debouncedSearch.length < 2
    ) {
      setOnlineMedicines([]);
      setOnlineSearching(false);
      setOnlineSearchError("");
      return;
    }

    const controller = new AbortController();

    const runSearch = async () => {
      setOnlineSearching(true);
      setOnlineSearchError("");

      try {
        const results = await searchOnlineMedicines(
          debouncedSearch,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setOnlineMedicines(results);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setOnlineMedicines([]);

          setOnlineSearchError(
            "Online catalog could not be reached. You can still create the product manually."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setOnlineSearching(false);
        }
      }
    };

    runSearch();

    return () => controller.abort();
  }, [
    open,
    isEditing,
    showSuggestions,
    profile,
    debouncedSearch,
  ]);

  // --------------------------------------------------
  // MUTATIONS
  // --------------------------------------------------

  const { create, update } = useProductMutations();

  const isSaving = create.isPending || update.isPending;

  // --------------------------------------------------
  // ACTIVE REFERENCE DATA
  // --------------------------------------------------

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

  // --------------------------------------------------
  // RESET / PREFILL FORM
  // --------------------------------------------------

  useEffect(() => {
    if (!open) {
      setForm(initialForm());
      setErrors({});
      setSubmitError("");
      setSearchTerm("");
      setDebouncedSearch("");
      setShowSuggestions(false);
      setSelectedTemplate(null);
      setOnlineMedicines([]);
      setOnlineSearchError("");
      return;
    }

    if (productLoading) return;

    if (product) {
      setForm(mapProductToForm(product));
      setErrors({});
      setSubmitError("");
      setSearchTerm(product.name ?? "");
      setShowSuggestions(false);
      setSelectedTemplate(null);
    } else {
      setForm(initialForm());
      setErrors({});
      setSubmitError("");
      setSearchTerm("");
      setDebouncedSearch("");
      setShowSuggestions(false);
      setSelectedTemplate(null);
    }
  }, [open, product, productLoading]);

  // --------------------------------------------------
  // FIELD HANDLERS
  // --------------------------------------------------

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setSubmitError("");
  };

  const updateDetails = (group, field, value) => {
    setForm((current) => ({
      ...current,
      [group]: {
        ...current[group],
        [field]: value,
      },
    }));

    setSubmitError("");
  };

  // --------------------------------------------------
  // SELECT DATABASE PRODUCT TEMPLATE
  // --------------------------------------------------

  const handleSelectDatabaseTemplate = (existingProduct) => {
    const mappedForm = mapProductToForm(existingProduct);

    setForm({
      ...mappedForm,
      sku: "",
      units: [createInitialUnit()],
    });

    setSearchTerm(existingProduct.name ?? "");
    setDebouncedSearch(existingProduct.name ?? "");

    setSelectedTemplate({
      ...existingProduct,
      source: "DATABASE",
    });

    setShowSuggestions(false);
    setOnlineMedicines([]);
    setErrors({});
    setSubmitError("");
  };

  // --------------------------------------------------
  // SELECT ONLINE MEDICINE TEMPLATE
  // --------------------------------------------------

  const handleSelectOnlineMedicine = (medicine) => {
    setForm((current) => ({
      ...current,

      name: medicine.name,
      sku: "",
      units: [createInitialUnit()],

      medicineDetails: {
        ...current.medicineDetails,

        genericName:
          medicine.genericName ||
          current.medicineDetails.genericName,

        strength:
          medicine.strength ||
          current.medicineDetails.strength,

        dosageForm:
          medicine.dosageForm ||
          current.medicineDetails.dosageForm,

        requiresPrescription:
          current.medicineDetails.requiresPrescription,
      },
    }));

    setSearchTerm(medicine.name);
    setDebouncedSearch(medicine.name);

    setSelectedTemplate({
      ...medicine,
      source: "ONLINE",
    });

    setShowSuggestions(false);
    setOnlineMedicines([]);
    setErrors({});
    setSubmitError("");
  };

  // --------------------------------------------------
  // CLEAR TEMPLATE
  // --------------------------------------------------

  const clearSelectedTemplate = () => {
    setSelectedTemplate(null);
    setSearchTerm("");
    setDebouncedSearch("");
    setShowSuggestions(false);
    setOnlineMedicines([]);
    setOnlineSearchError("");
    setForm(initialForm());
    setErrors({});
    setSubmitError("");
  };

  // --------------------------------------------------
  // UNIT HANDLERS
  // --------------------------------------------------

  const updateUnit = (index, field, value) => {
    setForm((current) => ({
      ...current,
      units: current.units.map((unit, unitIndex) =>
        unitIndex === index
          ? { ...unit, [field]: value }
          : unit
      ),
    }));

    setErrors((current) => ({
      ...current,
      units: "",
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

  // --------------------------------------------------
  // FORM VALIDATION
  // --------------------------------------------------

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
        nextErrors.units = "Select exactly one base unit.";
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
        nextErrors.units = "Unit barcodes must be unique.";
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

  // --------------------------------------------------
  // SUBMIT
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    if (!validate()) {
      setSubmitError(
        "Please correct the highlighted form errors before saving."
      );
      return;
    }

    if (!profile) {
      setSubmitError(
        "Please select a valid product category."
      );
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

    // --------------------------------------------------
    // EDIT RELATION CHANGES
    // --------------------------------------------------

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

    // --------------------------------------------------
    // PROFILE DETAILS
    // --------------------------------------------------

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

    // --------------------------------------------------
    // SAVE
    // --------------------------------------------------

    try {
      if (isEditing) {
        await update.mutateAsync({
          id: product.id,
          data: payload,
        });
      } else {
        await create.mutateAsync(payload);
      }

      onOpenChange(false);
    } catch (error) {
      setSubmitError(
        error.message || "Unable to save product. Please try again."
      );
    }
  };

  // --------------------------------------------------
  // SELECT OPTIONS
  // --------------------------------------------------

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

  const isSearching =
    productsSearching ||
    productsFetching ||
    onlineSearching;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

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
          {/* SUBMIT ERROR */}

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400"
            >
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />

              <p>{submitError}</p>
            </div>
          )}

          {/* BASIC INFORMATION */}

          <section className={sectionClass}>
            <SectionHeading
              icon={Package}
              title="Basic information"
              description="Enter the product identity and classification."
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* PRODUCT NAME AUTOCOMPLETE */}

              <div className="relative">
                <label className={labelClass}>
                  Product name
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) => {
                      const value = event.target.value;

                      updateField("name", value);
                      setSearchTerm(value);
                      setSelectedTemplate(null);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => {
                      if (
                        !isEditing &&
                        form.name.trim().length >= 2
                      ) {
                        setSearchTerm(form.name);
                        setShowSuggestions(true);
                      }
                    }}
                    placeholder="Type product name to search..."
                    required
                    className={`${inputClass} pr-10`}
                  />

                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {isSearching ? (
                      <Loader2
                        size={17}
                        className="animate-spin text-gray-400"
                      />
                    ) : (
                      <Search
                        size={17}
                        className="text-gray-400"
                      />
                    )}
                  </div>
                </div>

                {/* SELECTED TEMPLATE */}

                {selectedTemplate && (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-3 py-2 dark:border-green-900 dark:bg-green-950/30">
                    <div className="flex min-w-0 items-center gap-2">
                      <Check
                        size={16}
                        className="shrink-0 text-green-600 dark:text-green-400"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-green-800 dark:text-green-300">
                          {selectedTemplate.source === "ONLINE"
                            ? "Online medicine selected"
                            : "Your product template selected"}
                        </p>

                        <p className="truncate text-xs text-green-700 dark:text-green-400">
                          {selectedTemplate.name}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={clearSelectedTemplate}
                      className="rounded-lg p-1.5 text-green-700 transition hover:bg-green-100 dark:text-green-400 dark:hover:bg-green-900/40"
                      title="Clear template"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {/* AUTOCOMPLETE RESULTS */}

                {!isEditing &&
                  showSuggestions &&
                  debouncedSearch.length >= 2 && (
                    <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">
                      {isSearching && (
                        <div className="flex items-center justify-center gap-2 px-4 py-5 text-sm text-gray-500 dark:text-gray-400">
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                          Searching product catalogs...
                        </div>
                      )}

                      {/* DATABASE RESULTS */}

                      {!productsSearching &&
                        !productsFetching &&
                        autocompleteProducts.length > 0 && (
                          <div>
                            <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-2 dark:border-gray-800 dark:bg-gray-950">
                              <Database
                                size={14}
                                className="text-green-700 dark:text-green-400"
                              />

                              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                                Your pharmacy products
                              </span>
                            </div>

                            <div className="max-h-52 overflow-y-auto">
                              {autocompleteProducts.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() =>
                                    handleSelectDatabaseTemplate(item)
                                  }
                                  className="flex w-full items-start gap-3 border-b border-gray-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-green-50 dark:border-gray-800 dark:hover:bg-green-950/20"
                                >
                                  <div className="mt-0.5 rounded-lg bg-gray-100 p-2 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                    <Package size={16} />
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                      {item.name}
                                    </p>

                                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                      {item.sku && (
                                        <span>SKU: {item.sku}</span>
                                      )}

                                      {item.brand?.name && (
                                        <span>
                                          Brand: {item.brand.name}
                                        </span>
                                      )}

                                      {item.category?.name && (
                                        <span>
                                          {item.category.name}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <span className="shrink-0 self-center text-xs font-medium text-green-700 dark:text-green-400">
                                    Use template
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {/* ONLINE MEDICINE RESULTS */}

                      {profile === "MEDICINE" &&
                        !onlineSearching &&
                        onlineMedicines.length > 0 && (
                          <div>
                            <div className="flex items-center gap-2 border-y border-gray-100 bg-gray-50 px-4 py-2 dark:border-gray-800 dark:bg-gray-950">
                              <Globe
                                size={14}
                                className="text-blue-600 dark:text-blue-400"
                              />

                              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                                Online medicine catalog
                              </span>

                              <span className="ml-auto text-[10px] text-gray-400">
                                FDA NDC
                              </span>
                            </div>

                            <div className="max-h-60 overflow-y-auto">
                              {onlineMedicines.map((medicine) => (
                                <button
                                  key={medicine.id}
                                  type="button"
                                  onClick={() =>
                                    handleSelectOnlineMedicine(medicine)
                                  }
                                  className="flex w-full items-start gap-3 border-b border-gray-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-blue-50 dark:border-gray-800 dark:hover:bg-blue-950/20"
                                >
                                  <div className="mt-0.5 rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                                    <Pill size={16} />
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                      {medicine.name}
                                    </p>

                                    {medicine.genericName && (
                                      <p className="mt-1 truncate text-xs text-gray-600 dark:text-gray-400">
                                        Generic: {medicine.genericName}
                                      </p>
                                    )}

                                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                      {medicine.strength && (
                                        <span>{medicine.strength}</span>
                                      )}

                                      {medicine.dosageForm && (
                                        <span>{medicine.dosageForm}</span>
                                      )}

                                      {medicine.manufacturer && (
                                        <span>
                                          {medicine.manufacturer}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <span className="shrink-0 self-center text-xs font-medium text-blue-700 dark:text-blue-400">
                                    Use
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {/* NO RESULTS */}

                      {!productsSearching &&
                        !productsFetching &&
                        autocompleteProducts.length === 0 &&
                        !onlineSearching &&
                        onlineMedicines.length === 0 && (
                          <div className="px-4 py-5 text-center">
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              No matching catalog products found
                            </p>

                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              You can still create this product manually.
                            </p>
                          </div>
                        )}

                      {/* ONLINE SEARCH ERROR */}

                      {onlineSearchError && (
                        <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
                          <p className="text-xs text-amber-700 dark:text-amber-400">
                            {onlineSearchError}
                          </p>
                        </div>
                      )}

                      {/* MEDICINE PROFILE NOTICE */}

                      {profile !== "MEDICINE" && (
                        <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Select a medicine category to search the online medicine catalog.
                          </p>
                        </div>
                      )}

                      {/* CLOSE */}

                      <div className="border-t border-gray-100 bg-gray-50 px-4 py-2 dark:border-gray-800 dark:bg-gray-950">
                        <button
                          type="button"
                          onClick={() => setShowSuggestions(false)}
                          className="text-xs font-medium text-gray-500 transition hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
                        >
                          Close suggestions
                        </button>
                      </div>
                    </div>
                  )}

                {selectedTemplate && (
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Details were copied. Review them, enter a unique SKU,
                    and configure your pharmacy's units.
                  </p>
                )}

                {errors.name && (
                  <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                    {errors.name}
                  </p>
                )}
              </div>

              {/* SKU */}

              <FormField
                label="SKU"
                value={form.sku}
                onChange={(value) => updateField("sku", value)}
                placeholder="e.g. PARA-500-001"
                required
              />

              {/* CATEGORY */}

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

                  setOnlineMedicines([]);
                  setOnlineSearchError("");
                  setSubmitError("");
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

              {/* SUBCATEGORY */}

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
                  !form.categoryId || subcategoriesLoading
                }
                isLoading={subcategoriesLoading}
                isClearable
                error={errors.subcategoryId}
              />

              {/* BRAND */}

              <Select
                label="Brand"
                options={brandOptions}
                value={selectedBrandOption}
                onChange={(option) =>
                  updateField("brandId", option?.value ?? "")
                }
                placeholder="Select brand (optional)"
                isLoading={brandsLoading}
                isDisabled={brandsLoading}
                isClearable
              />

              {/* REORDER LEVEL */}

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

            {/* DESCRIPTION */}

            <div className="mt-4">
              <label className={labelClass}>
                Description
              </label>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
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
                    updateDetails("medicineDetails", "genericName", value)
                  }
                  placeholder="e.g. Paracetamol"
                />

                <FormField
                  label="Strength"
                  value={form.medicineDetails.strength}
                  onChange={(value) =>
                    updateDetails("medicineDetails", "strength", value)
                  }
                  placeholder="e.g. 500mg"
                />

                <FormField
                  label="Dosage form"
                  value={form.medicineDetails.dosageForm}
                  onChange={(value) =>
                    updateDetails("medicineDetails", "dosageForm", value)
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

              {selectedTemplate?.source === "ONLINE" && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                  Online catalog information is a starting point only.
                  Verify the medicine's actual strength, dosage form,
                  brand, and prescription status before saving.
                </div>
              )}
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
                    updateDetails("cosmeticDetails", "productType", value)
                  }
                  placeholder="e.g. Moisturizer"
                />

                <FormField
                  label="Skin type"
                  value={form.cosmeticDetails.skinType}
                  onChange={(value) =>
                    updateDetails("cosmeticDetails", "skinType", value)
                  }
                  placeholder="e.g. Dry, Oily, All"
                />

                <FormField
                  label="Hair type"
                  value={form.cosmeticDetails.hairType}
                  onChange={(value) =>
                    updateDetails("cosmeticDetails", "hairType", value)
                  }
                  placeholder="Optional"
                />

                <FormField
                  label="Shade"
                  value={form.cosmeticDetails.shade}
                  onChange={(value) =>
                    updateDetails("cosmeticDetails", "shade", value)
                  }
                  placeholder="Optional"
                />

                <FormField
                  label="Net content"
                  value={form.cosmeticDetails.netContent}
                  onChange={(value) =>
                    updateDetails("cosmeticDetails", "netContent", value)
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
              This category uses the general product profile.
              No additional profile information is required.
            </div>
          )}

          {!form.categoryId && (
            <div className="rounded-xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
              Select a category to display the appropriate
              product information fields.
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

          {/* EDIT MODE NOTICE */}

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
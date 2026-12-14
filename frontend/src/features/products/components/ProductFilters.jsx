
"use client";

import { ArrowUpDown } from "lucide-react";

import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";

export default function ProductFilters({
  search = "",
  onSearchChange,

  categoryId = "",
  onCategoryChange,
  categoryOptions = [],
  categoriesLoading = false,

  subcategoryId = "",
  onSubcategoryChange,
  subcategoryOptions = [],
  subcategoriesLoading = false,

  brandId = "",
  onBrandChange,
  brandOptions = [],
  brandsLoading = false,

  productProfile = "",
  onProfileChange,

  status = "ALL",
  onStatusChange,

  sortBy = "createdAt",
  onSortChange,

  sortOrder = "desc",
  onSortOrderChange,
}) {
  const safeCategoryOptions = Array.isArray(categoryOptions)
    ? categoryOptions
    : [];

  const safeSubcategoryOptions = Array.isArray(subcategoryOptions)
    ? subcategoryOptions
    : [];

  const safeBrandOptions = Array.isArray(brandOptions)
    ? brandOptions
    : [];

  const profileOptions = [
    { value: "", label: "All product types" },
    { value: "MEDICINE", label: "Medicine" },
    { value: "COSMETIC", label: "Cosmetic" },
    { value: "GENERAL", label: "General" },
  ];

  const statusOptions = [
    { value: "ALL", label: "All statuses" },
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
  ];

  const sortOptions = [
    { value: "createdAt", label: "Recently added" },
    { value: "updatedAt", label: "Recently updated" },
    { value: "name", label: "Product name" },
    { value: "sku", label: "SKU" },
    { value: "reorderLevel", label: "Reorder level" },
  ];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-4">
        <h2 className="font-semibold text-gray-900 dark:text-white">
          Find products
        </h2>

        <p className="text-sm text-gray-500 dark:text-gray-400">
          Search and filter the product catalogue.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="md:col-span-2 xl:col-span-3">
          <SearchInput
            label="Search products"
            value={search}
            onChange={onSearchChange}
            placeholder="Search name, SKU, generic name, barcode..."
          />
        </div>

        {/* CATEGORY */}
        <Select
          label="Category"
          options={safeCategoryOptions}
          value={
            safeCategoryOptions.find(
              (option) => option.value === categoryId
            ) ?? null
          }
          onChange={(option) => onCategoryChange(option?.value ?? "")}
          placeholder="All categories"
          isClearable
          isSearchable
          isLoading={categoriesLoading}
          noOptionsMessage={() => "No categories found"}
        />

        {/* SUBCATEGORY */}
        <Select
          label="Subcategory"
          options={safeSubcategoryOptions}
          value={
            safeSubcategoryOptions.find(
              (option) => option.value === subcategoryId
            ) ?? null
          }
          onChange={(option) => onSubcategoryChange(option?.value ?? "")}
          placeholder={
            categoryId ? "All subcategories" : "Select a category first"
          }
          isClearable
          isSearchable
          isDisabled={!categoryId}
          isLoading={subcategoriesLoading}
          noOptionsMessage={() => "No subcategories found"}
        />

        {/* BRAND */}
        <Select
          label="Brand"
          options={safeBrandOptions}
          value={
            safeBrandOptions.find(
              (option) => option.value === brandId
            ) ?? null
          }
          onChange={(option) => onBrandChange(option?.value ?? "")}
          placeholder="All brands"
          isClearable
          isSearchable
          isLoading={brandsLoading}
          noOptionsMessage={() => "No brands found"}
        />

        {/* PRODUCT TYPE */}
        <Select
          label="Product type"
          options={profileOptions}
          value={
            profileOptions.find(
              (option) => option.value === productProfile
            ) ?? profileOptions[0]
          }
          onChange={(option) => onProfileChange(option?.value ?? "")}
          isSearchable={false}
          isClearable={false}
        />

        {/* STATUS */}
        <Select
          label="Status"
          options={statusOptions}
          value={
            statusOptions.find(
              (option) => option.value === status
            ) ?? statusOptions[0]
          }
          onChange={(option) => onStatusChange(option?.value ?? "ALL")}
          isSearchable={false}
          isClearable={false}
        />

        {/* SORT BY */}
        <Select
          label="Sort products by"
          options={sortOptions}
          value={
            sortOptions.find(
              (option) => option.value === sortBy
            ) ?? sortOptions[0]
          }
          onChange={(option) => option && onSortChange(option.value)}
          isSearchable={false}
          isClearable={false}
        />

        {/* SORT DIRECTION */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Sort direction
          </span>

         <button
  type="button"
  onClick={() =>
    onSortOrderChange(sortOrder === "asc" ? "desc" : "asc")
  }
  className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
>
  <ArrowUpDown size={16} />
  {sortOrder === "asc" ? "Ascending" : "Descending"}
</button>
        </div>
      </div>
    </div>
  );
}


"use client";

import { RotateCcw } from "lucide-react";

import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";

export default function InventoryFilters({
  search = "",
  onSearchChange,

  categoryId = "",
  onCategoryChange,

  inventory = [],

  status = "ALL",
  onStatusChange,

  stockStatus = "ALL",
  onStockStatusChange,

  onClear,
  hasActiveFilters = false,
}) {
  // BUILD CATEGORY OPTIONS FROM INVENTORY DATA
  const categoryOptions = [
    ...new Map(
      inventory
        .filter((product) => product.category?.id)
        .map((product) => [
          product.category.id,
          {
            value: product.category.id,
            label: product.category.name,
          },
        ])
    ).values(),
  ].sort((a, b) => a.label.localeCompare(b.label));

  const statusOptions = [
    { value: "ALL", label: "All statuses" },
    { value: "ACTIVE", label: "Active products" },
    { value: "INACTIVE", label: "Inactive products" },
  ];

  const stockStatusOptions = [
    { value: "ALL", label: "All stock levels" },
    { value: "LOW_STOCK", label: "Low stock" },
    { value: "OUT_OF_STOCK", label: "Out of stock" },
    { value: "IN_STOCK", label: "In stock" },
  ];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Find inventory
          </h2>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Search products and filter available stock.
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <RotateCcw size={15} />
            Clear filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* SEARCH */}
        <div className="md:col-span-2 xl:col-span-4">
          <SearchInput
            label="Search inventory"
            value={search}
            onChange={onSearchChange}
            placeholder="Search product name, SKU, generic name or brand..."
          />
        </div>

        {/* CATEGORY */}
        <Select
          label="Category"
          options={categoryOptions}
          value={
            categoryOptions.find(
              (option) => option.value === categoryId
            ) ?? null
          }
          onChange={(option) =>
            onCategoryChange(option?.value ?? "")
          }
          placeholder="All categories"
          isClearable
          isSearchable
          noOptionsMessage={() => "No categories found"}
        />

        {/* PRODUCT STATUS */}
        <Select
          label="Product status"
          options={statusOptions}
          value={
            statusOptions.find(
              (option) => option.value === status
            ) ?? statusOptions[0]
          }
          onChange={(option) =>
            onStatusChange(option?.value ?? "ALL")
          }
          isSearchable={false}
          isClearable={false}
        />

        {/* STOCK STATUS */}
        <Select
          label="Stock status"
          options={stockStatusOptions}
          value={
            stockStatusOptions.find(
              (option) => option.value === stockStatus
            ) ?? stockStatusOptions[0]
          }
          onChange={(option) =>
            onStockStatusChange(option?.value ?? "ALL")
          }
          isSearchable={false}
          isClearable={false}
        />
      </div>
    </div>
  );
}

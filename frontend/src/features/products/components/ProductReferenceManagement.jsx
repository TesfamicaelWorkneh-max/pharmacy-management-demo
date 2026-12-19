
"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Layers3,
  FolderTree,
  Tag,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useAuthStore } from "@/stores/auth.store";
import AppDialog from "@/components/ui/AppDialog";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";

import {
  useCategories,
  useBrands,
} from "../hooks/useProductReferences";

import {
  useAllSubcategories,
  usePaginatedCategories,
  usePaginatedSubcategories,
  useCategoryMutations,
  useSubcategoryMutations,
} from "../hooks/useCategoryManagement";

import {
  usePaginatedBrands,
  useBrandMutations,
} from "../hooks/useBrandManagement";

import CategoryTable from "./CategoryTable";
import SubcategoryTable from "./SubcategoryTable";
import BrandTable from "./BrandTable";

import CategoryFormDialog from "./CategoryFormDialog";
import SubcategoryFormDialog from "./SubcategoryFormDialog";
import BrandFormDialog from "./BrandFormDialog";

const PAGE_SIZE = 10;

export default function ProductReferenceManagement() {
  const user = useAuthStore((state) => state.user);
  const isManager = user?.role === "MANAGER";

  const [activeTab, setActiveTab] = useState("categories");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [page, setPage] = useState(1);

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [subcategoryDialogOpen, setSubcategoryDialogOpen] = useState(false);
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);

  const [editingCategory, setEditingCategory] = useState(null);
  const [editingSubcategory, setEditingSubcategory] = useState(null);
  const [editingBrand, setEditingBrand] = useState(null);

  const [confirmation, setConfirmation] = useState(null);
  const [pendingSubcategoryMove, setPendingSubcategoryMove] = useState(null);

  const searchTerm = search.trim();

  // --------------------------------------------------
  // FULL LOOKUP QUERIES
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
  } = useAllSubcategories();

  // --------------------------------------------------
  // PAGINATED MANAGEMENT QUERIES
  // --------------------------------------------------

  const {
    data: paginatedCategoryData,
    isLoading: paginatedCategoriesLoading,
    isFetching: paginatedCategoriesFetching,
    isError: paginatedCategoriesError,
  } = usePaginatedCategories({
    page,
    limit: PAGE_SIZE,
    search: activeTab === "categories" ? searchTerm : "",
    status: "ALL",
  });

  const {
    data: paginatedSubcategoryData,
    isLoading: paginatedSubcategoriesLoading,
    isFetching: paginatedSubcategoriesFetching,
    isError: paginatedSubcategoriesError,
  } = usePaginatedSubcategories({
    page,
    limit: PAGE_SIZE,
    search: activeTab === "subcategories" ? searchTerm : "",
    categoryId:
      activeTab === "subcategories" ? categoryFilter?.value : undefined,
    status: "ALL",
  });

  const {
    data: paginatedBrandData,
    isLoading: paginatedBrandsLoading,
    isFetching: paginatedBrandsFetching,
    isError: paginatedBrandsError,
  } = usePaginatedBrands({
    page,
    limit: PAGE_SIZE,
    search: activeTab === "brands" ? searchTerm : "",
    status: "ALL",
  });

  const paginatedCategories = paginatedCategoryData?.categories ?? [];
  const paginatedSubcategories = paginatedSubcategoryData?.subcategories ?? [];
  const paginatedBrands = paginatedBrandData?.brands ?? [];

  const categoryPagination = paginatedCategoryData?.pagination;
  const subcategoryPagination = paginatedSubcategoryData?.pagination;
  const brandPagination = paginatedBrandData?.pagination;

  const activePagination =
    activeTab === "categories"
      ? categoryPagination
      : activeTab === "subcategories"
        ? subcategoryPagination
        : brandPagination;

  const activeFetching =
    activeTab === "categories"
      ? paginatedCategoriesFetching
      : activeTab === "subcategories"
        ? paginatedSubcategoriesFetching
        : paginatedBrandsFetching;

  // --------------------------------------------------
  // MUTATIONS
  // --------------------------------------------------

  const categoryMutations = useCategoryMutations();
  const subcategoryMutations = useSubcategoryMutations();
  const brandMutations = useBrandMutations();

  // --------------------------------------------------
  // CATEGORY OPTIONS
  // --------------------------------------------------

  const categoryOptions = useMemo(
    () =>
      categories
        .filter((category) => category.isActive)
        .map((category) => ({
          value: category.id,
          label: category.name,
        })),
    [categories]
  );

  // --------------------------------------------------
  // SEARCH AND PAGINATION
  // --------------------------------------------------

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategoryFilterChange = (value) => {
    setCategoryFilter(value);
    setPage(1);
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearch("");
    setCategoryFilter(null);
    setPage(1);
  };

  const handlePreviousPage = () => {
    setPage((current) => Math.max(1, current - 1));
  };

  const handleNextPage = () => {
    setPage((current) =>
      Math.min(activePagination?.totalPages || 1, current + 1)
    );
  };

  // --------------------------------------------------
  // CATEGORY FORM
  // --------------------------------------------------

  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryDialogOpen(true);
  };

  const openEditCategory = (category) => {
    setEditingCategory(category);
    setCategoryDialogOpen(true);
  };

  const handleCategorySubmit = async (data) => {
    try {
      if (editingCategory) {
        await categoryMutations.update.mutateAsync({
          id: editingCategory.id,
          data,
        });

        toast.success("Category updated successfully.");
      } else {
        await categoryMutations.create.mutateAsync(data);
        toast.success("Category created successfully.");
      }

      setCategoryDialogOpen(false);
      setEditingCategory(null);
    } catch (error) {
      toast.error(error.message || "Could not save category.");
    }
  };

  // --------------------------------------------------
  // SUBCATEGORY FORM
  // --------------------------------------------------

  const openCreateSubcategory = () => {
    setEditingSubcategory(null);
    setSubcategoryDialogOpen(true);
  };

  const openEditSubcategory = (subcategory) => {
    setEditingSubcategory(subcategory);
    setSubcategoryDialogOpen(true);
  };

  const saveSubcategory = async (subcategory, data) => {
    try {
      if (subcategory) {
        await subcategoryMutations.update.mutateAsync({
          id: subcategory.id,
          data,
        });

        toast.success("Subcategory updated successfully.");
      } else {
        await subcategoryMutations.create.mutateAsync(data);
        toast.success("Subcategory created successfully.");
      }

      setSubcategoryDialogOpen(false);
      setEditingSubcategory(null);
      setPendingSubcategoryMove(null);
    } catch (error) {
      toast.error(error.message || "Could not save subcategory.");
    }
  };

  const handleSubcategorySubmit = async (data) => {
    const isMoving =
      editingSubcategory &&
      editingSubcategory.categoryId !== data.categoryId;

    const productCount = editingSubcategory?._count?.products ?? 0;

    if (isMoving && productCount > 0) {
      setPendingSubcategoryMove({
        subcategory: editingSubcategory,
        data,
        productCount,
      });

      return;
    }

    await saveSubcategory(editingSubcategory, data);
  };

  const confirmSubcategoryMove = async () => {
    if (!pendingSubcategoryMove) return;

    await saveSubcategory(
      pendingSubcategoryMove.subcategory,
      pendingSubcategoryMove.data
    );
  };

  // --------------------------------------------------
  // BRAND FORM
  // --------------------------------------------------

  const openCreateBrand = () => {
    setEditingBrand(null);
    setBrandDialogOpen(true);
  };

  const openEditBrand = (brand) => {
    setEditingBrand(brand);
    setBrandDialogOpen(true);
  };

  const handleBrandSubmit = async (data) => {
    try {
      if (editingBrand) {
        await brandMutations.update.mutateAsync({
          id: editingBrand.id,
          data,
        });

        toast.success("Brand updated successfully.");
      } else {
        await brandMutations.create.mutateAsync(data);
        toast.success("Brand created successfully.");
      }

      setBrandDialogOpen(false);
      setEditingBrand(null);
    } catch (error) {
      toast.error(error.message || "Could not save brand.");
    }
  };

  // --------------------------------------------------
  // STATUS CONFIRMATIONS
  // --------------------------------------------------

  const requestCategoryStatusChange = (category) => {
    setConfirmation({
      type: "category",
      item: category,
      activating: !category.isActive,
    });
  };

  const requestSubcategoryStatusChange = (subcategory) => {
    setConfirmation({
      type: "subcategory",
      item: subcategory,
      activating: !subcategory.isActive,
    });
  };

  const requestBrandStatusChange = (brand) => {
    setConfirmation({
      type: "brand",
      item: brand,
      activating: !brand.isActive,
    });
  };

  const confirmStatusChange = async () => {
    if (!confirmation) return;

    const { type, item, activating } = confirmation;

    try {
      if (type === "category") {
        if (activating) {
          await categoryMutations.activate.mutateAsync(item.id);
        } else {
          await categoryMutations.deactivate.mutateAsync(item.id);
        }

        toast.success(
          activating
            ? "Category activated successfully."
            : "Category deactivated successfully."
        );
      } else if (type === "subcategory") {
        if (activating) {
          await subcategoryMutations.activate.mutateAsync(item.id);
        } else {
          await subcategoryMutations.deactivate.mutateAsync(item.id);
        }

        toast.success(
          activating
            ? "Subcategory activated successfully."
            : "Subcategory deactivated successfully."
        );
      } else {
        if (activating) {
          await brandMutations.activate.mutateAsync(item.id);
        } else {
          await brandMutations.deactivate.mutateAsync(item.id);
        }

        toast.success(
          activating
            ? "Brand activated successfully."
            : "Brand deactivated successfully."
        );
      }

      setConfirmation(null);
    } catch (error) {
      toast.error(error.message || "Could not update status.");
    }
  };

  // --------------------------------------------------
  // PENDING STATES
  // --------------------------------------------------

  const categoryPending =
    categoryMutations.create.isPending ||
    categoryMutations.update.isPending ||
    categoryMutations.activate.isPending ||
    categoryMutations.deactivate.isPending;

  const subcategoryPending =
    subcategoryMutations.create.isPending ||
    subcategoryMutations.update.isPending ||
    subcategoryMutations.activate.isPending ||
    subcategoryMutations.deactivate.isPending;

  const brandPending =
    brandMutations.create.isPending ||
    brandMutations.update.isPending ||
    brandMutations.activate.isPending ||
    brandMutations.deactivate.isPending;

  const statusPendingId =
    categoryMutations.activate.isPending
      ? categoryMutations.activate.variables
      : categoryMutations.deactivate.isPending
        ? categoryMutations.deactivate.variables
        : subcategoryMutations.activate.isPending
          ? subcategoryMutations.activate.variables
          : subcategoryMutations.deactivate.isPending
            ? subcategoryMutations.deactivate.variables
            : brandMutations.activate.isPending
              ? brandMutations.activate.variables
              : brandMutations.deactivate.isPending
                ? brandMutations.deactivate.variables
                : null;

  const confirmationPending =
    categoryMutations.activate.isPending ||
    categoryMutations.deactivate.isPending ||
    subcategoryMutations.activate.isPending ||
    subcategoryMutations.deactivate.isPending ||
    brandMutations.activate.isPending ||
    brandMutations.deactivate.isPending;

  const confirmationName = confirmation?.item?.name ?? "";

  // --------------------------------------------------
  // HEADER ACTION
  // --------------------------------------------------

  const handleAddClick = () => {
    if (activeTab === "categories") {
      openCreateCategory();
    } else if (activeTab === "subcategories") {
      openCreateSubcategory();
    } else {
      openCreateBrand();
    }
  };

  const searchPlaceholder =
    activeTab === "categories"
      ? "Search categories..."
      : activeTab === "subcategories"
        ? "Search subcategories..."
        : "Search brands...";

  const currentTotal = activePagination?.totalRecords ?? 0;
  const currentTotalPages = activePagination?.totalPages ?? 0;

  const currentStart =
    currentTotal === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;

  const currentEnd = Math.min(page * PAGE_SIZE, currentTotal);

  const tableLoading =
    activeTab === "categories"
      ? paginatedCategoriesLoading
      : activeTab === "subcategories"
        ? paginatedSubcategoriesLoading
        : paginatedBrandsLoading;

  const tableError =
    activeTab === "categories"
      ? paginatedCategoriesError
      : activeTab === "subcategories"
        ? paginatedSubcategoriesError
        : paginatedBrandsError;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-w-0 w-full space-y-6 overflow-x-hidden">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Product references
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage product categories, subcategories, and brands.
          </p>
        </div>

        {isManager && (
          <button
            type="button"
            onClick={handleAddClick}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-green-800"
          >
            <Plus size={17} />

            {activeTab === "categories"
              ? "Add category"
              : activeTab === "subcategories"
                ? "Add subcategory"
                : "Add brand"}
          </button>
        )}
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={<Layers3 size={19} />}
          label="Categories"
          value={categoriesLoading ? "—" : categories.length}
          iconClass="bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
        />

        <SummaryCard
          icon={<FolderTree size={19} />}
          label="Subcategories"
          value={subcategoriesLoading ? "—" : subcategories.length}
          iconClass="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
        />

        <SummaryCard
          icon={<Tag size={19} />}
          label="Brands"
          value={brandsLoading ? "—" : brands.length}
          iconClass="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
        />

        <SummaryCard
          icon={<Tag size={19} />}
          label="Active brands"
          value={
            brandsLoading
              ? "—"
              : brands.filter((brand) => brand.isActive).length
          }
          iconClass="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
        />
      </div>

      {/* MAIN CONTENT */}
      <div className="min-w-0 w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {/* TABS - HORIZONTALLY SCROLLABLE */}
        <div className="overflow-x-auto overscroll-x-contain border-b border-gray-100 dark:border-gray-800">
          <div className="flex min-w-max px-3 sm:px-5">
            {[
              { id: "categories", label: "Categories" },
              { id: "subcategories", label: "Subcategories" },
              { id: "brands", label: "Brands" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`shrink-0 border-b-2 px-4 py-4 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "border-green-700 text-green-700 dark:text-green-400"
                    : "border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* FILTERS */}
        <div className="grid min-w-0 grid-cols-1 gap-3 border-b border-gray-100 p-4 sm:grid-cols-2 dark:border-gray-800">
          <div className="min-w-0 w-full">
            <SearchInput
              value={search}
              onChange={handleSearchChange}
              placeholder={searchPlaceholder}
            />
          </div>

          {activeTab === "subcategories" && (
            <div className="min-w-0 w-full">
              <Select
                value={categoryFilter}
                onChange={handleCategoryFilterChange}
                options={categoryOptions}
                placeholder="All categories"
                isClearable
              />
            </div>
          )}
        </div>

        {/* TABLES */}
        <div className="min-w-0 w-full overflow-hidden">
          {activeTab === "categories" ? (
            <CategoryTable
              categories={paginatedCategories}
              isLoading={paginatedCategoriesLoading}
              isError={paginatedCategoriesError}
              isManager={isManager}
              onEdit={openEditCategory}
              onToggleStatus={requestCategoryStatusChange}
              pendingId={statusPendingId}
            />
          ) : activeTab === "subcategories" ? (
            <SubcategoryTable
              subcategories={paginatedSubcategories}
              isLoading={paginatedSubcategoriesLoading}
              isError={paginatedSubcategoriesError}
              isManager={isManager}
              onEdit={openEditSubcategory}
              onToggleStatus={requestSubcategoryStatusChange}
              pendingId={statusPendingId}
            />
          ) : (
            <BrandTable
              brands={paginatedBrands}
              isLoading={paginatedBrandsLoading}
              isError={paginatedBrandsError}
              isManager={isManager}
              onEdit={openEditBrand}
              onToggleStatus={requestBrandStatusChange}
              pendingId={statusPendingId}
            />
          )}
        </div>

        {/* PAGINATION */}
        <PaginationFooter
          page={page}
          totalPages={currentTotalPages}
          totalRecords={currentTotal}
          start={currentStart}
          end={currentEnd}
          label={activeTab}
          isFetching={activeFetching}
          onPrevious={handlePreviousPage}
          onNext={handleNextPage}
        />
      </div>

      {/* CATEGORY FORM */}
      <CategoryFormDialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        category={editingCategory}
        onSubmit={handleCategorySubmit}
        isPending={categoryPending}
      />

      {/* SUBCATEGORY FORM */}
      <SubcategoryFormDialog
        open={subcategoryDialogOpen}
        onOpenChange={setSubcategoryDialogOpen}
        subcategory={editingSubcategory}
        categories={categories}
        onSubmit={handleSubcategorySubmit}
        isPending={subcategoryPending}
      />

      {/* BRAND FORM */}
      <BrandFormDialog
        open={brandDialogOpen}
        onOpenChange={setBrandDialogOpen}
        brand={editingBrand}
        onSubmit={handleBrandSubmit}
        isPending={brandPending}
      />

      {/* STATUS CONFIRMATION */}
      <AppDialog
        open={Boolean(confirmation)}
        onOpenChange={(open) => {
          if (!open && !confirmationPending) {
            setConfirmation(null);
          }
        }}
        title={
          confirmation?.activating
            ? `Activate ${confirmation?.type ?? "item"}`
            : `Deactivate ${confirmation?.type ?? "item"}`
        }
        description={
          confirmation?.activating
            ? `Are you sure you want to activate "${confirmationName}"?`
            : `Are you sure you want to deactivate "${confirmationName}"?`
        }
        maxWidth="max-w-md"
        closeDisabled={confirmationPending}
      >
        <div className="flex justify-end gap-3 pt-3">
          <button
            type="button"
            disabled={confirmationPending}
            onClick={() => setConfirmation(null)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={confirmationPending}
            onClick={confirmStatusChange}
            className={`rounded-xl px-5 py-2.5 text-sm font-medium text-white transition disabled:opacity-50 ${
              confirmation?.activating
                ? "bg-green-700 hover:bg-green-800"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {confirmationPending
              ? "Please wait..."
              : confirmation?.activating
                ? "Activate"
                : "Deactivate"}
          </button>
        </div>
      </AppDialog>

      {/* SUBCATEGORY MOVE CONFIRMATION */}
      <AppDialog
        open={Boolean(pendingSubcategoryMove)}
        onOpenChange={(open) => {
          if (!open && !subcategoryMutations.update.isPending) {
            setPendingSubcategoryMove(null);
          }
        }}
        title="Move subcategory?"
        description="Please review the following before continuing."
        maxWidth="max-w-md"
        closeDisabled={subcategoryMutations.update.isPending}
      >
        {pendingSubcategoryMove && (
          <div className="space-y-4">
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20">
              <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                This subcategory contains {pendingSubcategoryMove.productCount}{" "}
                {pendingSubcategoryMove.productCount === 1
                  ? "product"
                  : "products"}.
              </p>

              <p className="mt-2 text-sm leading-6 text-red-700 dark:text-red-400">
                Moving it will also move all these products into the selected
                category. This change will affect how these products are
                organized in your pharmacy.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={subcategoryMutations.update.isPending}
                onClick={() => setPendingSubcategoryMove(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={subcategoryMutations.update.isPending}
                onClick={confirmSubcategoryMove}
                className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-800 disabled:opacity-50"
              >
                {subcategoryMutations.update.isPending
                  ? "Moving..."
                  : "Move subcategory"}
              </button>
            </div>
          </div>
        )}
      </AppDialog>
    </div>
  );
}

// --------------------------------------------------
// SUMMARY CARD
// --------------------------------------------------

function SummaryCard({ icon, label, value, iconClass }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center gap-3">
        <div className={`rounded-xl p-2.5 ${iconClass}`}>{icon}</div>

        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// SHARED PAGINATION
// --------------------------------------------------

function PaginationFooter({
  page,
  totalPages,
  totalRecords,
  start,
  end,
  label,
  isFetching,
  onPrevious,
  onNext,
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3 border-t border-gray-100 px-4 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Showing{" "}
        <span className="font-medium text-gray-800 dark:text-gray-200">
          {start}-{end}
        </span>{" "}
        of{" "}
        <span className="font-medium text-gray-800 dark:text-gray-200">
          {totalRecords}
        </span>{" "}
        {label}
      </p>

      <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-end">
        <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
          Page {page} of {Math.max(totalPages, 1)}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevious}
            disabled={page <= 1 || isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={
              page >= Math.max(totalPages, 1) ||
              totalRecords === 0 ||
              isFetching
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

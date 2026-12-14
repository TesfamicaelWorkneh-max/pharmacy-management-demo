
"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Layers3, FolderTree, Tag } from "lucide-react";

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
  useCategoryMutations,
  useSubcategoryMutations,
} from "../hooks/useCategoryManagement";

import { useBrandMutations } from "../hooks/useBrandManagement";

import CategoryTable from "./CategoryTable";
import SubcategoryTable from "./SubcategoryTable";
import BrandTable from "./BrandTable";

import CategoryFormDialog from "./CategoryFormDialog";
import SubcategoryFormDialog from "./SubcategoryFormDialog";
import BrandFormDialog from "./BrandFormDialog";

export default function ProductReferenceManagement() {
  const user = useAuthStore((state) => state.user);
  const isManager = user?.role === "MANAGER";

  const [activeTab, setActiveTab] = useState("categories");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(null);

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [subcategoryDialogOpen, setSubcategoryDialogOpen] = useState(false);
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);

  const [editingCategory, setEditingCategory] = useState(null);
  const [editingSubcategory, setEditingSubcategory] = useState(null);
  const [editingBrand, setEditingBrand] = useState(null);

  const [confirmation, setConfirmation] = useState(null);
  const [pendingSubcategoryMove, setPendingSubcategoryMove] =
    useState(null);

  // --------------------------------------------------
  // QUERIES
  // --------------------------------------------------

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isError: categoriesError,
  } = useCategories();

  const {
    data: brands = [],
    isLoading: brandsLoading,
    isError: brandsError,
  } = useBrands();

  const {
    data: subcategories = [],
    isLoading: subcategoriesLoading,
    isError: subcategoriesError,
  } = useAllSubcategories();

  // --------------------------------------------------
  // MUTATIONS
  // --------------------------------------------------

  const categoryMutations = useCategoryMutations();
  const subcategoryMutations = useSubcategoryMutations();
  const brandMutations = useBrandMutations();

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
  // FILTERING
  // --------------------------------------------------

  const filteredCategories = useMemo(() => {
    const term = search.trim().toLowerCase();

    return categories.filter((category) => {
      if (!term) return true;

      return (
        category.name?.toLowerCase().includes(term) ||
        category.productProfile?.toLowerCase().includes(term) ||
        category.description?.toLowerCase().includes(term)
      );
    });
  }, [categories, search]);

  const filteredSubcategories = useMemo(() => {
    const term = search.trim().toLowerCase();

    return subcategories.filter((subcategory) => {
      const matchesSearch =
        !term ||
        subcategory.name?.toLowerCase().includes(term) ||
        subcategory.category?.name?.toLowerCase().includes(term) ||
        subcategory.category?.productProfile?.toLowerCase().includes(term);

      const matchesCategory =
        !categoryFilter ||
        subcategory.categoryId === categoryFilter.value;

      return matchesSearch && matchesCategory;
    });
  }, [subcategories, search, categoryFilter]);

  const filteredBrands = useMemo(() => {
    const term = search.trim().toLowerCase();

    return brands.filter((brand) =>
      brand.name?.toLowerCase().includes(term)
    );
  }, [brands, search]);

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

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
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
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-green-800"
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
        <div className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-50 p-2.5 text-green-700 dark:bg-green-950/40 dark:text-green-400">
              <Layers3 size={19} />
            </div>

            <div>
              <p className="text-xs text-gray-500">Categories</p>
              <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {categoriesLoading ? "—" : categories.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <FolderTree size={19} />
            </div>

            <div>
              <p className="text-xs text-gray-500">Subcategories</p>
              <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {subcategoriesLoading ? "—" : subcategories.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
              <Tag size={19} />
            </div>

            <div>
              <p className="text-xs text-gray-500">Brands</p>
              <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {brandsLoading ? "—" : brands.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <Tag size={19} />
            </div>

            <div>
              <p className="text-xs text-gray-500">Active brands</p>
              <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {brandsLoading
                  ? "—"
                  : brands.filter((brand) => brand.isActive).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {/* TABS */}
        <div className="flex overflow-x-auto border-b border-gray-100 px-5 dark:border-gray-800">
          {[
            { id: "categories", label: "Categories" },
            { id: "subcategories", label: "Subcategories" },
            { id: "brands", label: "Brands" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSearch("");
                setCategoryFilter(null);
              }}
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

        {/* FILTERS */}
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row dark:border-gray-800">
          <div className="w-full sm:max-w-sm">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={searchPlaceholder}
            />
          </div>

          {activeTab === "subcategories" && (
            <div className="w-full sm:max-w-xs">
              <Select
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={categoryOptions}
                placeholder="All categories"
                isClearable
              />
            </div>
          )}
        </div>

        {/* TABLES */}
        {activeTab === "categories" ? (
          <CategoryTable
            categories={filteredCategories}
            isLoading={categoriesLoading}
            isError={categoriesError}
            isManager={isManager}
            onEdit={openEditCategory}
            onToggleStatus={requestCategoryStatusChange}
            pendingId={statusPendingId}
          />
        ) : activeTab === "subcategories" ? (
          <SubcategoryTable
            subcategories={filteredSubcategories}
            isLoading={categoriesLoading || subcategoriesLoading}
            isError={categoriesError || subcategoriesError}
            isManager={isManager}
            onEdit={openEditSubcategory}
            onToggleStatus={requestSubcategoryStatusChange}
            pendingId={statusPendingId}
          />
        ) : (
          <BrandTable
            brands={filteredBrands}
            isLoading={brandsLoading}
            isError={brandsError}
            isManager={isManager}
            onEdit={openEditBrand}
            onToggleStatus={requestBrandStatusChange}
            pendingId={statusPendingId}
          />
        )}

        {/* FOOTER */}
        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500 dark:border-gray-800">
          {activeTab === "categories"
            ? `${filteredCategories.length} of ${categories.length} categories`
            : activeTab === "subcategories"
              ? `${filteredSubcategories.length} of ${subcategories.length} subcategories`
              : `${filteredBrands.length} of ${brands.length} brands`}
        </div>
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

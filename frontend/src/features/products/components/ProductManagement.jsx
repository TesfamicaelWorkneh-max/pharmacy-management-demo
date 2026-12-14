"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/features/auth/hooks/useAuth";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

import { useProducts, useProduct } from "../hooks/useProducts";
import { useProductMutations } from "../hooks/useProductMutations";

import {
  useCategories,
  useBrands,
  useSubcategories,
} from "../hooks/useProductReferences";

import ProductHeader from "./ProductHeader";
import ProductStats from "./ProductStats";
import ProductFilters from "./ProductFilters";
import ProductTable from "./ProductTable";
import ProductDetails from "./ProductDetails";
import ProductCreateDialog from "./ProductCreateDialog";

export default function ProductManagement() {
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";

  // FILTER STATE
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [productProfile, setProductProfile] = useState("");
  const [status, setStatus] = useState("ALL");

  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  const [page, setPage] = useState(1);
  const limit = 20;

  // DIALOG STATE
  const [createOpen, setCreateOpen] = useState(false);
  const [editProductId, setEditProductId] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [statusProduct, setStatusProduct] = useState(null);

  // PRODUCT MUTATIONS
  const {
    deactivate,
    reactivate,
  } = useProductMutations();

  const isStatusPending =
    deactivate.isPending || reactivate.isPending;

  const isDeactivating = statusProduct?.isActive !== false;

  // REFERENCE QUERIES
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isError: categoriesError,
    error: categoriesErrorDetails,
  } = useCategories();

  const {
    data: brands = [],
    isLoading: brandsLoading,
  } = useBrands();

  const {
    data: subcategories = [],
    isLoading: subcategoriesLoading,
  } = useSubcategories(categoryId);

  // MAP API DATA TO REACT SELECT OPTIONS
  const categoryOptions = useMemo(
    () =>
      categories.map((item) => ({
        value: item.id,
        label: item.name,
      })),
    [categories]
  );

  const subcategoryOptions = useMemo(
    () =>
      subcategories.map((item) => ({
        value: item.id,
        label: item.name,
      })),
    [subcategories]
  );

  const brandOptions = useMemo(
    () =>
      brands.map((item) => ({
        value: item.id,
        label: item.name,
      })),
    [brands]
  );

  // PRODUCT LIST QUERY
  const filters = useMemo(
    () => ({
      search: search.trim() || undefined,
      categoryId: categoryId || undefined,
      subcategoryId: subcategoryId || undefined,
      brandId: brandId || undefined,
      productProfile: productProfile || undefined,
      status,
      sortBy,
      sortOrder,
      page,
      limit,
    }),
    [
      search,
      categoryId,
      subcategoryId,
      brandId,
      productProfile,
      status,
      sortBy,
      sortOrder,
      page,
    ]
  );

  const {
    data,
    isPending,
    isFetching,
    isError,
    error,
  } = useProducts(filters);

  const products = data?.products ?? [];

  const pagination = data?.pagination ?? {
    page: 1,
    limit,
    total: 0,
    totalPages: 0,
  };

  // PRODUCT DETAILS QUERY
  const {
    data: selectedProduct,
    isPending: productPending,
    isError: productError,
    error: productErrorDetails,
  } = useProduct(selectedProductId);

  // PRODUCT EDIT QUERY
  const {
    data: editingProduct,
    isPending: editProductPending,
    isError: editProductError,
    error: editProductErrorDetails,
  } = useProduct(editProductId);

  // FILTER HANDLERS
  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    setSubcategoryId("");
    setPage(1);
  };

  const handleSubcategoryChange = (value) => {
    setSubcategoryId(value);
    setPage(1);
  };

  const handleBrandChange = (value) => {
    setBrandId(value);
    setPage(1);
  };

  const handleProfileChange = (value) => {
    setProductProfile(value);
    setPage(1);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleSortByChange = (value) => {
    setSortBy(value);
    setPage(1);
  };

  const handleSortOrderChange = (value) => {
    setSortOrder(value);
    setPage(1);
  };

  // PRODUCT ACTIONS
  const handleAddProduct = () => {
    if (!isManager) return;

    setEditProductId(null);
    setCreateOpen(true);
  };

  const handleViewProduct = (product) => {
    setSelectedProductId(product.id);
  };

  const handleCloseProductDetails = (open) => {
    if (!open) {
      setSelectedProductId(null);
    }
  };

  const handleEditProduct = (product) => {
    if (!isManager || !product?.id) return;

    setCreateOpen(false);
    setEditProductId(product.id);
  };

  const handleCloseProductForm = (open) => {
    if (open) return;

    setCreateOpen(false);
    setEditProductId(null);
  };

  // PRODUCT ACTIVATION / DEACTIVATION
  const handleToggleProductStatus = (product) => {
    if (!isManager || !product?.id) return;
    if (isStatusPending) return;

    setStatusProduct(product);
  };

  const handleCloseStatusDialog = (open) => {
    if (open) return;
    if (isStatusPending) return;

    setStatusProduct(null);
  };

  const handleConfirmProductStatus = () => {
    if (!isManager || !statusProduct?.id || isStatusPending) {
      return;
    }

    const productId = statusProduct.id;
    const productName = statusProduct.name;

    const mutation =
      statusProduct.isActive === false
        ? reactivate
        : deactivate;

    mutation.mutate(productId, {
      onSuccess: () => {
        toast.success(
          statusProduct.isActive === false
            ? `${productName} has been reactivated successfully.`
            : `${productName} has been deactivated successfully.`
        );

        setStatusProduct(null);
      },

      onError: (error) => {
        toast.error(
          error?.message ||
            "Could not update the product status."
        );
      },
    });
  };

  // CLEAR FILTERS
  const handleClearFilters = () => {
    setSearch("");
    setCategoryId("");
    setSubcategoryId("");
    setBrandId("");
    setProductProfile("");
    setStatus("ALL");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(search) ||
    Boolean(categoryId) ||
    Boolean(subcategoryId) ||
    Boolean(brandId) ||
    Boolean(productProfile) ||
    status !== "ALL";

  return (
    <div className="space-y-6">
      <ProductHeader
        isManager={isManager}
        onAddProduct={handleAddProduct}
      />

      <ProductStats
        totalProducts={pagination.total}
        currentPageProducts={products.length}
        loading={isPending}
      />

      <ProductFilters
        search={search}
        onSearchChange={handleSearchChange}
        categoryId={categoryId}
        onCategoryChange={handleCategoryChange}
        categoryOptions={categoryOptions}
        categoriesLoading={categoriesLoading}
        subcategoryId={subcategoryId}
        onSubcategoryChange={handleSubcategoryChange}
        subcategoryOptions={subcategoryOptions}
        subcategoriesLoading={subcategoriesLoading}
        brandId={brandId}
        onBrandChange={handleBrandChange}
        brandOptions={brandOptions}
        brandsLoading={brandsLoading}
        productProfile={productProfile}
        onProfileChange={handleProfileChange}
        status={status}
        onStatusChange={handleStatusChange}
        sortBy={sortBy}
        onSortChange={handleSortByChange}
        sortOrder={sortOrder}
        onSortOrderChange={handleSortOrderChange}
        onClear={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {categoriesError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          Could not load categories:{" "}
          {categoriesErrorDetails?.message}
        </p>
      )}

      <ProductTable
        products={products}
        pagination={pagination}
        page={page}
        onPageChange={setPage}
        isPending={isPending}
        isFetching={isFetching}
        isError={isError}
        error={error}
        isManager={isManager}
        onViewProduct={handleViewProduct}
        onEditProduct={handleEditProduct}
        onToggleProductStatus={handleToggleProductStatus}
        pendingProductId={
          isStatusPending ? statusProduct?.id : null
        }
      />

      {isManager && (
        <>
          <ProductCreateDialog
            open={createOpen || Boolean(editProductId)}
            onOpenChange={handleCloseProductForm}
            product={editingProduct ?? null}
            productLoading={
              Boolean(editProductId) && editProductPending
            }
            productError={
              editProductError ? editProductErrorDetails : null
            }
          />

          <ConfirmDialog
            open={Boolean(statusProduct)}
            onOpenChange={handleCloseStatusDialog}
            title={
              isDeactivating
                ? "Deactivate product?"
                : "Reactivate product?"
            }
            description={
              isDeactivating
                ? "This product will become unavailable for normal operations. Its existing records and stock history will be preserved."
                : "This product will become active and available for normal operations again."
            }
            confirmText={
              isDeactivating ? "Deactivate" : "Reactivate"
            }
            cancelText="Cancel"
            onConfirm={handleConfirmProductStatus}
            isPending={isStatusPending}
            variant={isDeactivating ? "danger" : "success"}
          >
            Are you sure you want to{" "}
            <strong>
              {isDeactivating ? "deactivate" : "reactivate"}{" "}
              {statusProduct?.name}
            </strong>
            ?
          </ConfirmDialog>
        </>
      )}

      <ProductDetails
        open={Boolean(selectedProductId)}
        onOpenChange={handleCloseProductDetails}
        product={selectedProduct}
        isLoading={productPending}
        isError={productError}
        error={productErrorDetails}
        isManager={isManager}
      />
    </div>
  );
}
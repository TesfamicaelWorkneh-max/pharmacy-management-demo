
"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";

import {
  useInventory,
  useInventorySummary,
  useInventoryByProduct,
  useInventoryBatches,
} from "../hooks/useInventory";

import InventoryHeader from "./InventoryHeader";
import InventoryStats from "./InventoryStats";
import InventoryFilters from "./InventoryFilters";
import InventoryTable from "./InventoryTable";
import InventoryDetails from "./InventoryDetails";
import InventoryNavigation from "./InventoryNavigation";

import InventoryValuation from "./valuation/InventoryValuation";
import LowStockManagement from "./low-stock/LowStockManagement";
import ExpiryManagement from "./expiry/ExpiryManagement";
import QuarantinedStockManagement from "./quarantined/QuarantinedStockManagement";
import StockMovementManagement from "./movements/StockMovementManagement";
import StockAdjustmentManagement from "./adjustments/StockAdjustmentManagement";
import WriteOffManagement from "./write-offs/WriteOffManagement";

// ==================================================
// RESPONSE HELPERS
// ==================================================

const extractInventoryList = (response) => {
  if (Array.isArray(response)) return response;

  return (
    response?.data?.inventory ?? response?.inventory ?? response?.data ?? []
  );
};

const extractInventorySummary = (response) => {
  return (
    response?.data?.summary ??
    response?.summary ??
    response?.data ??
    response ??
    null
  );
};

const extractInventoryProduct = (response) => {
  return (
    response?.data?.inventory ?? response?.inventory ?? response?.data ?? null
  );
};

const extractInventoryBatches = (response) => {
  if (Array.isArray(response)) return response;

  return response?.data?.batches ?? response?.batches ?? response?.data ?? [];
};

// ==================================================
// COMPONENT
// ==================================================

export default function InventoryManagement() {
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";

  // ACTIVE SCREEN
  const [activeTab, setActiveTab] = useState("OVERVIEW");

  // FILTER STATE
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("ALL");
  const [stockStatus, setStockStatus] = useState("ALL");

  // SELECTED PRODUCT
  const [selectedProductId, setSelectedProductId] = useState(null);

  // INVENTORY LIST QUERY
  const {
    data: inventoryResponse,
    isPending,
    isFetching,
    isError,
    error,
  } = useInventory();

  // INVENTORY SUMMARY QUERY
  const {
    data: summaryResponse,
    isPending: summaryPending,
    isError: summaryError,
    error: summaryErrorDetails,
  } = useInventorySummary();

  // PRODUCT DETAIL QUERY
  const {
    data: productResponse,
    isPending: productPending,
    isFetching: productFetching,
    isError: productError,
    error: productErrorDetails,
  } = useInventoryByProduct(selectedProductId);

  // PRODUCT BATCHES QUERY
  const {
    data: batchesResponse,
    isPending: batchesPending,
    isFetching: batchesFetching,
    isError: batchesError,
    error: batchesErrorDetails,
  } = useInventoryBatches(selectedProductId);

  // EXTRACT API DATA
  const inventory = useMemo(
    () => extractInventoryList(inventoryResponse),
    [inventoryResponse],
  );

  const summary = useMemo(
    () => extractInventorySummary(summaryResponse),
    [summaryResponse],
  );

  const selectedProduct = useMemo(
    () => extractInventoryProduct(productResponse),
    [productResponse],
  );

  const selectedBatches = useMemo(
    () => extractInventoryBatches(batchesResponse),
    [batchesResponse],
  );

  // FILTER INVENTORY LOCALLY
  const filteredInventory = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return inventory.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        product.name?.toLowerCase().includes(normalizedSearch) ||
        product.sku?.toLowerCase().includes(normalizedSearch) ||
        product.medicineDetails?.genericName
          ?.toLowerCase()
          .includes(normalizedSearch) ||
        product.brand?.name?.toLowerCase().includes(normalizedSearch) ||
        product.category?.name?.toLowerCase().includes(normalizedSearch);

      const matchesCategory =
        !categoryId || product.category?.id === categoryId;

      const matchesStatus =
        status === "ALL" ||
        (status === "ACTIVE" && product.isActive) ||
        (status === "INACTIVE" && !product.isActive);

      const sellableStock = Number(product.inventory?.sellableStock ?? 0);
      const isLowStock = product.inventory?.isLowStock === true;

      const matchesStockStatus =
        stockStatus === "ALL" ||
        (stockStatus === "LOW_STOCK" && isLowStock) ||
        (stockStatus === "OUT_OF_STOCK" && sellableStock <= 0) ||
        (stockStatus === "IN_STOCK" && sellableStock > 0 && !isLowStock);

      return (
        matchesSearch && matchesCategory && matchesStatus && matchesStockStatus
      );
    });
  }, [inventory, search, categoryId, status, stockStatus]);

  // FILTER HANDLERS
  const handleClearFilters = () => {
    setSearch("");
    setCategoryId("");
    setStatus("ALL");
    setStockStatus("ALL");
  };

  // PRODUCT DETAILS HANDLERS
  const handleViewProduct = (product) => {
    setSelectedProductId(product.id);
  };

  const handleCloseProductDetails = () => {
    setSelectedProductId(null);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(categoryId) ||
    status !== "ALL" ||
    stockStatus !== "ALL";

  return (
    <div className="space-y-6">
      <InventoryHeader
        isManager={isManager}
        activeTab={activeTab}
      />

      <InventoryNavigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === "OVERVIEW" && (
        <>
          <InventoryStats
            summary={summary}
            loading={summaryPending}
            isError={summaryError}
            error={summaryErrorDetails}
          />

          <InventoryFilters
            search={search}
            onSearchChange={setSearch}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            inventory={inventory}
            status={status}
            onStatusChange={setStatus}
            stockStatus={stockStatus}
            onStockStatusChange={setStockStatus}
            onClear={handleClearFilters}
            hasActiveFilters={hasActiveFilters}
          />

          <InventoryTable
            inventory={filteredInventory}
            isPending={isPending}
            isFetching={isFetching}
            isError={isError}
            error={error}
            isManager={isManager}
            onViewProduct={handleViewProduct}
            hasActiveFilters={hasActiveFilters}
          />

          {selectedProductId && (
            <InventoryDetails
              product={selectedProduct}
              batches={selectedBatches}
              isPending={productPending || batchesPending}
              isFetching={productFetching || batchesFetching}
              isError={productError || batchesError}
              error={productErrorDetails || batchesErrorDetails}
              onClose={handleCloseProductDetails}
            />
          )}
        </>
      )}

      {activeTab === "VALUATION" && isManager && <InventoryValuation />}

      {activeTab === "LOW_STOCK" && isManager && <LowStockManagement />}

      {activeTab === "EXPIRY" && isManager && <ExpiryManagement />}

      {activeTab === "QUARANTINED" && isManager && (
        <QuarantinedStockManagement />
      )}

      {activeTab === "MOVEMENTS" && isManager && <StockMovementManagement />}

      {activeTab === "ADJUSTMENTS" && isManager && (
        <StockAdjustmentManagement />
      )}

      {activeTab === "WRITE_OFFS" && isManager && <WriteOffManagement />}
    </div>
  );
}


"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getAllInventory,
  getInventorySummary,
  getInventoryByProductId,
  getInventoryBatchesByProductId,
  getInventoryValuation,
  getInventoryValuationByProduct,
  getInventoryValuationByCategory,
  getInventoryValuationByBatch,
  getLowStockReport,
  getExpiryReport,
  getQuarantinedStockReport,
  getQuarantineBatchById,
  quarantineStockBatch,
  releaseQuarantinedBatch,
  getAllStockMovements,
  getStockMovementReport,
  getStockMovementSummary,
  getStockAdjustmentReport,
  getStockAdjustmentById,
  createStockAdjustment,
  updateStockAdjustment,
  postStockAdjustment,
  getStockWriteOffReport,
  getStockWriteOffById,
  createStockWriteOff,
  updateStockWriteOff,
  postStockWriteOff,
} from "../api/inventory.api";

// ==================================================
// QUERY KEYS
// ==================================================

export const inventoryKeys = {
  all: ["inventory"],

  lists: () => [...inventoryKeys.all, "list"],

  list: () => [...inventoryKeys.lists()],

  summaries: () => [...inventoryKeys.all, "summary"],

  summary: () => [...inventoryKeys.summaries()],

  details: () => [...inventoryKeys.all, "detail"],

  detail: (productId) => [
    ...inventoryKeys.details(),
    productId,
  ],

  batches: () => [...inventoryKeys.all, "batches"],

  productBatches: (productId) => [
    ...inventoryKeys.batches(),
    productId,
  ],

  valuation: () => [...inventoryKeys.all, "valuation"],

  valuationSummary: () => [
    ...inventoryKeys.valuation(),
    "summary",
  ],

  valuationProducts: (params = {}) => [
    ...inventoryKeys.valuation(),
    "products",
    params,
  ],

  valuationCategories: (params = {}) => [
    ...inventoryKeys.valuation(),
    "categories",
    params,
  ],

  valuationBatches: (params = {}) => [
    ...inventoryKeys.valuation(),
    "batches",
    params,
  ],

  reports: () => [...inventoryKeys.all, "reports"],

  lowStock: (params = {}) => [
    ...inventoryKeys.reports(),
    "low-stock",
    params,
  ],

  expiry: (params = {}) => [
    ...inventoryKeys.reports(),
    "expiry",
    params,
  ],

  quarantined: (params = {}) => [
    ...inventoryKeys.reports(),
    "quarantined",
    params,
  ],

  quarantineDetail: (batchId) => [
    ...inventoryKeys.all,
    "quarantine-detail",
    batchId,
  ],

  movements: () => [
    ...inventoryKeys.all,
    "movements",
  ],

  movementList: (params = {}) => [
    ...inventoryKeys.movements(),
    "list",
    params,
  ],

  movementReport: (params = {}) => [
    ...inventoryKeys.movements(),
    "report",
    params,
  ],

  movementSummary: (params = {}) => [
    ...inventoryKeys.movements(),
    "summary",
    params,
  ],

  adjustments: () => [
    ...inventoryKeys.all,
    "adjustments",
  ],

  adjustmentReport: (params = {}) => [
    ...inventoryKeys.adjustments(),
    "report",
    params,
  ],

  adjustmentDetail: (adjustmentId) => [
    ...inventoryKeys.adjustments(),
    "detail",
    adjustmentId,
  ],

  writeOffs: () => [
    ...inventoryKeys.all,
    "write-offs",
  ],

  writeOffReport: (params = {}) => [
    ...inventoryKeys.writeOffs(),
    "report",
    params,
  ],

  writeOffDetail: (writeOffId) => [
    ...inventoryKeys.writeOffs(),
    "detail",
    writeOffId,
  ],
};

// ==================================================
// INVENTORY CACHE INVALIDATION
// ==================================================

export function useInvalidateInventory() {
  const queryClient = useQueryClient();

  return () =>
    queryClient.invalidateQueries({
      queryKey: inventoryKeys.all,
    });
}

// ==================================================
// INVENTORY
// ==================================================

export function useInventory() {
  return useQuery({
    queryKey: inventoryKeys.list(),

    queryFn: ({ signal }) =>
      getAllInventory(signal),
  });
}

export function useInventorySummary() {
  return useQuery({
    queryKey: inventoryKeys.summary(),

    queryFn: ({ signal }) =>
      getInventorySummary(signal),
  });
}

export function useInventoryByProduct(productId) {
  return useQuery({
    queryKey: inventoryKeys.detail(productId),

    queryFn: ({ signal }) =>
      getInventoryByProductId(productId, signal),

    enabled: Boolean(productId),
  });
}

export function useInventoryBatches(productId) {
  return useQuery({
    queryKey: inventoryKeys.productBatches(productId),

    queryFn: ({ signal }) =>
      getInventoryBatchesByProductId(productId, signal),

    enabled: Boolean(productId),
  });
}

// ==================================================
// INVENTORY VALUATION
// ==================================================

export function useInventoryValuation() {
  return useQuery({
    queryKey: inventoryKeys.valuationSummary(),

    queryFn: ({ signal }) =>
      getInventoryValuation(signal),
  });
}

export function useInventoryValuationByProduct(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.valuationProducts(params),

    queryFn: ({ signal }) =>
      getInventoryValuationByProduct(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

export function useInventoryValuationByCategory(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.valuationCategories(params),

    queryFn: ({ signal }) =>
      getInventoryValuationByCategory(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

export function useInventoryValuationByBatch(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.valuationBatches(params),

    queryFn: ({ signal }) =>
      getInventoryValuationByBatch(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

// ==================================================
// LOW STOCK REPORT
// ==================================================

export function useLowStockReport(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.lowStock(params),

    queryFn: ({ signal }) =>
      getLowStockReport(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

// ==================================================
// EXPIRY REPORT
// ==================================================

export function useExpiryReport(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.expiry(params),

    queryFn: ({ signal }) =>
      getExpiryReport(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

// ==================================================
// QUARANTINE REPORT
// ==================================================

export function useQuarantinedStockReport(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.quarantined(params),

    queryFn: ({ signal }) =>
      getQuarantinedStockReport(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

// ==================================================
// QUARANTINE DETAILS AND HISTORY
// ==================================================

export function useQuarantineBatch(batchId) {
  return useQuery({
    queryKey: inventoryKeys.quarantineDetail(batchId),

    queryFn: ({ signal }) =>
      getQuarantineBatchById(batchId, signal),

    enabled: Boolean(batchId),
  });
}

// ==================================================
// QUARANTINE MUTATIONS
// ==================================================

export function useQuarantineStockBatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ batchId, payload }) =>
      quarantineStockBatch(batchId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.quarantineDetail(
            variables.batchId,
          ),
        }),
      ]);
    },
  });
}

export function useReleaseQuarantinedBatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ batchId, payload }) =>
      releaseQuarantinedBatch(batchId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.quarantineDetail(
            variables.batchId,
          ),
        }),
      ]);
    },
  });
}

// ==================================================
// STOCK MOVEMENTS
// ==================================================

export function useStockMovements(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.movementList(params),

    queryFn: ({ signal }) =>
      getAllStockMovements(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

export function useStockMovementReport(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.movementReport(params),

    queryFn: ({ signal }) =>
      getStockMovementReport(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

export function useStockMovementSummary(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.movementSummary(params),

    queryFn: ({ signal }) =>
      getStockMovementSummary(params, signal),
  });
}

// ==================================================
// STOCK ADJUSTMENT REPORT
// ==================================================

export function useStockAdjustmentReport(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.adjustmentReport(params),

    queryFn: ({ signal }) =>
      getStockAdjustmentReport(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

// ==================================================
// STOCK ADJUSTMENT DETAILS
// ==================================================

export function useStockAdjustment(adjustmentId) {
  return useQuery({
    queryKey: inventoryKeys.adjustmentDetail(adjustmentId),

    queryFn: ({ signal }) =>
      getStockAdjustmentById(adjustmentId, signal),

    enabled: Boolean(adjustmentId),
  });
}

// ==================================================
// STOCK ADJUSTMENT MUTATIONS
// ==================================================

export function useCreateStockAdjustment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStockAdjustment,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryKeys.adjustments(),
      });
    },
  });
}

export function useUpdateStockAdjustment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ adjustmentId, payload }) =>
      updateStockAdjustment(adjustmentId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.adjustments(),
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.adjustmentDetail(
            variables.adjustmentId,
          ),
        }),
      ]);
    },
  });
}

export function usePostStockAdjustment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postStockAdjustment,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.adjustments(),
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.movements(),
        }),
      ]);
    },
  });
}

// ==================================================
// STOCK WRITE-OFF REPORT
// ==================================================

export function useStockWriteOffReport(params = {}) {
  return useQuery({
    queryKey: inventoryKeys.writeOffReport(params),

    queryFn: ({ signal }) =>
      getStockWriteOffReport(params, signal),

    placeholderData: (previousData) => previousData,
  });
}

// ==================================================
// STOCK WRITE-OFF DETAILS
// ==================================================

export function useStockWriteOff(writeOffId) {
  return useQuery({
    queryKey: inventoryKeys.writeOffDetail(writeOffId),

    queryFn: ({ signal }) =>
      getStockWriteOffById(writeOffId, signal),

    enabled: Boolean(writeOffId),
  });
}

// ==================================================
// STOCK WRITE-OFF MUTATIONS
// ==================================================

export function useCreateStockWriteOff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStockWriteOff,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryKeys.writeOffs(),
      });
    },
  });
}

export function useUpdateStockWriteOff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ writeOffId, payload }) =>
      updateStockWriteOff(writeOffId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.writeOffs(),
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.writeOffDetail(
            variables.writeOffId,
          ),
        }),
      ]);
    },
  });
}

export function usePostStockWriteOff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postStockWriteOff,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.writeOffs(),
        }),

        queryClient.invalidateQueries({
          queryKey: inventoryKeys.movements(),
        }),
      ]);
    },
  });
}

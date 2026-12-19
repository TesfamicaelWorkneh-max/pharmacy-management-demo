
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  activateSupplier,
  deactivateSupplier,
} from "../api/supplier.api";

export const supplierKeys = {
  all: ["suppliers"],
  lists: () => [...supplierKeys.all, "list"],
  list: (params) => [...supplierKeys.lists(), params],
};

export function useSuppliers(params = {}) {
  return useQuery({
    queryKey: supplierKeys.list(params),
    queryFn: ({ signal }) => getSuppliers(params, signal),
  });
}

export function useSupplierMutations() {
  const queryClient = useQueryClient();

  const refreshSuppliers = () =>
    queryClient.invalidateQueries({
      queryKey: supplierKeys.all,
    });

  const createMutation = useMutation({
    mutationFn: createSupplier,
    onSuccess: async () => {
      await refreshSuppliers();
      toast.success("Supplier created successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create supplier.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateSupplier(id, data),
    onSuccess: async () => {
      await refreshSuppliers();
      toast.success("Supplier updated successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update supplier.");
    },
  });

  const activateMutation = useMutation({
    mutationFn: activateSupplier,
    onSuccess: async () => {
      await refreshSuppliers();
      toast.success("Supplier activated successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to activate supplier.");
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: deactivateSupplier,
    onSuccess: async () => {
      await refreshSuppliers();
      toast.success("Supplier deactivated successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to deactivate supplier.");
    },
  });

  return {
    createSupplier: createMutation.mutateAsync,
    updateSupplier: updateMutation.mutateAsync,
    activateSupplier: activateMutation.mutateAsync,
    deactivateSupplier: deactivateMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isActivating: activateMutation.isPending,
    isDeactivating: deactivateMutation.isPending,

    isSaving:
      createMutation.isPending || updateMutation.isPending,
  };
}

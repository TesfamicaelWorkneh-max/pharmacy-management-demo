"use client";

import { useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Plus,
  Search,
  Building2,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import SearchInput from "@/components/ui/SearchInput";

import { useSuppliers, useSupplierMutations } from "../hooks/useSuppliers";
import { filterSuppliers } from "../utils/supplier.utils";

import SupplierForm from "./SupplierForm";
import SupplierTable from "./SupplierTable";

const PAGE_SIZE = 10;

const FILTERS = [
  { label: "All suppliers", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

export default function SuppliersPage({ userRole }) {
  const canManage = userRole === "MANAGER";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierToToggle, setSupplierToToggle] = useState(null);

  const {
    data: suppliers = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useSuppliers({ includeInactive: true });

  const {
    createSupplier,
    updateSupplier,
    activateSupplier,
    deactivateSupplier,
    isSaving,
    isActivating,
    isDeactivating,
  } = useSupplierMutations();

  const filteredSuppliers = useMemo(
    () => filterSuppliers(suppliers, search, status),
    [suppliers, search, status]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSuppliers.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedSuppliers = filteredSuppliers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function openCreateDialog() {
    setSelectedSupplier(null);
    setFormOpen(true);
  }

  function openEditDialog(supplier) {
    setSelectedSupplier(supplier);
    setFormOpen(true);
  }

  async function handleFormSubmit(data) {
    if (selectedSupplier) {
      await updateSupplier({
        id: selectedSupplier.id,
        data,
      });
    } else {
      await createSupplier(data);
    }
  }

  async function handleToggleStatus() {
    if (!supplierToToggle) return;

    if (supplierToToggle.isActive) {
      await deactivateSupplier(supplierToToggle.id);
    } else {
      await activateSupplier(supplierToToggle.id);
    }

    setSupplierToToggle(null);
  }

  const isStatusMutationPending = isActivating || isDeactivating;

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Building2
              className="text-green-700 dark:text-green-500"
              size={23}
            />
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Suppliers
            </h1>
          </div>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage supplier information and supplier accounts.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateDialog}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-800"
          >
            <Plus size={17} />
            Add supplier
          </button>
        )}
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total suppliers"
          value={suppliers.length}
          description="All registered suppliers"
        />

        <SummaryCard
          label="Active suppliers"
          value={suppliers.filter((item) => item.isActive).length}
          description="Available for new receipts"
        />

        <SummaryCard
          label="Inactive suppliers"
          value={suppliers.filter((item) => !item.isActive).length}
          description="Currently deactivated"
        />
      </div>

      {/* SUPPLIER DIRECTORY */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="space-y-4 border-b border-gray-100 p-4 dark:border-gray-800 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Supplier directory
              </h2>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {filteredSuppliers.length} supplier
                {filteredSuppliers.length === 1 ? "" : "s"} found
              </p>
            </div>

            <div className="w-full lg:max-w-sm">
              <SearchInput
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
                placeholder="Search name, phone, email..."
              />
            </div>
          </div>

          {/* STATUS FILTERS */}
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => {
                  setStatus(filter.value);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  status === filter.value
                    ? "bg-green-700 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* LOADING */}
        {isLoading ? (
          <div className="space-y-4 p-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-900"
              />
            ))}
          </div>
        ) : isError ? (
          /* ERROR */
          <div className="px-6 py-16 text-center">
            <p className="font-medium text-red-600 dark:text-red-400">
              {error?.message || "Unable to load suppliers."}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {/* SUPPLIER TABLE */}
            <SupplierTable
              suppliers={paginatedSuppliers}
              canManage={canManage}
              onEdit={openEditDialog}
              onToggleStatus={setSupplierToToggle}
            />

            {/* PAGINATION */}
            {filteredSuppliers.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Showing{" "}
                  {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(
                    currentPage * PAGE_SIZE,
                    filteredSuppliers.length
                  )}{" "}
                  of {filteredSuppliers.length}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setPage((value) => Math.max(1, value - 1))
                    }
                    className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={17} />
                  </button>

                  <span className="min-w-20 text-center text-sm text-gray-600 dark:text-gray-300">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setPage((value) =>
                        Math.min(totalPages, value + 1)
                      )
                    }
                    className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
                    aria-label="Next page"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* CREATE / EDIT DIALOG */}
      <SupplierForm
        open={formOpen}
        onOpenChange={setFormOpen}
        supplier={selectedSupplier}
        onSubmit={handleFormSubmit}
        isSubmitting={isSaving}
      />

      {/* ACTIVATE / DEACTIVATE CONFIRMATION */}
      <Dialog.Root
        open={Boolean(supplierToToggle)}
        onOpenChange={(open) => {
          if (!open && !isStatusMutationPending) {
            setSupplierToToggle(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />

          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-gray-200 bg-white p-6 shadow-xl outline-none dark:border-gray-800 dark:bg-gray-950">
            <div className="flex items-start justify-between">
              <div>
                <Dialog.Title className="font-semibold text-gray-900 dark:text-white">
                  {supplierToToggle?.isActive
                    ? "Deactivate supplier?"
                    : "Activate supplier?"}
                </Dialog.Title>

                <Dialog.Description className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  {supplierToToggle?.isActive
                    ? `Are you sure you want to deactivate ${supplierToToggle?.name}? The supplier will no longer be available for new stock receipts.`
                    : `Are you sure you want to activate ${supplierToToggle?.name}?`}
                </Dialog.Description>
              </div>

              <Dialog.Close
                disabled={isStatusMutationPending}
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                aria-label="Close"
              >
                <X size={18} />
              </Dialog.Close>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSupplierToToggle(null)}
                disabled={isStatusMutationPending}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleToggleStatus}
                disabled={isStatusMutationPending}
                className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {isStatusMutationPending
                  ? "Please wait..."
                  : supplierToToggle?.isActive
                    ? "Deactivate"
                    : "Activate"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function SummaryCard({ label, value, description }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
        {description}
      </p>
    </div>
  );
}
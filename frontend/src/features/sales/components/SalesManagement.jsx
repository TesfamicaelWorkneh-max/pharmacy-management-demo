
"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  ClipboardList,
  ShoppingCart,
  CheckCircle2,
} from "lucide-react";

import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";

import { useSalesOrders } from "@/features/sales/hooks/useSales";

import SalesOrderList from "./SalesOrderList";
import SalesOrderForm from "./SalesOrderForm";
import SalesOrderDetails from "./SalesOrderDetails";

const STATUS_OPTIONS = [
  { value: "", label: "All active statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "IN_REVIEW", label: "In review" },
  { value: "RETURNED_TO_SELLER", label: "Returned to seller" },
  { value: "CANCELLED", label: "Cancelled" },
];

const ALL_STATUS_OPTIONS = [
  ...STATUS_OPTIONS,
  { value: "CONVERTED_TO_SALE", label: "Completed" },
];

export default function SalesManagement({ user }) {
  const role = user?.role;
  const isCashier = role === "CASHIER";

  const [page, setPage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("queue");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const queryParams = {
    page,
    limit: 20,
    ...(status ? { status } : {}),
  };

  const completedParams = {
    page: completedPage,
    limit: 20,
    status: "CONVERTED_TO_SALE",
  };

  // Existing order workflow.
  const queueQuery = useSalesOrders(queryParams, {
    enabled: !(isCashier && view === "completed"),
  });

  // Completed orders are fetched separately for cashiers.
  const completedQuery = useSalesOrders(completedParams, {
    enabled: isCashier && view === "completed",
  });

  const activeQuery =
    isCashier && view === "completed"
      ? completedQuery
      : queueQuery;

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = activeQuery;

  const responseData = data?.data ?? data;

  const orders = Array.isArray(responseData?.orders)
    ? responseData.orders
    : [];

  const pagination = responseData?.pagination ?? null;

  const currentPage =
    isCashier && view === "completed"
      ? completedPage
      : page;

  useEffect(() => {
    setPage(1);
  }, [status]);

  useEffect(() => {
    setSearch("");
    setStatus("");
    setPage(1);
    setCompletedPage(1);
  }, [view]);

  const normalizedSearch = search.trim().toLowerCase();

  const filteredOrders = normalizedSearch
    ? orders.filter((order) => {
        const orderNumber =
          order.orderNumber?.toLowerCase() ?? "";
        const saleNumber =
          order.sale?.saleNumber?.toLowerCase() ?? "";
        const seller =
          order.seller?.username?.toLowerCase() ?? "";

        return (
          orderNumber.includes(normalizedSearch) ||
          saleNumber.includes(normalizedSearch) ||
          seller.includes(normalizedSearch)
        );
      })
    : orders;

  const canCreateOrder = role === "SELLER";

  const handleCreateSuccess = () => {
    setIsCreateOpen(false);
    setPage(1);
    queueQuery.refetch();
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1) return;

    if (
      pagination?.totalPages &&
      nextPage > pagination.totalPages
    ) {
      return;
    }

    if (isCashier && view === "completed") {
      setCompletedPage(nextPage);
    } else {
      setPage(nextPage);
    }
  };

  const handleViewChange = (nextView) => {
    setView(nextView);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-blue-600" />

            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Sales management
            </h1>
          </div>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage sales orders, checkout, and completed sales.
          </p>
        </div>

        {canCreateOrder && (
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Create order
          </button>
        )}
      </div>

      {/* CASHIER VIEWS */}

      {isCashier && (
        <div className="flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
          <button
            type="button"
            onClick={() => handleViewChange("queue")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              view === "queue"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            Checkout queue
          </button>

          <button
            type="button"
            onClick={() => handleViewChange("completed")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              view === "completed"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            Completed sales
          </button>
        </div>
      )}

      {/* FILTERS */}

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row dark:border-gray-800 dark:bg-gray-900">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={
              view === "completed" && isCashier
                ? "Search sale number, order number, or seller..."
                : "Search order number or seller..."
            }
          />
        </div>

        {!(isCashier && view === "completed") && (
          <div className="w-full sm:w-60">
            <Select
              options={
                role === "MANAGER"
                  ? ALL_STATUS_OPTIONS
                  : STATUS_OPTIONS
              }
              value={
                (
                  role === "MANAGER"
                    ? ALL_STATUS_OPTIONS
                    : STATUS_OPTIONS
                ).find((option) => option.value === status) ||
                STATUS_OPTIONS[0]
              }
              onChange={(selected) =>
                setStatus(selected?.value ?? "")
              }
              isSearchable={false}
              isClearable={false}
              placeholder="Filter by status"
            />
          </div>
        )}
      </div>

      {/* LIST */}

      <SalesOrderList
        orders={filteredOrders}
        pagination={pagination}
        page={currentPage}
        onPageChange={handlePageChange}
        onViewOrder={setSelectedOrder}
        isLoading={isLoading}
        isFetching={isFetching}
        error={isError ? error : null}
        onRetry={refetch}
        userRole={role}
        viewMode={isCashier ? view : "orders"}
      />

      {/* CREATE ORDER */}

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6 dark:bg-gray-950">
            <SalesOrderForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </div>
        </div>
      )}

      {/* ORDER DETAILS */}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6 dark:bg-gray-950">
            <SalesOrderDetails
              orderId={selectedOrder.id}
              user={user}
              onClose={() => setSelectedOrder(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

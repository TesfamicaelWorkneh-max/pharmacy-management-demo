
"use client";

import { useState } from "react";
import {
  RotateCcw,
  Plus,
  ClipboardList,
  Clock3,
  Wallet,
  ArrowUpRight,
  SearchX,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";

import SalesReturnTable from "./SalesReturnTable";
import CreateSalesReturnDialog from "./CreateSalesReturnDialog";
import ReviewSalesReturnDialog from "./ReviewSalesReturnDialog";
import RecordRefundDialog from "./RecordRefundDialog";
import SalesReturnDetailsDialog from "./SalesReturnDetailsDialog";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Return Statuses" },
  { value: "PENDING", label: "Pending Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

const REFUND_OPTIONS = [
  { value: "ALL", label: "All Refund Statuses" },
  { value: "PENDING", label: "Pending Refund" },
  { value: "PAID", label: "Refund Paid" },
];

export default function SalesReturnManagement({
  returns = [],
  totalRecords = 0,
  pagination = {},
  isLoading = false,
  isFetching = false,
  isError = false,
  search,
  onSearchChange,
  status,
  onStatusChange,
  refundStatus,
  onRefundStatusChange,
  page = 1,
  onPageChange,
  canReview = false,
  canRefund = true,
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const pendingReview = returns.filter(
    (item) => item.status === "PENDING"
  ).length;

  const pendingRefunds = returns.filter(
    (item) =>
      item.status === "APPROVED" &&
      item.refundStatus === "PENDING"
  ).length;

  const paidRefunds = returns.filter(
    (item) => item.refundStatus === "PAID"
  ).length;

  const currentPage = pagination.page ?? page;
  const totalPages = pagination.totalPages ?? 0;

  const startRecord =
    totalRecords === 0
      ? 0
      : (currentPage - 1) * (pagination.limit || 10) + 1;

  const endRecord = Math.min(
    currentPage * (pagination.limit || 10),
    totalRecords
  );

  const hasPreviousPage =
    pagination.hasPreviousPage ?? currentPage > 1;

  const hasNextPage =
    pagination.hasNextPage ?? currentPage < totalPages;

  return (
    <div className="space-y-6 pb-8">
      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400">
            <RotateCcw size={23} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Sales Returns
            </h1>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Review returned products, manage approvals, and track customer refunds.
            </p>
          </div>
        </div>

        {canRefund && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 active:scale-[0.98]"
          >
            <Plus size={17} />
            Register Return
          </button>
        )}
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Returns"
          value={totalRecords}
          icon={ClipboardList}
          color="green"
          description="Matching records"
        />

        <SummaryCard
          label="Pending Review"
          value={pendingReview}
          icon={Clock3}
          color="amber"
          description="On this page"
        />

        <SummaryCard
          label="Pending Refunds"
          value={pendingRefunds}
          icon={Wallet}
          color="blue"
          description="On this page"
        />

        <SummaryCard
          label="Refunds Paid"
          value={paidRefunds}
          icon={ArrowUpRight}
          color="purple"
          description="On this page"
        />
      </div>

      {/* SEARCH AND FILTERS */}

      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center gap-2">
          <SearchX size={17} className="text-gray-400" />

          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            Search & Filters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <SearchInput
            label="Search returns"
            value={search}
            onChange={onSearchChange}
            placeholder="Return number, sale number, or ID..."
          />

          <Select
            label="Return status"
            options={STATUS_OPTIONS}
            value={
              STATUS_OPTIONS.find(
                (option) => option.value === status
              ) || STATUS_OPTIONS[0]
            }
            onChange={(option) =>
              onStatusChange(option?.value || "ALL")
            }
            isSearchable
            isClearable={false}
          />

          <Select
            label="Refund status"
            options={REFUND_OPTIONS}
            value={
              REFUND_OPTIONS.find(
                (option) => option.value === refundStatus
              ) || REFUND_OPTIONS[0]
            }
            onChange={(option) =>
              onRefundStatusChange(option?.value || "ALL")
            }
            isSearchable
            isClearable={false}
          />
        </div>
      </div>

      {/* ERROR */}

      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          Failed to load returns. Please try again.
        </div>
      )}

      {/* TABLE */}

      <SalesReturnTable
        returns={returns}
        totalRecords={totalRecords}
        isLoading={isLoading}
        canReview={canReview}
        canRefund={canRefund}
        onView={(saleReturn) => {
          setSelectedReturn(saleReturn);
          setDetailsOpen(true);
        }}
        onReview={(saleReturn) => {
          setSelectedReturn(saleReturn);
          setReviewOpen(true);
        }}
        onRefund={(saleReturn) => {
          setSelectedReturn(saleReturn);
          setRefundOpen(true);
        }}
      />

      {/* PAGINATION */}

      {!isLoading && totalRecords > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {startRecord}-{endRecord}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {totalRecords}
            </span>{" "}
            returns
          </p>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <button
              type="button"
              onClick={() => onPageChange?.(currentPage - 1)}
              disabled={!hasPreviousPage || isFetching}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => onPageChange?.(currentPage + 1)}
              disabled={!hasNextPage || isFetching}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* FETCHING INDICATOR */}

      {isFetching && (
        <div className="flex items-center justify-end gap-2 text-xs text-gray-500 dark:text-gray-400">
          <RefreshCw size={13} className="animate-spin" />
          Updating results...
        </div>
      )}

      {/* DIALOGS */}

      <CreateSalesReturnDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <ReviewSalesReturnDialog
        saleReturn={selectedReturn}
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
      />

      <RecordRefundDialog
        saleReturn={selectedReturn}
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
      />

      <SalesReturnDetailsDialog
        returnId={selectedReturn?.id}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  color,
  description,
}) {
  const colors = {
    green: "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
    purple: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400",
  };

  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {label}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color]}`}
        >
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">
        {description}
      </p>
    </div>
  );
}

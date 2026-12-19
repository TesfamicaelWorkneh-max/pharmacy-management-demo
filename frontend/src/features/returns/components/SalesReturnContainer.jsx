
"use client";

import { useState } from "react";
import { toast } from "sonner";

import { useSaleReturns } from "../hooks/useReturns";
import SalesReturnManagement from "./SalesReturnManagement";

const PAGE_SIZE = 10;

export default function SalesReturnContainer({ role }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [refundStatus, setRefundStatus] = useState("ALL");

  const queryParams = {
    page,
    limit: PAGE_SIZE,
    search: search.trim(),
    status,
    refundStatus,
  };

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
  } = useSaleReturns(queryParams);

  const returns = data?.data?.returns ?? [];

  const pagination = data?.data?.pagination ?? {
    page,
    limit: PAGE_SIZE,
    totalRecords: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  const totalRecords = pagination.totalRecords ?? 0;

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleRefundStatusChange = (value) => {
    setRefundStatus(value);
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1) return;

    if (
      pagination.totalPages > 0 &&
      nextPage > pagination.totalPages
    ) {
      return;
    }

    setPage(nextPage);
  };

  if (isError) {
    toast.error(
      error?.message || "Failed to load sales returns."
    );
  }

  return (
    <SalesReturnManagement
      returns={returns}
      totalRecords={totalRecords}
      pagination={pagination}
      page={page}
      onPageChange={handlePageChange}
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      search={search}
      onSearchChange={handleSearchChange}
      status={status}
      onStatusChange={handleStatusChange}
      refundStatus={refundStatus}
      onRefundStatusChange={handleRefundStatusChange}
      canReview={role === "MANAGER"}
      canRefund={role === "CASHIER"}
    />
  );
}

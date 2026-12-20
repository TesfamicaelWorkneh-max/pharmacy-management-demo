
"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/features/auth/hooks/useAuth";

import ReportsHeader from "./ReportsHeader";
import ReportsDateFilter from "./ReportsDateFilter";
import ReportsKpiCards from "./ReportsKpiCards";
import ProfitTrendChart from "./ProfitTrendChart";
import PaymentMethodBreakdown from "./PaymentMethodBreakdown";
import PeriodComparison from "./PeriodComparison";
import ProductProfitability from "./ProductProfitability";
import CategoryProfitability from "./CategoryProfitability";
import SalesReport from "./SalesReport";
import ReturnsReport from "./ReturnsReport";

import {
  useReportsOverview,
  useProfitTrend,
  usePeriodComparison,
} from "../hooks/useReports";

import { getReportExport } from "../api/reports.api";
import { generateReportsPdf } from "../utils/generateReportsPdf";

import {
  toAddisStartDate,
  toAddisEndDate,
} from "../utils/reports.utils";

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

function getAddisDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function shiftDate(dateString, amount) {
  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + amount),
  );

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

// --------------------------------------------------
// ERROR MESSAGE
// --------------------------------------------------

function ReportError({ message, onRetry }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
      <AlertCircle
        size={20}
        className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
      />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-red-800 dark:text-red-300">
          Unable to load reports
        </p>

        <p className="mt-1 text-sm text-red-700 dark:text-red-400">
          {message || "Something went wrong while loading report data."}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-3 text-sm font-semibold text-red-700 underline underline-offset-4 dark:text-red-300"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN CONTAINER
// --------------------------------------------------

export default function ReportsContainer() {
  const { accessToken, user } = useAuth();

  const isManager = user?.role === "MANAGER";

  const [isDownloading, setIsDownloading] = useState(false);

  // ----------------------------------------------
  // DATE RANGE
  // ----------------------------------------------

  const today = getAddisDate();

  const [dateRange, setDateRange] = useState({
    startDate: shiftDate(today, -29),
    endDate: today,
  });

  const [trendPeriod, setTrendPeriod] = useState("day");

  // ----------------------------------------------
  // COMMON REPORT PARAMETERS
  // ----------------------------------------------

  const params = useMemo(
    () => ({
      startDate: toAddisStartDate(dateRange.startDate),
      endDate: toAddisEndDate(dateRange.endDate),
    }),
    [dateRange.startDate, dateRange.endDate],
  );

  const trendParams = useMemo(
    () => ({
      ...params,
      period: trendPeriod,
    }),
    [params, trendPeriod],
  );

  // ----------------------------------------------
  // OVERVIEW QUERY
  // ----------------------------------------------

  const {
    data: overview,
    isLoading: isOverviewLoading,
    isFetching: isOverviewFetching,
    isError: isOverviewError,
    error: overviewError,
    refetch: refetchOverview,
  } = useReportsOverview({
    params,
    token: accessToken,
  });

  // ----------------------------------------------
  // PROFIT TREND QUERY
  // ----------------------------------------------

  const {
    data: trendData,
    isLoading: isTrendLoading,
    isError: isTrendError,
    error: trendError,
    refetch: refetchTrend,
  } = useProfitTrend({
    params: trendParams,
    token: accessToken,
  });

  // ----------------------------------------------
  // PERIOD COMPARISON QUERY
  // ----------------------------------------------

  const {
    data: comparisonData,
    isLoading: isComparisonLoading,
    isError: isComparisonError,
    error: comparisonError,
    refetch: refetchComparison,
  } = usePeriodComparison({
    params,
    token: accessToken,
  });

  // ----------------------------------------------
  // PDF DOWNLOAD
  // ----------------------------------------------

  const handleDownloadPdf = async () => {
    if (!isManager) {
      toast.error("You are not authorized to export reports.");
      return;
    }

    if (!accessToken) {
      toast.error("Your session has expired. Please log in again.");
      return;
    }

    if (isDownloading) return;

    try {
      setIsDownloading(true);

      const exportParams = {
        ...params,
        period: trendPeriod,
      };

      const response = await getReportExport(
        exportParams,
        accessToken
      );

      const reportData = response?.data;

      if (!reportData) {
        throw new Error("The server returned an empty report.");
      }

      generateReportsPdf(reportData);

      toast.success("Report PDF downloaded successfully.");
    } catch (error) {
      console.error("Report PDF export error:", error);

      toast.error(
        error?.message || "Unable to generate the report PDF."
      );
    } finally {
      setIsDownloading(false);
    }
  };

  // ----------------------------------------------
  // HANDLERS
  // ----------------------------------------------

  const handleDateChange = ({ startDate, endDate }) => {
    setDateRange({
      startDate,
      endDate,
    });
  };

  const handleRetryAll = () => {
    if (isOverviewError) refetchOverview();
    if (isTrendError) refetchTrend();
    if (isComparisonError) refetchComparison();
  };

  const hasErrors =
    isOverviewError || isTrendError || isComparisonError;

  // ----------------------------------------------
  // RENDER
  // ----------------------------------------------

  return (
    <div className="space-y-6 pb-8">

      {/* HEADER */}

      <div className="flex flex-col gap-3">
        {isManager ? (
          <ReportsHeader
            onDownload={handleDownloadPdf}
            isDownloading={isDownloading}
          />
        ) : (
          <ReportsHeader />
        )}
      </div>

      {/* DATE FILTER */}

      <ReportsDateFilter
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        onDateChange={handleDateChange}
      />

      {/* GLOBAL ERROR */}

      {hasErrors && (
        <ReportError
          message={
            overviewError?.message ||
            trendError?.message ||
            comparisonError?.message
          }
          onRetry={handleRetryAll}
        />
      )}

      {/* BUSINESS OVERVIEW */}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Business overview
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Your pharmacy's performance during the selected period.
            </p>
          </div>

          {isOverviewFetching && !isOverviewLoading && (
            <Loader2
              size={17}
              className="animate-spin text-emerald-600"
            />
          )}
        </div>

        <ReportsKpiCards
          data={overview}
          isLoading={isOverviewLoading}
        />
      </section>

      {/* PROFIT TREND + PAYMENT METHODS */}

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ProfitTrendChart
          data={trendData}
          period={trendPeriod}
          onPeriodChange={setTrendPeriod}
          isLoading={isTrendLoading}
        />

        <PaymentMethodBreakdown
          data={overview}
          isLoading={isOverviewLoading}
        />
      </section>

      {/* PERIOD COMPARISON */}

      <section>
        <PeriodComparison
          data={comparisonData}
          isLoading={isComparisonLoading}
        />
      </section>

      {/* PRODUCT PROFITABILITY */}

      <section>
        <ProductProfitability
          key={`products-${dateRange.startDate}-${dateRange.endDate}`}
          params={params}
          token={accessToken}
        />
      </section>

      {/* CATEGORY PROFITABILITY */}

      <section>
        <CategoryProfitability
          key={`categories-${dateRange.startDate}-${dateRange.endDate}`}
          params={params}
          token={accessToken}
        />
      </section>

      {/* SALES REPORT */}

      <section>
        <SalesReport
          key={`sales-${dateRange.startDate}-${dateRange.endDate}`}
          params={params}
          token={accessToken}
        />
      </section>

      {/* RETURNS REPORT */}

      <section>
        <ReturnsReport
          key={`returns-${dateRange.startDate}-${dateRange.endDate}`}
          params={params}
          token={accessToken}
        />
      </section>

    </div>
  );
}

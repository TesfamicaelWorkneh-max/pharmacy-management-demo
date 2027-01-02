
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  BarChart3,
  ShoppingCart,
  TrendingUp,
  Package,
  RotateCcw,
  CalendarDays,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

import { useAuth } from "@/features/auth/hooks/useAuth";

import {
  getReportsOverview,
  getProfitTrend,
  getProductProfitability,
  getCategoryProfitability,
  getSalesReport,
  getReturnsReport,
  getPeriodComparison,
  getExpiryReport,
  getLowStockReport,
  getInventoryValuationReport,
  getLossReport,
} from "../api/reports.api";

import {
  toAddisStartDate,
  toAddisEndDate,
} from "../utils/reports.utils";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const PAGE_SIZE = 100;
const PREVIEW_LIMIT = 25;
const BUSINESS_TIMEZONE = "Africa/Addis_Ababa";

// --------------------------------------------------
// AVAILABLE REPORTS
// --------------------------------------------------

const REPORTS = [
  {
    id: "overview",
    label: "Business Overview",
    description: "Summary of pharmacy business performance.",
    icon: BarChart3,
    type: "summary",
    dateMode: "period",
    paginated: false,
    endpoint: getReportsOverview,
  },
  {
    id: "sales",
    label: "Sales Report",
    description: "Sales transactions and financial details.",
    icon: ShoppingCart,
    type: "table",
    dateMode: "period",
    paginated: true,
    endpoint: getSalesReport,
  },
  {
    id: "profitTrend",
    label: "Profit Trend",
    description: "Profit performance over time.",
    icon: TrendingUp,
    type: "table",
    dateMode: "period",
    paginated: false,
    endpoint: getProfitTrend,
  },
  {
    id: "productProfitability",
    label: "Product Profitability",
    description: "Sales and profit performance by product.",
    icon: Package,
    type: "table",
    dateMode: "period",
    paginated: true,
    endpoint: getProductProfitability,
  },
  {
    id: "categoryProfitability",
    label: "Category Profitability",
    description: "Sales and profit performance by category.",
    icon: BarChart3,
    type: "table",
    dateMode: "period",
    paginated: true,
    endpoint: getCategoryProfitability,
  },
  {
    id: "returns",
    label: "Returns Report",
    description: "Approved returns and refund activity.",
    icon: RotateCcw,
    type: "table",
    dateMode: "period",
    paginated: true,
    endpoint: getReturnsReport,
  },
  {
    id: "comparison",
    label: "Period Comparison",
    description: "Compare current and previous period performance.",
    icon: TrendingUp,
    type: "summary",
    dateMode: "period",
    paginated: false,
    endpoint: getPeriodComparison,
  },
  {
    id: "inventoryValuation",
    label: "Inventory Valuation",
    description: "Current inventory quantities and stock value.",
    icon: Package,
    type: "table",
    dateMode: "snapshot",
    paginated: false,
    endpoint: getInventoryValuationReport,
  },
  {
    id: "lowStock",
    label: "Low Stock Report",
    description: "Current products requiring replenishment.",
    icon: Package,
    type: "table",
    dateMode: "snapshot",
    paginated: false,
    endpoint: getLowStockReport,
  },
  {
    id: "expiry",
    label: "Expiry Report",
    description: "Expired and soon-to-expire inventory batches.",
    icon: Clock,
    type: "table",
    dateMode: "snapshot",
    paginated: false,
    endpoint: getExpiryReport,
  },
  {
    id: "loss",
    label: "Loss Report",
    description:
      "Inventory losses from write-offs and return dispositions.",
    icon: RotateCcw,
    type: "table",
    dateMode: "period",
    paginated: false,
    endpoint: getLossReport,
  },
];

// --------------------------------------------------
// REPORTS NOT YET CONNECTED
// --------------------------------------------------

const FUTURE_REPORTS = [
  {
    id: "inventoryMovements",
    label: "Inventory Movements",
    description: "Stock receipt, sale, return, and adjustment history.",
  },
  {
    id: "stockReceiving",
    label: "Stock Receiving Report",
    description: "Stock receipts and supplier delivery records.",
  },
  {
    id: "supplierInvoices",
    label: "Supplier Invoice Report",
    description: "Supplier invoices and payment history.",
  },
  {
    id: "expenses",
    label: "Expense Report",
    description: "Recorded pharmacy operating expenses.",
  },
  {
    id: "netProfitLoss",
    label: "Net Profit & Loss",
    description: "Gross profit minus recorded operating expenses.",
  },
];

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

function getBusinessDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function getDefaultDates() {
  const today = getBusinessDate();
  const start = new Date(`${today}T12:00:00`);

  start.setDate(start.getDate() - 29);

  return {
    startDate: getBusinessDate(start),
    endDate: today,
  };
}

function formatDateTime(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: BUSINESS_TIMEZONE,
  }).format(date);
}

function formatDateOnly(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: BUSINESS_TIMEZONE,
  }).format(date);
}

// --------------------------------------------------
// FIELD HELPERS
// --------------------------------------------------

function isTechnicalIdKey(key) {
  const normalized = String(key).toLowerCase();

  return (
    normalized === "id" ||
    normalized === "uuid" ||
    normalized.endsWith("uuid") ||
    normalized.endsWith("id")
  );
}

function shouldHideField(key) {
  const normalized = String(key).toLowerCase();

  return (
    normalized === "__typename" ||
    isTechnicalIdKey(normalized)
  );
}

// --------------------------------------------------
// FRIENDLY REPORT COLUMN HEADERS
// --------------------------------------------------

function formatHeader(key) {
  const original = String(key);

  if (/^productname$/i.test(original)) {
    return "Product Name";
  }

  if (/^itemname$/i.test(original)) {
    return "Returned Item Name";
  }

  if (/^returneditemname$/i.test(original)) {
    return "Returned Item Name";
  }

  if (/^returnedproductname$/i.test(original)) {
    return "Returned Product Name";
  }

  let formatted = original
    .replace(/\./g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const lower = formatted.toLowerCase();

  if (
    lower.includes("returned item") &&
    lower.endsWith(" name")
  ) {
    formatted = formatted.replace(/name$/i, "Name");
  } else if (
    lower.includes("returned product") &&
    lower.endsWith(" name")
  ) {
    formatted = formatted.replace(/name$/i, "Name");
  } else if (
    lower.includes("product") &&
    lower.endsWith(" name")
  ) {
    formatted = formatted.replace(/name$/i, "Name");
  }

  return formatted.replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(value);
  }

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => formatValue(item))
      .filter((item) => item !== "-")
      .join(", ");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .filter(([key]) => !shouldHideField(key))
      .map(([key, item]) => {
        return `${formatHeader(key)}: ${formatValue(item)}`;
      })
      .filter(Boolean)
      .join("; ");
  }

  return String(value);
}

function formatCellValue(key, value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const normalizedKey = String(key).toLowerCase();

  if (
    typeof value === "string" &&
    /date|time|at$/.test(normalizedKey) &&
    /^\d{4}-\d{2}-\d{2}t/i.test(value)
  ) {
    return formatDateTime(value);
  }

  if (
    typeof value === "string" &&
    /date$/.test(normalizedKey) &&
    /^\d{4}-\d{2}-\d{2}/.test(value)
  ) {
    return formatDateOnly(value);
  }

  return formatValue(value);
}

// --------------------------------------------------
// RESPONSE HELPERS
// --------------------------------------------------

function getRowsFromResponse(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (!data || typeof data !== "object") {
    return [];
  }

  const possibleArrays = [
    data.results,
    data.rows,
    data.items,
    data.records,
    data.sales,
    data.returns,
    data.products,
    data.categories,
    data.trend,
    data.batches,
    data.losses,
    data.writeOffs,
    data.expiry,
    data.lowStock,
    data.valuation,
    data.data,
  ];

  const rows = possibleArrays.find(Array.isArray);

  if (rows) {
    return rows;
  }

  if (data.report && typeof data.report === "object") {
    return getRowsFromResponse(data.report);
  }

  return [];
}

// --------------------------------------------------
// NORMALIZE NESTED REPORT DATA
// --------------------------------------------------

function normalizeReportRow(row, prefix = "") {
  const result = {};

  function flatten(value, currentPrefix) {
    if (value === null || value === undefined) {
      result[currentPrefix || "Value"] = "-";
      return;
    }

    if (typeof value !== "object") {
      result[currentPrefix || "Value"] = formatCellValue(
        currentPrefix,
        value
      );

      return;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        result[currentPrefix || "Value"] = "-";
        return;
      }

      const containsObjects = value.some(
        (item) => item !== null && typeof item === "object"
      );

      if (containsObjects) {
        value.forEach((item, index) => {
          const itemPrefix = `${currentPrefix}.${index + 1}`;

          if (
            item !== null &&
            typeof item === "object"
          ) {
            flatten(item, itemPrefix);
          } else {
            result[itemPrefix] = formatCellValue(
              currentPrefix,
              item
            );
          }
        });

        return;
      }

      result[currentPrefix || "Value"] = value
        .map((item) => formatValue(item))
        .filter((item) => item !== "-")
        .join(", ");

      return;
    }

    const entries = Object.entries(value);

    if (entries.length === 0) {
      result[currentPrefix || "Value"] = "-";
      return;
    }

    entries.forEach(([key, item]) => {
      if (shouldHideField(key)) {
        return;
      }

      const nextPrefix = currentPrefix
        ? `${currentPrefix}.${key}`
        : key;

      if (item !== null && typeof item === "object") {
        flatten(item, nextPrefix);
        return;
      }

      result[nextPrefix] = formatCellValue(
        nextPrefix,
        item
      );
    });
  }

  flatten(row, prefix);

  return result;
}

function normalizeReportRows(rows) {
  if (!Array.isArray(rows)) {
    return [];
  }

  return rows.map((row) => normalizeReportRow(row));
}

// --------------------------------------------------
// TABLE COLUMNS
// --------------------------------------------------

function getColumns(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return [];
  }

  const keys = new Set();

  rows.forEach((row) => {
    if (
      row &&
      typeof row === "object" &&
      !Array.isArray(row)
    ) {
      Object.keys(row).forEach((key) => {
        if (!shouldHideField(key)) {
          keys.add(key);
        }
      });
    }
  });

  return Array.from(keys);
}

// --------------------------------------------------
// FILE HELPERS
// --------------------------------------------------

function getFileName(reportId, extension) {
  const date = getBusinessDate();

  return `pharmacy-${reportId}-report-${date}.${extension}`;
}

function flattenObject(object, prefix = "") {
  return normalizeReportRow(object, prefix);
}

function getSummaryRows(data) {
  if (!data || typeof data !== "object") {
    return [];
  }

  if (Array.isArray(data)) {
    return normalizeReportRows(data);
  }

  const flattened = flattenObject(data);

  return Object.entries(flattened).map(([key, value]) => ({
    Metric: formatHeader(key),
    Value: value,
  }));
}

function getPeriodParams(startDate, endDate) {
  return {
    startDate: toAddisStartDate(startDate),
    endDate: toAddisEndDate(endDate),
  };
}

function getExportTitle(activeReport, activeFutureReport) {
  return activeReport?.label || activeFutureReport?.label || "Report";
}

function getExportRows(reportRows, columns) {
  return reportRows.map((row) =>
    columns.map((column) => formatCellValue(column, row[column]))
  );
}

function getColumnWidth(column, rows) {
  const header = formatHeader(column);

  const sampleValues = rows
    .slice(0, 100)
    .map((row) => formatCellValue(column, row[column]));

  const longestValue = sampleValues.reduce(
    (max, value) => Math.max(max, String(value).length),
    0
  );

  return Math.min(
    Math.max(
      header.length + 3,
      Math.min(longestValue + 2, 32),
      12
    ),
    36
  );
}

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function ReportExportCenter() {
  const { accessToken, user } = useAuth();

  const defaultDates = useMemo(() => getDefaultDates(), []);

  const [selectedReport, setSelectedReport] = useState("sales");
  const [startDate, setStartDate] = useState(defaultDates.startDate);
  const [endDate, setEndDate] = useState(defaultDates.endDate);
  const [period, setPeriod] = useState("day");
  const [searchTerm, setSearchTerm] = useState("");

  const [reportData, setReportData] = useState(null);
  const [reportRows, setReportRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // ACTIVE REPORT
  // --------------------------------------------------

  const activeReport = REPORTS.find(
    (report) => report.id === selectedReport
  );

  const activeFutureReport = FUTURE_REPORTS.find(
    (report) => report.id === selectedReport
  );

  const isFutureReport = Boolean(activeFutureReport);

  const isSnapshotReport =
    activeReport?.dateMode === "snapshot";

  // --------------------------------------------------
  // FETCH ALL PAGINATED REPORT DATA
  // --------------------------------------------------

  const fetchAllPages = useCallback(
    async (endpoint, params) => {
      const firstResponse = await endpoint(
        {
          ...params,
          page: 1,
          limit: PAGE_SIZE,
        },
        accessToken
      );

      const firstData = firstResponse?.data;
      const firstRows = getRowsFromResponse(firstData);

      const totalPages =
        firstData?.pagination?.totalPages ??
        firstData?.meta?.totalPages ??
        firstData?.totalPages ??
        1;

      if (
        !Number.isFinite(Number(totalPages)) ||
        Number(totalPages) <= 1
      ) {
        return firstRows;
      }

      const pageNumbers = Array.from(
        {
          length: Math.min(Number(totalPages), 100) - 1,
        },
        (_, index) => index + 2
      );

      const pageResponses = await Promise.all(
        pageNumbers.map((page) =>
          endpoint(
            {
              ...params,
              page,
              limit: PAGE_SIZE,
            },
            accessToken
          )
        )
      );

      return [
        ...firstRows,
        ...pageResponses.flatMap((response) =>
          getRowsFromResponse(response?.data)
        ),
      ];
    },
    [accessToken]
  );

  // --------------------------------------------------
  // LOAD REPORT
  // --------------------------------------------------

  const loadReport = useCallback(async () => {
    if (!accessToken) {
      setError("Please sign in to access reports.");
      return;
    }

    if (!activeReport) {
      setReportData(null);
      setReportRows([]);
      setError("Please select a valid report.");
      return;
    }

    if (!isSnapshotReport) {
      if (!startDate || !endDate) {
        setError("Please select a start date and end date.");
        return;
      }

      if (new Date(startDate) > new Date(endDate)) {
        setError("Start date cannot be after end date.");
        return;
      }
    }

    setLoading(true);
    setError("");

    try {
      const params = isSnapshotReport
        ? {}
        : getPeriodParams(startDate, endDate);

      if (selectedReport === "profitTrend") {
        params.period = period;
      }

      let response;
      let rows = [];

      if (activeReport.type === "table") {
        if (activeReport.paginated) {
          rows = await fetchAllPages(
            activeReport.endpoint,
            params
          );

          response = {
            data: {
              results: rows,
            },
          };
        } else {
          response = await activeReport.endpoint(
            params,
            accessToken
          );

          rows = getRowsFromResponse(response?.data);
        }
      } else {
        response = await activeReport.endpoint(
          params,
          accessToken
        );
      }

      const data = response?.data;

      setReportData(data ?? null);

      setReportRows(
        activeReport.type === "table"
          ? normalizeReportRows(rows)
          : getSummaryRows(data)
      );

      if (!data) {
        setError("No report data was returned.");
      }
    } catch (err) {
      console.error("Report loading failed:", err);

      setReportData(null);
      setReportRows([]);

      setError(
        err?.message ||
          "Unable to load the report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [
    accessToken,
    activeReport,
    endDate,
    fetchAllPages,
    isSnapshotReport,
    period,
    selectedReport,
    startDate,
  ]);

  // --------------------------------------------------
  // LOAD WHEN FILTERS OR REPORT CHANGE
  // --------------------------------------------------

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  // --------------------------------------------------
  // TABLE COLUMNS
  // --------------------------------------------------

  const columns = useMemo(
    () => getColumns(reportRows),
    [reportRows]
  );

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const filteredRows = useMemo(() => {
    if (!searchTerm.trim()) {
      return reportRows;
    }

    const search = searchTerm.toLowerCase();

    return reportRows.filter((row) =>
      Object.values(row).some((value) =>
        formatValue(value).toLowerCase().includes(search)
      )
    );
  }, [reportRows, searchTerm]);

  // --------------------------------------------------
  // REPORT PERIOD LABEL
  // --------------------------------------------------

  const reportPeriod =
    activeReport?.dateMode === "snapshot"
      ? "Current Inventory Snapshot"
      : `Period: ${startDate} to ${endDate}`;

  // --------------------------------------------------
  // EXCEL EXPORT
  // --------------------------------------------------

  const handleExportExcel = useCallback(() => {
    if (!reportRows.length) {
      toast.error("There is no report data to export.");
      return;
    }

    setExporting(true);

    try {
      const reportTitle = getExportTitle(
        activeReport,
        activeFutureReport
      );

      const tableHeaders = columns.map(formatHeader);
      const tableRows = getExportRows(reportRows, columns);

      const worksheetData = [
        ["PHARMACY MANAGEMENT SYSTEM"],
        [reportTitle],
        ["Report Period", reportPeriod],
        ["Generated On", formatDateTime(new Date().toISOString())],
        ["Total Records", reportRows.length],
        [],
        tableHeaders,
        ...tableRows,
      ];

      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

      worksheet["!cols"] = columns.map((column) => ({
        wch: getColumnWidth(column, reportRows),
      }));

      worksheet["!rows"] = [
        { hpt: 26 },
        { hpt: 22 },
        { hpt: 18 },
        { hpt: 18 },
        { hpt: 18 },
        { hpt: 8 },
        { hpt: 24 },
      ];

      const lastColumn = Math.max(columns.length - 1, 0);

      worksheet["!merges"] = [
        {
          s: { r: 0, c: 0 },
          e: { r: 0, c: lastColumn },
        },
        {
          s: { r: 1, c: 0 },
          e: { r: 1, c: lastColumn },
        },
      ];

      const headerRowIndex = 6;

      worksheet["!autofilter"] = {
        ref: XLSX.utils.encode_range({
          s: { r: headerRowIndex, c: 0 },
          e: {
            r: headerRowIndex + reportRows.length,
            c: lastColumn,
          },
        }),
      };

      worksheet["!freeze"] = {
        xSplit: 0,
        ySplit: headerRowIndex + 1,
        topLeftCell: `A${headerRowIndex + 2}`,
        activePane: "bottomLeft",
        state: "frozen",
      };

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Report"
      );

      workbook.Props = {
        Title: reportTitle,
        Subject: "Pharmacy Management Report",
        Author: "Pharmacy Management System",
        Company: "Pharmacy Management System",
        CreatedDate: new Date(),
      };

      XLSX.writeFile(
        workbook,
        getFileName(selectedReport, "xlsx")
      );

      toast.success("Excel report exported successfully.");
    } catch (err) {
      console.error("Excel export failed:", err);
      toast.error("Failed to export Excel report.");
    } finally {
      setExporting(false);
    }
  }, [
    activeFutureReport,
    activeReport,
    columns,
    reportPeriod,
    reportRows,
    selectedReport,
  ]);

  // --------------------------------------------------
  // PDF EXPORT
  // --------------------------------------------------

  const handleExportPdf = useCallback(() => {
    if (!reportRows.length) {
      toast.error("There is no report data to export.");
      return;
    }

    setExporting(true);

    try {
      const reportTitle = getExportTitle(
        activeReport,
        activeFutureReport
      );

      // Use A3 for wider reports.
      // This keeps the complete table on one page width.
      const wideReport = columns.length > 6;
      const veryWideReport = columns.length > 12;

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: wideReport ? "a3" : "a4",
      });

      const pageWidth = doc.internal.pageSize.getWidth();

      const marginLeft = 10;
      const marginRight = 10;
      const availableWidth =
        pageWidth - marginLeft - marginRight;

      const drawHeader = () => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(17);
        doc.setTextColor(31, 41, 55);

        doc.text(
          "PHARMACY MANAGEMENT SYSTEM",
          14,
          15
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(37, 99, 235);

        doc.text(reportTitle, 14, 23);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(75, 85, 99);

        doc.text(reportPeriod, 14, 29);

        doc.text(
          `Generated: ${formatDateTime(new Date().toISOString())}`,
          pageWidth - 14,
          29,
          { align: "right" }
        );

        doc.setDrawColor(209, 213, 219);

        doc.line(
          14,
          32,
          pageWidth - 14,
          32
        );
      };

      drawHeader();

      const tableHeaders = columns.map(formatHeader);
      const tableBody = getExportRows(reportRows, columns);

      // Calculate equal, bounded column widths so the table
      // stays within the available page width.
      const preferredWidths = columns.map((column) => {
        const headerLength = formatHeader(column).length;

        const sampleLength = reportRows
          .slice(0, 50)
          .reduce((max, row) => {
            const value = formatCellValue(column, row[column]);

            return Math.max(max, String(value).length);
          }, 0);

        return Math.min(
          Math.max(headerLength, Math.min(sampleLength, 24), 8),
          28
        );
      });

      const totalPreferredWidth = preferredWidths.reduce(
        (sum, width) => sum + width,
        0
      );

      const columnStyles = {};

      preferredWidths.forEach((width, index) => {
        columnStyles[index] = {
          cellWidth:
            totalPreferredWidth > 0
              ? (width / totalPreferredWidth) * availableWidth
              : availableWidth / Math.max(columns.length, 1),
        };
      });

      autoTable(doc, {
        startY: 36,

        head: [tableHeaders],
        body: tableBody,

        theme: "grid",

        tableWidth: availableWidth,

        // Important: never create additional horizontal pages.
        // All columns remain together on the same page width.
        horizontalPageBreak: false,

        styles: {
          font: "helvetica",
          fontSize: veryWideReport ? 5.5 : wideReport ? 6.5 : 8,
          cellPadding: veryWideReport ? 1 : wideReport ? 1.5 : 2.5,
          overflow: "linebreak",
          valign: "middle",
          textColor: [55, 65, 81],
          lineColor: [229, 231, 235],
          lineWidth: 0.1,
        },

        columnStyles,

        headStyles: {
          fillColor: [31, 41, 55],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: veryWideReport ? 5.5 : wideReport ? 6.5 : 8,
          cellPadding: veryWideReport ? 1.5 : 2.5,
          valign: "middle",
        },

        alternateRowStyles: {
          fillColor: [245, 247, 250],
        },

        margin: {
          top: 36,
          left: marginLeft,
          right: marginRight,
          bottom: 18,
        },

        showHead: "everyPage",

        // Avoid splitting an individual record vertically.
        rowPageBreak: "avoid",

        // Do not use horizontalPageBreakRepeat or
        // horizontalPageBreakBehaviour when horizontal
        // page breaking is disabled.

        didDrawPage: () => {
          drawHeader();

          const pageNumber = doc.internal.getNumberOfPages();

          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(107, 114, 128);

          doc.text(
            `Page ${pageNumber}`,
            pageWidth - 14,
            doc.internal.pageSize.getHeight() - 8,
            { align: "right" }
          );

          doc.text(
            "Pharmacy Management System | Confidential Report",
            14,
            doc.internal.pageSize.getHeight() - 8
          );
        },
      });

      doc.save(getFileName(selectedReport, "pdf"));

      toast.success("PDF report exported successfully.");
    } catch (err) {
      console.error("PDF export failed:", err);
      toast.error("Failed to export PDF report.");
    } finally {
      setExporting(false);
    }
  }, [
    activeFutureReport,
    activeReport,
    columns,
    reportPeriod,
    reportRows,
    selectedReport,
  ]);

  // --------------------------------------------------
  // MANAGER ACCESS
  // --------------------------------------------------

  if (user?.role !== "MANAGER") {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-center">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />

          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Access Denied
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            This page is available to pharmacy managers only.
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Report & Export Center
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Select a report, apply filters, preview your data, and export it.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 dark:border-blue-900 dark:bg-blue-950/40">
          <FileSpreadsheet className="h-5 w-5 text-blue-600 dark:text-blue-400" />

          <div>
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
              Manager Report Center
            </p>

            <p className="text-xs text-blue-600 dark:text-blue-400">
              PDF and Excel exports
            </p>
          </div>
        </div>
      </div>

      {/* Connected Reports */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Available Reports
          </h2>

          <span className="text-xs text-gray-500">
            {REPORTS.length} connected reports
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {REPORTS.map((report) => {
            const Icon = report.icon;
            const selected = selectedReport === report.id;

            return (
              <button
                key={report.id}
                type="button"
                onClick={() => {
                  setSelectedReport(report.id);
                  setSearchTerm("");
                }}
                className={`rounded-xl border p-4 text-left transition ${
                  selected
                    ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100 dark:border-blue-400 dark:bg-blue-950/40 dark:ring-blue-900"
                    : "border-gray-200 bg-white hover:border-blue-300 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-700"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`rounded-lg p-2 ${
                      selected
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  {selected && (
                    <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  )}
                </div>

                <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
                  {report.label}
                </h3>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {report.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Reports Still Planned */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Additional Report Categories
          </h2>

          <span className="text-xs text-gray-500">
            {FUTURE_REPORTS.length} planned
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {FUTURE_REPORTS.map((report) => (
            <div
              key={report.id}
              className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {report.label}
                </h3>

                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  Planned
                </span>
              </div>

              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                {report.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-blue-600 dark:text-blue-400" />

          <h2 className="font-semibold text-gray-900 dark:text-white">
            Report Filters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {!isSnapshotReport && (
            <>
              <div>
                <label
                  htmlFor="report-start-date"
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Start Date
                </label>

                <input
                  id="report-start-date"
                  type="date"
                  value={startDate}
                  max={endDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-blue-950"
                />
              </div>

              <div>
                <label
                  htmlFor="report-end-date"
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  End Date
                </label>

                <input
                  id="report-end-date"
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-blue-950"
                />
              </div>
            </>
          )}

          {selectedReport === "profitTrend" && (
            <div>
              <label
                htmlFor="report-period"
                className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Trend Grouping
              </label>

              <div className="relative">
                <select
                  id="report-period"
                  value={period}
                  onChange={(event) => setPeriod(event.target.value)}
                  className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-blue-950"
                >
                  <option value="day">Daily</option>
                  <option value="week">Weekly</option>
                  <option value="month">Monthly</option>
                  <option value="year">Yearly</option>
                </select>

                <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-gray-500" />
              </div>
            </div>
          )}

          <div className="flex items-end">
            <button
              type="button"
              onClick={loadReport}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}

              Refresh Report
            </button>
          </div>
        </div>

        {isSnapshotReport && (
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            This report displays current inventory data. Date filters are not applicable.
          </p>
        )}
      </section>

      {/* Report Preview */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {activeReport?.label || "Report Preview"}
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {reportPeriod}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={loading || exporting || !reportRows.length}
              className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <FileText className="h-4 w-4 text-red-500" />
              Export PDF
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={loading || exporting || !reportRows.length}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}

              Export Excel
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="border-b border-gray-100 p-4 dark:border-gray-800">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search preview data..."
              className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-3 p-5">
            <div className="h-5 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex gap-3">
                {Array.from({ length: 4 }).map((__, cellIndex) => (
                  <div
                    key={cellIndex}
                    className="h-10 flex-1 animate-pulse rounded bg-gray-100 dark:bg-gray-800"
                  />
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <AlertCircle className="mb-3 h-10 w-10 text-amber-500" />

            <h3 className="font-semibold text-gray-900 dark:text-white">
              Report unavailable
            </h3>

            <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
              {error}
            </p>

            <button
              type="button"
              onClick={loadReport}
              className="mt-4 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && reportRows.length === 0 && (
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <Clock className="mb-3 h-10 w-10 text-gray-400" />

            <h3 className="font-semibold text-gray-900 dark:text-white">
              No report data
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              There are no records available for the selected report.
            </p>
          </div>
        )}

        {/* Table */}
        {!loading && !error && reportRows.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-800/70">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column}
                        className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300"
                      >
                        {formatHeader(column)}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredRows
                    .slice(0, PREVIEW_LIMIT)
                    .map((row, index) => (
                      <tr
                        key={row.id || row.saleId || row.returnId || index}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                      >
                        {columns.map((column) => (
                          <td
                            key={column}
                            className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300"
                          >
                            {formatCellValue(column, row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-2 border-t border-gray-200 px-5 py-4 text-xs text-gray-500 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
              <p>
                Showing {Math.min(filteredRows.length, PREVIEW_LIMIT)} of{" "}
                {filteredRows.length} matching rows.
              </p>

              <p>
                Export includes all loaded report rows, not just the preview.
              </p>
            </div>
          </>
        )}
      </section>

      {/* Planned Report Information */}
      {isFutureReport && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600 dark:text-amber-400" />

            <div>
              <h3 className="font-semibold text-amber-900 dark:text-amber-300">
                Report not yet available
              </h3>

              <p className="mt-1 text-sm text-amber-800 dark:text-amber-400">
                This report category is planned for a future update.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

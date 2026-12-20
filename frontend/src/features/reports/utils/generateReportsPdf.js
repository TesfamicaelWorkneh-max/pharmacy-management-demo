
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";
const CURRENCY = "ETB";

const COLORS = {
  primary: [5, 150, 105],
  dark: [31, 41, 55],
  muted: [107, 114, 128],
  light: [243, 244, 246],
};

// --------------------------------------------------
// FORMATTERS
// --------------------------------------------------

const formatMoney = (value) => {
  const amount = Number(value ?? 0);

  if (!Number.isFinite(amount)) {
    return `${CURRENCY} 0.00`;
  }

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatNumber = (value) => {
  return new Intl.NumberFormat("en-ET").format(
    Number(value ?? 0)
  );
};

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
};

const formatDateTime = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatPercentage = (value) => {
  if (value === null || value === undefined) {
    return "N/A";
  }

  return `${Number(value).toFixed(2)}%`;
};

const safeText = (value) => {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return String(value);
};

// --------------------------------------------------
// PDF TABLE HELPER
// --------------------------------------------------

const addTable = (doc, {
  title,
  head,
  body,
  startY,
  columnStyles,
}) => {
  let currentY = startY;

  if (currentY > 250) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.dark);

  doc.text(title, 14, currentY);

  autoTable(doc, {
    startY: currentY + 5,
    head: [head],
    body: body.length ? body : [["No records found"]],
    theme: "grid",

    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: 2.5,
      overflow: "linebreak",
      textColor: COLORS.dark,
      lineColor: [229, 231, 235],
    },

    headStyles: {
      fillColor: COLORS.primary,
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },

    alternateRowStyles: {
      fillColor: [249, 250, 251],
    },

    columnStyles,

    margin: {
      left: 14,
      right: 14,
    },

    showHead: "everyPage",
  });

  return doc.lastAutoTable.finalY + 12;
};

// --------------------------------------------------
// SECTION HEADER
// --------------------------------------------------

const addSectionTitle = (doc, title, y) => {
  if (y > 260) {
    doc.addPage();
    y = 20;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.primary);
  doc.text(title, 14, y);

  return y + 9;
};

// --------------------------------------------------
// PAYMENT METHOD LABELS
// --------------------------------------------------

const PAYMENT_METHOD_LABELS = {
  CASH: "Cash",
  CBE: "CBE",
  TELEBIRR: "Telebirr",
  BANK_TRANSFER: "Bank Transfer",
};

// --------------------------------------------------
// PAYMENT TABLE DATA
// --------------------------------------------------

const getPaymentRows = (payments = {}) => {
  const entries = Array.isArray(payments)
    ? payments.map((item) => [
        item.method,
        item,
      ])
    : Object.entries(payments);

  return entries.map(([method, details]) => [
    PAYMENT_METHOD_LABELS[method] || method,
    formatNumber(details?.count),
    formatMoney(details?.amount),
  ]);
};

// --------------------------------------------------
// KPI TABLE DATA
// --------------------------------------------------

const getOverviewRows = (overview = {}) => {
  const sales = overview.sales || {};
  const returns = overview.returnActivity || {};

  return [
    ["Total sales", formatNumber(sales.saleCount)],
    ["Gross sales", formatMoney(sales.grossSales)],
    ["Net revenue", formatMoney(sales.netRevenue)],
    ["Original cost", formatMoney(sales.originalCost)],
    ["Adjusted cost", formatMoney(sales.adjustedCost)],
    [
      "Adjusted gross profit",
      formatMoney(sales.adjustedGrossProfit),
    ],
    ["Approved returns", formatMoney(sales.approvedReturns)],
    [
      "Restocked cost recovery",
      formatMoney(sales.restockedCostRecovery),
    ],
    ["Return count", formatNumber(returns.returnCount)],
    [
      "Approved refund amount",
      formatMoney(returns.approvedRefundAmount),
    ],
  ];
};

// --------------------------------------------------
// COMPARISON TABLE DATA
// --------------------------------------------------

const getComparisonRows = (comparison = {}) => {
  const current = comparison.current || {};
  const previous = comparison.previous || {};
  const changes = comparison.changes || {};

  return [
    [
      "Gross sales",
      formatMoney(current.grossSales),
      formatMoney(previous.grossSales),
      formatPercentage(changes.grossSalesPercentage),
    ],
    [
      "Net revenue",
      formatMoney(current.netRevenue),
      formatMoney(previous.netRevenue),
      formatPercentage(changes.netRevenuePercentage),
    ],
    [
      "Adjusted gross profit",
      formatMoney(current.adjustedGrossProfit),
      formatMoney(previous.adjustedGrossProfit),
      formatPercentage(
        changes.adjustedGrossProfitPercentage
      ),
    ],
    [
      "Sales count",
      formatNumber(current.saleCount),
      formatNumber(previous.saleCount),
      formatPercentage(changes.saleCountPercentage),
    ],
  ];
};

// --------------------------------------------------
// PROFIT TREND TABLE DATA
// --------------------------------------------------

const getTrendRows = (results = []) => {
  return results.map((item) => [
    safeText(item.label || item.date || item.period),
    formatNumber(item.saleCount),
    formatMoney(item.grossSales),
    formatMoney(item.netRevenue),
    formatMoney(item.adjustedGrossProfit),
  ]);
};

// --------------------------------------------------
// PRODUCT PROFITABILITY TABLE DATA
// --------------------------------------------------

const getProductRows = (results = []) => {
  return results.map((item) => [
    safeText(item.productName),
    safeText(item.sku),
    safeText(item.categoryName),
    formatNumber(item.saleItemCount),
    formatMoney(item.grossSales),
    formatMoney(item.netRevenue),
    formatMoney(item.adjustedGrossProfit),
  ]);
};

// --------------------------------------------------
// CATEGORY PROFITABILITY TABLE DATA
// --------------------------------------------------

const getCategoryRows = (results = []) => {
  return results.map((item) => [
    safeText(item.categoryName),
    formatNumber(item.productCount),
    formatNumber(item.saleItemCount),
    formatMoney(item.grossSales),
    formatMoney(item.netRevenue),
    formatMoney(item.adjustedGrossProfit),
  ]);
};

// --------------------------------------------------
// SALES TABLE DATA
// --------------------------------------------------

const getSalesRows = (results = []) => {
  return results.map((sale) => [
    safeText(sale.saleNumber),
    formatDateTime(sale.soldAt),
    formatNumber(sale.itemCount),
    formatMoney(sale.totalAmount),
    formatMoney(sale.approvedReturns),
    formatMoney(sale.netRevenue),
    formatMoney(sale.adjustedGrossProfit),
  ]);
};

// --------------------------------------------------
// RETURNS TABLE DATA
// --------------------------------------------------

const getReturnsRows = (results = []) => {
  return results.map((item) => [
    safeText(item.returnNumber),
    safeText(item.sale?.saleNumber),
    formatDateTime(item.reviewedAt),
    safeText(item.refundStatus),
    formatMoney(item.refundAmount),
  ]);
};

// --------------------------------------------------
// REFUND PAYOUT TABLE DATA
// --------------------------------------------------

const getRefundPayoutRows = (payouts = {}) => {
  return getPaymentRows(payouts.byMethod || {});
};

// --------------------------------------------------
// FOOTER
// --------------------------------------------------

const addPageFooters = (doc) => {
  const pageCount = doc.internal.getNumberOfPages();

  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setDrawColor(229, 231, 235);
    doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);

    doc.text(
      "Pharmacy Management System | Confidential Report",
      14,
      pageHeight - 9
    );

    doc.text(
      `Page ${page} of ${pageCount}`,
      pageWidth - 14,
      pageHeight - 9,
      { align: "right" }
    );
  }
};

// ==================================================
// MAIN PDF GENERATOR
// ==================================================

export const generateReportsPdf = (reportData) => {
  if (!reportData || !reportData.period) {
    throw new Error("Invalid report data.");
  }

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const {
    period,
    overview,
    profitTrend,
    comparison,
    productProfitability,
    categoryProfitability,
    salesReport,
    returnsReport,
  } = reportData;

  // ----------------------------------------------
  // REPORT HEADER
  // ----------------------------------------------

  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, 297, 42, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(21);
  doc.setTextColor(255, 255, 255);

  doc.text("PHARMACY MANAGEMENT SYSTEM", 14, 17);

  doc.setFontSize(14);
  doc.text("Business Performance Report", 14, 27);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);

  doc.text(
    `Reporting period: ${formatDate(period.startDate)} - ${formatDate(period.endDate)}`,
    14,
    35
  );

  doc.setTextColor(...COLORS.muted);
  doc.text(
    `Generated: ${formatDateTime(new Date())}`,
    283,
    49,
    { align: "right" }
  );

  let y = 59;

  // ----------------------------------------------
  // BUSINESS OVERVIEW
  // ----------------------------------------------

  y = addSectionTitle(doc, "1. Business Overview", y);

  y = addTable(doc, {
    title: "Financial and operational summary",
    head: ["Metric", "Value"],
    body: getOverviewRows(overview),
    startY: y,
    columnStyles: {
      0: { cellWidth: 100 },
    },
  });

  // ----------------------------------------------
  // PAYMENT METHODS
  // ----------------------------------------------

  y = addSectionTitle(doc, "2. Payment Method Breakdown", y);

  y = addTable(doc, {
    title: "Confirmed sales payments",
    head: ["Payment Method", "Transaction Count", "Amount"],
    body: getPaymentRows(overview?.payments?.byMethod),
    startY: y,
  });

  // ----------------------------------------------
  // PROFIT TREND
  // ----------------------------------------------

  y = addSectionTitle(doc, "3. Profit Trend", y);

  y = addTable(doc, {
    title: `Sales and profit trend (${safeText(profitTrend?.period)})`,
    head: [
      "Period",
      "Sales Count",
      "Gross Sales",
      "Net Revenue",
      "Adjusted Gross Profit",
    ],
    body: getTrendRows(profitTrend?.results),
    startY: y,
  });

  // ----------------------------------------------
  // PERIOD COMPARISON
  // ----------------------------------------------

  y = addSectionTitle(doc, "4. Period Comparison", y);

  y = addTable(doc, {
    title: "Current period vs previous period",
    head: [
      "Metric",
      "Current Period",
      "Previous Period",
      "Change",
    ],
    body: getComparisonRows(comparison),
    startY: y,
  });

  // ----------------------------------------------
  // PRODUCT PROFITABILITY
  // ----------------------------------------------

  y = addSectionTitle(doc, "5. Product Profitability", y);

  y = addTable(doc, {
    title: `All products (${formatNumber(productProfitability?.total)})`,
    head: [
      "Product",
      "SKU",
      "Category",
      "Items Sold",
      "Gross Sales",
      "Net Revenue",
      "Adjusted Profit",
    ],
    body: getProductRows(productProfitability?.results),
    startY: y,
    columnStyles: {
      0: { cellWidth: 38 },
      1: { cellWidth: 25 },
      2: { cellWidth: 30 },
    },
  });

  // ----------------------------------------------
  // CATEGORY PROFITABILITY
  // ----------------------------------------------

  y = addSectionTitle(doc, "6. Category Profitability", y);

  y = addTable(doc, {
    title: `All categories (${formatNumber(categoryProfitability?.total)})`,
    head: [
      "Category",
      "Products",
      "Items Sold",
      "Gross Sales",
      "Net Revenue",
      "Adjusted Profit",
    ],
    body: getCategoryRows(categoryProfitability?.results),
    startY: y,
  });

  // ----------------------------------------------
  // SALES REPORT
  // ----------------------------------------------

  y = addSectionTitle(doc, "7. Sales Report", y);

  y = addTable(doc, {
    title: `All sales (${formatNumber(salesReport?.total)})`,
    head: [
      "Sale Number",
      "Date",
      "Items",
      "Total Amount",
      "Returns",
      "Net Revenue",
      "Adjusted Profit",
    ],
    body: getSalesRows(salesReport?.results),
    startY: y,
  });

  // ----------------------------------------------
  // RETURNS REPORT
  // ----------------------------------------------

  y = addSectionTitle(doc, "8. Returns Report", y);

  y = addTable(doc, {
    title: "Approved returns",
    head: [
      "Return Number",
      "Sale Number",
      "Reviewed Date",
      "Refund Status",
      "Refund Amount",
    ],
    body: getReturnsRows(returnsReport?.results),
    startY: y,
  });

  // ----------------------------------------------
  // REFUND PAYOUTS
  // ----------------------------------------------

  y = addSectionTitle(doc, "9. Refund Payout Breakdown", y);

  addTable(doc, {
    title: "Actual refund payouts by method",
    head: ["Payment Method", "Payout Count", "Amount"],
    body: getRefundPayoutRows(
      returnsReport?.refundPayouts
    ),
    startY: y,
  });

  // ----------------------------------------------
  // PAGE FOOTERS
  // ----------------------------------------------

  addPageFooters(doc);

  // ----------------------------------------------
  // DOWNLOAD PDF
  // ----------------------------------------------

  const fileName = [
    "pharmacy-report",
    formatDate(period.startDate).replaceAll(" ", "-"),
    "to",
    formatDate(period.endDate).replaceAll(" ", "-"),
  ].join("-");

  doc.save(`${fileName}.pdf`);
};

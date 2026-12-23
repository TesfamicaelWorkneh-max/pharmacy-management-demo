"use client";

import { useMemo, useState } from "react";
import {
  Boxes,
  Package,
  Layers3,
  Wallet,
  RefreshCw,
  AlertCircle,
  Search,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Tag,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";

import {
  useInventoryValuation,
  useInventoryValuationByProduct,
  useInventoryValuationByCategory,
  useInventoryValuationByBatch,
} from "../../hooks/useInventory";

import {
  formatCurrency,
  formatQuantity,
  formatInventoryDate,
} from "../../utils/inventory.utils";

// ==================================================
// CONSTANTS
// ==================================================

const PAGE_SIZE = 10;

// ==================================================
// RESPONSE HELPERS
// ==================================================

const extractSummary = (response) =>
  response?.data?.summary ??
  response?.data?.valuation ??
  response?.summary ??
  response?.data ??
  null;

const extractProducts = (response) =>
  response?.data?.products ?? response?.products ?? [];

const extractCategories = (response) =>
  response?.data?.categories ?? response?.categories ?? [];

const extractBatches = (response) =>
  response?.data?.batches ?? response?.batches ?? [];

const extractPagination = (response, records = []) => {
  const pagination =
    response?.pagination ??
    response?.data?.pagination ??
    null;

  return (
    pagination ?? {
      page: 1,
      limit: PAGE_SIZE,
      total: records.length,
      totalPages: records.length > 0 ? 1 : 0,
    }
  );
};

const formatValue = (value, currency = "ETB") =>
  formatCurrency(value ?? 0, currency);

const formatNumber = (value) =>
  Number(value ?? 0).toLocaleString();

const getErrorMessage = (error) =>
  error?.message || "Unable to load valuation data.";

// ==================================================
// STAT CARD
// ==================================================

function ValuationStatCard({
  title,
  value,
  description,
  icon: Icon,
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="break-words text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            {value}
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

// ==================================================
// CHART TOOLTIP
// ==================================================

function ValuationChartTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0]?.payload;

  if (!item) return null;

  return (
    <div className="min-w-52 rounded-xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-3 flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: item.color }}
        />

        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {item.label}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Inventory value
          </span>

          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {formatValue(item.value, currency)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Batches
          </span>

          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {formatNumber(item.batchCount)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// STOCK VALUATION CHART
// ==================================================

function ValuationBreakdown({ breakdown, currency }) {
  const items = [
    {
      id: "sellable",
      label: "Sellable stock",
      color: "#10b981",
    },
    {
      id: "expired",
      label: "Expired stock",
      color: "#ef4444",
    },
    {
      id: "quarantined",
      label: "Quarantined stock",
      color: "#f59e0b",
    },
    {
      id: "recalled",
      label: "Recalled stock",
      color: "#a855f7",
    },
    {
      id: "otherUnavailable",
      label: "Other unavailable",
      color: "#6b7280",
    },
  ];

  const chartItems = items.map((item) => {
    const data = breakdown?.[item.id] ?? {};

    return {
      ...item,
      value: Number(data.inventoryValue ?? 0),
      batchCount: Number(data.batchCount ?? 0),
    };
  });

  const totalValue = chartItems.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  const totalBatches = chartItems.reduce(
    (sum, item) => sum + item.batchCount,
    0,
  );

  const axisFormatter = (value) =>
    new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(Number(value));

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Stock Valuation Breakdown
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Inventory value grouped by stock availability.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800">
          <Wallet
            size={17}
            className="text-gray-500 dark:text-gray-400"
          />

          <div>
            <p className="text-[10px] text-gray-500 dark:text-gray-400">
              Breakdown total
            </p>

            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {formatValue(totalValue, currency)}
            </p>
          </div>
        </div>
      </div>

      <div className="w-full">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Inventory value by category
          </p>

          <p className="text-xs text-gray-400 dark:text-gray-500">
            {currency}
          </p>
        </div>

        <div className="h-[300px] w-full sm:h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartItems}
              layout="vertical"
              margin={{
                top: 5,
                right: 20,
                left: 5,
                bottom: 5,
              }}
              barCategoryGap="25%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#9ca3af"
                opacity={0.2}
              />

              <XAxis
                type="number"
                tickFormatter={axisFormatter}
                tick={{
                  fontSize: 11,
                  fill: "#9ca3af",
                }}
                axisLine={false}
                tickLine={false}
                domain={[0, "auto"]}
              />

              <YAxis
                type="category"
                dataKey="label"
                width={125}
                tick={{
                  fontSize: 11,
                  fill: "#6b7280",
                }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                content={
                  <ValuationChartTooltip currency={currency} />
                }
                cursor={{
                  fill: "rgba(156, 163, 175, 0.08)",
                }}
              />

              <Bar
                dataKey="value"
                name="Inventory Value"
                radius={[0, 6, 6, 0]}
                maxBarSize={30}
                isAnimationActive={true}
                animationDuration={700}
              >
                {chartItems.map((item) => (
                  <Cell
                    key={item.id}
                    fill={item.color}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-gray-100 pt-5 dark:border-gray-800 sm:grid-cols-2 lg:grid-cols-3">
        {chartItems.map((item) => (
          <div
            key={item.id}
            className="flex min-w-0 items-start gap-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60"
          >
            <span
              className="mt-1 h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
            />

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {item.label}
              </p>

              <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
                {formatValue(item.value, currency)}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {formatNumber(item.batchCount)} batches
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-2 border-t border-gray-200 pt-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Total breakdown
          </p>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Combined value of the five availability categories.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {formatNumber(totalBatches)} batches
          </span>

          <span className="text-base font-bold text-gray-900 dark:text-gray-100">
            {formatValue(totalValue, currency)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// SEARCH
// ==================================================

function ValuationSearch({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-sm">
      <Search
        size={17}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
      />

      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      />
    </div>
  );
}

// ==================================================
// TABLE CONTAINER
// ==================================================

function ValuationTableContainer({
  title,
  description,
  search,
  onSearchChange,
  placeholder,
  count,
  children,
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-col gap-4 border-b border-gray-200 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </h3>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {description}
          </p>

          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            {formatNumber(count)} records
          </p>
        </div>

        <ValuationSearch
          value={search}
          onChange={onSearchChange}
          placeholder={placeholder}
        />
      </div>

      {children}
    </div>
  );
}

// ==================================================
// TABLE STATES
// ==================================================

function TableLoading({ columns = 5 }) {
  return (
    <div className="space-y-4 p-5">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="flex gap-4">
          {Array.from({ length: columns }).map((__, cellIndex) => (
            <div
              key={cellIndex}
              className="h-5 flex-1 animate-pulse rounded bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function TableError({ error }) {
  return (
    <div className="flex items-center gap-3 p-6 text-sm text-red-600 dark:text-red-400">
      <AlertCircle size={18} />
      {getErrorMessage(error)}
    </div>
  );
}

function TableEmpty({ message = "No valuation records found." }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
      <Package
        size={30}
        className="mb-3 text-gray-300 dark:text-gray-600"
      />

      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {message}
      </p>

      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        Try changing your search.
      </p>
    </div>
  );
}

// ==================================================
// PAGINATION
// ==================================================

function ValuationPagination({
  pagination,
  loading,
  onPageChange,
}) {
  const page = Number(pagination?.page ?? 1);
  const limit = Number(pagination?.limit ?? PAGE_SIZE);
  const total = Number(pagination?.total ?? 0);
  const totalPages = Number(pagination?.totalPages ?? 0);

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  if (totalPages <= 1 && total <= limit) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Showing{" "}
        <span className="font-medium text-gray-900 dark:text-gray-100">
          {formatNumber(start)}–{formatNumber(end)}
        </span>{" "}
        of{" "}
        <span className="font-medium text-gray-900 dark:text-gray-100">
          {formatNumber(total)}
        </span>
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <ChevronLeft size={16} />
          Previous
        </button>

        <span className="min-w-20 text-center text-sm text-gray-600 dark:text-gray-400">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ==================================================
// MOBILE CARD COMPONENT
// ==================================================

function ValuationCard({ children }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {children}
    </div>
  );
}

function ValuationCardField({ label, value, strong = false }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p
        className={`mt-1 break-words text-sm ${
          strong
            ? "font-semibold text-gray-900 dark:text-gray-100"
            : "font-medium text-gray-700 dark:text-gray-300"
        }`}
      >
        {value ?? "—"}
      </p>
    </div>
  );
}

// ==================================================
// PRODUCT TABLE + MOBILE CARDS
// ==================================================

function ProductValuationTable({ currency }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const params = {
    page,
    limit: PAGE_SIZE,
    search: search.trim(),
  };

  const {
    data: response,
    isPending,
    isError,
    error,
  } = useInventoryValuationByProduct(params);

  const products = useMemo(
    () => extractProducts(response),
    [response],
  );

  const pagination = useMemo(
    () => extractPagination(response, products),
    [response, products],
  );

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <ValuationTableContainer
      title="Product Valuation"
      description="Inventory value grouped by individual products."
      search={search}
      onSearchChange={handleSearchChange}
      placeholder="Search product or SKU..."
      count={pagination.total}
    >
      {isPending ? (
        <TableLoading columns={6} />
      ) : isError ? (
        <TableError error={error} />
      ) : products.length === 0 ? (
        <TableEmpty />
      ) : (
        <>
          {/* MOBILE CARDS */}
          <div className="space-y-3 p-3 md:hidden">
            {products.map((product) => (
              <ValuationCard key={product.productId}>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {product.productName}
                    </h4>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      SKU: {product.sku || "—"}
                    </p>
                  </div>

                  {!product.isActive && (
                    <span className="shrink-0 rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">
                      Inactive
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <ValuationCardField
                    label="Category"
                    value={product.category?.name || "—"}
                  />

                  <ValuationCardField
                    label="Batches"
                    value={formatNumber(product.batchCount)}
                  />

                  <ValuationCardField
                    label="Physical stock"
                    value={formatQuantity(product.physicalStock)}
                  />

                  <ValuationCardField
                    label="Sellable stock"
                    value={formatQuantity(product.sellableStock)}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Physical value
                    </p>

                    <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {formatValue(product.physicalInventoryValue, currency)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Sellable value
                    </p>

                    <p className="mt-1 break-words text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatValue(product.sellableInventoryValue, currency)}
                    </p>
                  </div>
                </div>
              </ValuationCard>
            ))}
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 text-right font-medium">Batches</th>
                  <th className="px-5 py-3 text-right font-medium">Physical Stock</th>
                  <th className="px-5 py-3 text-right font-medium">Sellable Stock</th>
                  <th className="px-5 py-3 text-right font-medium">Physical Value</th>
                  <th className="px-5 py-3 text-right font-medium">Sellable Value</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {products.map((product) => (
                  <tr
                    key={product.productId}
                    className="transition hover:bg-gray-50 dark:hover:bg-gray-800/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900 dark:text-gray-100">
                        {product.productName}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {product.sku}
                      </p>

                      {!product.isActive && (
                        <span className="mt-1 inline-block text-xs text-red-600">
                          Inactive
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                      {product.category?.name || "—"}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatNumber(product.batchCount)}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatQuantity(product.physicalStock)}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatQuantity(product.sellableStock)}
                    </td>

                    <td className="px-5 py-4 text-right font-medium tabular-nums text-gray-900 dark:text-gray-100">
                      {formatValue(product.physicalInventoryValue, currency)}
                    </td>

                    <td className="px-5 py-4 text-right font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                      {formatValue(product.sellableInventoryValue, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ValuationPagination
            pagination={pagination}
            loading={isPending}
            onPageChange={setPage}
          />
        </>
      )}
    </ValuationTableContainer>
  );
}

// ==================================================
// CATEGORY TABLE + MOBILE CARDS
// ==================================================

function CategoryValuationTable({ currency }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const params = {
    page,
    limit: PAGE_SIZE,
    search: search.trim(),
  };

  const {
    data: response,
    isPending,
    isError,
    error,
  } = useInventoryValuationByCategory(params);

  const categories = useMemo(
    () => extractCategories(response),
    [response],
  );

  const pagination = useMemo(
    () => extractPagination(response, categories),
    [response, categories],
  );

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <ValuationTableContainer
      title="Category Valuation"
      description="Inventory value grouped by product category."
      search={search}
      onSearchChange={handleSearchChange}
      placeholder="Search category..."
      count={pagination.total}
    >
      {isPending ? (
        <TableLoading columns={4} />
      ) : isError ? (
        <TableError error={error} />
      ) : categories.length === 0 ? (
        <TableEmpty />
      ) : (
        <>
          {/* MOBILE CARDS */}
          <div className="space-y-3 p-3 md:hidden">
            {categories.map((category) => (
              <ValuationCard key={category.categoryId}>
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                    <Tag size={19} />
                  </div>

                  <div className="min-w-0">
                    <h4 className="break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {category.categoryName}
                    </h4>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Product category
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <ValuationCardField
                    label="Products"
                    value={formatNumber(category.productCount)}
                  />

                  <ValuationCardField
                    label="Batches"
                    value={formatNumber(category.batchCount)}
                  />
                </div>

                <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Inventory value
                  </p>

                  <p className="mt-1 break-words text-lg font-bold text-gray-900 dark:text-gray-100">
                    {formatValue(category.inventoryValue, currency)}
                  </p>
                </div>
              </ValuationCard>
            ))}
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 text-right font-medium">Products</th>
                  <th className="px-5 py-3 text-right font-medium">Batches</th>
                  <th className="px-5 py-3 text-right font-medium">Inventory Value</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {categories.map((category) => (
                  <tr
                    key={category.categoryId}
                    className="transition hover:bg-gray-50 dark:hover:bg-gray-800/40"
                  >
                    <td className="px-5 py-4 font-medium text-gray-900 dark:text-gray-100">
                      {category.categoryName}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatNumber(category.productCount)}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatNumber(category.batchCount)}
                    </td>

                    <td className="px-5 py-4 text-right font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                      {formatValue(category.inventoryValue, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ValuationPagination
            pagination={pagination}
            loading={isPending}
            onPageChange={setPage}
          />
        </>
      )}
    </ValuationTableContainer>
  );
}

// ==================================================
// BATCH TABLE + MOBILE CARDS
// ==================================================

function BatchValuationTable({ currency }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const params = {
    page,
    limit: PAGE_SIZE,
    search: search.trim(),
  };

  const {
    data: response,
    isPending,
    isError,
    error,
  } = useInventoryValuationByBatch(params);

  const batches = useMemo(
    () => extractBatches(response),
    [response],
  );

  const pagination = useMemo(
    () => extractPagination(response, batches),
    [response, batches],
  );

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <ValuationTableContainer
      title="Batch Valuation"
      description="Inventory value calculated and grouped by product batch."
      search={search}
      onSearchChange={handleSearchChange}
      placeholder="Search product or batch..."
      count={pagination.total}
    >
      {isPending ? (
        <TableLoading columns={7} />
      ) : isError ? (
        <TableError error={error} />
      ) : batches.length === 0 ? (
        <TableEmpty />
      ) : (
        <>
          {/* MOBILE CARDS */}
          <div className="space-y-3 p-3 md:hidden">
            {batches.map((batch) => (
              <ValuationCard key={batch.batchId}>
                <div className="mb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {batch.productName}
                      </h4>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        SKU: {batch.sku || "—"}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${
                        batch.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                      }`}
                    >
                      {batch.status || "Unknown"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <ValuationCardField
                    label="Batch number"
                    value={batch.batchNumber || "—"}
                  />

                  <ValuationCardField
                    label="Expiry date"
                    value={
                      batch.expiryDate
                        ? formatInventoryDate(batch.expiryDate)
                        : "—"
                    }
                  />

                  <ValuationCardField
                    label="Quantity"
                    value={formatQuantity(batch.remainingQuantity)}
                  />

                  <ValuationCardField
                    label="Purchase price"
                    value={formatValue(batch.purchasePrice, currency)}
                  />

                  <ValuationCardField
                    label="Inventory category"
                    value={batch.inventoryCategory || "—"}
                  />
                </div>

                <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Inventory value
                  </p>

                  <p className="mt-1 break-words text-lg font-bold text-gray-900 dark:text-gray-100">
                    {formatValue(batch.inventoryValue, currency)}
                  </p>
                </div>
              </ValuationCard>
            ))}
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Product / SKU</th>
                  <th className="px-5 py-3 font-medium">Batch Number</th>
                  <th className="px-5 py-3 font-medium">Expiry Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Quantity</th>
                  <th className="px-5 py-3 text-right font-medium">Purchase Price</th>
                  <th className="px-5 py-3 text-right font-medium">Inventory Value</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {batches.map((batch) => (
                  <tr
                    key={batch.batchId}
                    className="transition hover:bg-gray-50 dark:hover:bg-gray-800/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900 dark:text-gray-100">
                        {batch.productName}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {batch.sku}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-700 dark:text-gray-300">
                      {batch.batchNumber || "—"}
                    </td>

                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                      {batch.expiryDate
                        ? formatInventoryDate(batch.expiryDate)
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                          {batch.status === "ACTIVE" ? (
                            <CheckCircle2
                              size={14}
                              className="text-emerald-500"
                            />
                          ) : (
                            <Clock
                              size={14}
                              className="text-amber-500"
                            />
                          )}

                          {batch.status || "Unknown"}
                        </span>

                        <p className="text-xs capitalize text-gray-500 dark:text-gray-400">
                          {batch.inventoryCategory || "—"}
                        </p>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatQuantity(batch.remainingQuantity)}
                    </td>

                    <td className="px-5 py-4 text-right tabular-nums text-gray-700 dark:text-gray-300">
                      {formatValue(batch.purchasePrice, currency)}
                    </td>

                    <td className="px-5 py-4 text-right font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                      {formatValue(batch.inventoryValue, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ValuationPagination
            pagination={pagination}
            loading={isPending}
            onPageChange={setPage}
          />
        </>
      )}
    </ValuationTableContainer>
  );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function InventoryValuation() {
  const [activeView, setActiveView] = useState("SUMMARY");

  const {
    data: summaryResponse,
    isPending: summaryPending,
    isError: summaryError,
    error: summaryErrorDetails,
  } = useInventoryValuation();

  const summary = useMemo(
    () => extractSummary(summaryResponse),
    [summaryResponse],
  );

  const currency = summary?.currency ?? "ETB";

  const views = [
    { id: "SUMMARY", label: "Summary" },
    { id: "PRODUCTS", label: "By Product" },
    { id: "CATEGORIES", label: "By Category" },
    { id: "BATCHES", label: "By Batch" },
  ];

  // SUMMARY LOADING SKELETON
  if (summaryPending && !summary) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* HEADER SKELETON */}
        <div className="space-y-2">
          <div className="h-6 w-48 rounded-lg bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-72 max-w-full rounded bg-gray-100 dark:bg-gray-800/70" />
          <div className="h-3 w-40 rounded bg-gray-100 dark:bg-gray-800/70" />
        </div>

        {/* NAVIGATION SKELETON */}
        <div className="flex gap-5 border-b border-gray-200 pb-3 dark:border-gray-800">
          {[20, 24, 24, 20].map((width, index) => (
            <div
              key={index}
              className="h-4 rounded bg-gray-200 dark:bg-gray-800"
              style={{ width: `${width * 4}px` }}
            />
          ))}
        </div>

        {/* STAT CARDS SKELETON */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-7 w-36 max-w-full rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-3 w-40 max-w-full rounded bg-gray-100 dark:bg-gray-800/70" />
                </div>

                <div className="h-10 w-10 shrink-0 rounded-xl bg-gray-200 dark:bg-gray-800" />
              </div>
            </div>
          ))}
        </div>

        {/* CHART SKELETON */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="h-5 w-48 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-4 w-64 max-w-full rounded bg-gray-100 dark:bg-gray-800/70" />
            </div>

            <div className="h-14 w-40 rounded-lg bg-gray-100 dark:bg-gray-800/70" />
          </div>

          <div className="h-[300px] rounded-lg bg-gray-100 dark:bg-gray-800/50 sm:h-[340px]" />

          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-gray-100 pt-5 dark:border-gray-800 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="flex gap-3 rounded-lg bg-gray-100 p-3 dark:bg-gray-800/60"
              >
                <div className="h-3 w-3 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700" />

                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-700" />
                  <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-700" />
                  <div className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-gray-200 pt-4 dark:border-gray-800">
            <div className="space-y-2">
              <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-48 rounded bg-gray-100 dark:bg-gray-800/70" />
            </div>

            <div className="h-6 w-32 rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        </div>
      </div>
    );
  }

  // SUMMARY ERROR
  if (summaryError && !summary) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 text-red-600 dark:text-red-400" />

          <div className="flex-1">
            <h3 className="font-semibold text-red-800 dark:text-red-300">
              Unable to load inventory valuation
            </h3>

            <p className="mt-1 text-sm text-red-700 dark:text-red-400">
              {getErrorMessage(summaryErrorDetails)}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Inventory Valuation
        </h2>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Financial overview of your current inventory.
        </p>

        {summary?.asOfDate && (
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            Valuation date: {summary.asOfDate}
          </p>
        )}
      </div>

      {/* INTERNAL NAVIGATION */}
      <div className="border-b border-gray-200 dark:border-gray-800">
        <nav
          aria-label="Valuation views"
          className="-mb-px flex gap-5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {views.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => setActiveView(view.id)}
              aria-current={activeView === view.id ? "page" : undefined}
              className={`shrink-0 border-b-2 px-1 py-3 text-sm font-medium transition ${
                activeView === view.id
                  ? "border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
            >
              {view.label}
            </button>
          ))}
        </nav>
      </div>

      {/* SUMMARY */}
      {activeView === "SUMMARY" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ValuationStatCard
              title="Physical Inventory Value"
              value={formatValue(
                summary?.physicalInventoryValue,
                currency,
              )}
              description="Value of all physical stock"
              icon={Wallet}
            />

            <ValuationStatCard
              title="Sellable Inventory Value"
              value={formatValue(
                summary?.sellableInventoryValue,
                currency,
              )}
              description="Value of stock available for sale"
              icon={Boxes}
            />

            <ValuationStatCard
              title="Total Products"
              value={formatNumber(summary?.totalProducts)}
              description="Products included in inventory"
              icon={Package}
            />

            <ValuationStatCard
              title="Total Batches"
              value={formatNumber(summary?.totalBatchCount)}
              description={`${formatNumber(summary?.stockedBatchCount)} stocked batches`}
              icon={Layers3}
            />
          </div>

          <ValuationBreakdown
            breakdown={summary?.breakdown}
            currency={currency}
          />
        </div>
      )}

      {/* PRODUCT VALUATION */}
      {activeView === "PRODUCTS" && (
        <ProductValuationTable currency={currency} />
      )}

      {/* CATEGORY VALUATION */}
      {activeView === "CATEGORIES" && (
        <CategoryValuationTable currency={currency} />
      )}

      {/* BATCH VALUATION */}
      {activeView === "BATCHES" && (
        <BatchValuationTable currency={currency} />
      )}
    </div>
  );
}
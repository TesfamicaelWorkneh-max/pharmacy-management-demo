
"use client";

import {
  AlertCircle,
  Loader2,
  Package,
  TrendingUp,
} from "lucide-react";

const formatMoney = (value) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));

const formatDate = (date) => {
  if (!date) return "No expiry";

  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeZone: "Africa/Addis_Ababa",
  }).format(new Date(date));
};

export default function CheckoutQuote({
  quote,
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 p-8 text-sm text-gray-500 dark:border-gray-800">
        <Loader2 className="h-5 w-5 animate-spin" />
        Calculating checkout quote...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30">
        <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4" />
          Could not generate checkout quote.
        </div>

        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
          {error.message}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700 dark:text-red-300"
        >
          Retry quote
        </button>
      </div>
    );
  }

  if (!quote) return null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Total due"
          value={formatMoney(quote.totalAmount)}
        />

        <SummaryCard
          label="Cost of goods"
          value={formatMoney(quote.totalCost)}
        />

        <SummaryCard
          label="Gross profit"
          value={formatMoney(quote.grossProfit)}
          icon={<TrendingUp className="h-4 w-4 text-green-600" />}
        />
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <Package className="h-4 w-4 text-blue-600" />

          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
            Quoted items and stock allocation
          </h3>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {quote.items?.map((item) => (
            <div key={item.salesOrderItemId} className="p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {item.productName}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {item.sku}
                    {" · "}
                    {item.unitName} ({item.unitAbbreviation})
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Quantity: {item.quantity}
                  </p>
                </div>

                <div className="text-sm sm:text-right">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {formatMoney(item.lineTotal)}
                  </p>

                  <p className="text-xs text-gray-500">
                    Cost: {formatMoney(item.costOfGoodsSold)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Batch allocation
                </p>

                {item.allocations?.map((allocation) => (
                  <div
                    key={allocation.productBatchId}
                    className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                          Batch {allocation.batchNumber}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Expiry: {formatDate(allocation.expiryDate)}
                        </p>

                        <p className="text-xs text-gray-500">
                          Allocated base qty: {allocation.allocatedBaseQuantity}
                        </p>
                      </div>

                      <div className="text-sm sm:text-right">
                        <p>
                          Selling price:{" "}
                          {formatMoney(allocation.sellingPricePerSaleUnit)}
                        </p>

                        <p className="text-xs text-gray-500">
                          Unit cost: {formatMoney(allocation.unitCostSnapshot)}
                        </p>

                        <p className="mt-1 font-medium text-gray-800 dark:text-gray-200">
                          Line amount: {formatMoney(allocation.lineAmount)}
                        </p>

                        <p className="text-xs text-gray-500">
                          Cost: {formatMoney(allocation.costAmount)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t border-gray-200 p-4 dark:border-gray-800">
          <SummaryRow label="Total cost" value={formatMoney(quote.totalCost)} />
          <SummaryRow label="Gross profit" value={formatMoney(quote.grossProfit)} />

          <div className="flex items-center justify-between border-t border-gray-200 pt-3 dark:border-gray-800">
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              Total payable
            </span>

            <span className="text-lg font-bold text-blue-600">
              {formatMoney(quote.totalAmount)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, icon }) {
  return (
    <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center gap-2 text-xs text-gray-500">
        {icon}
        {label}
      </div>

      <p className="mt-2 text-xl font-bold text-gray-900 dark:text-gray-100">
        {value}
      </p>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 dark:text-gray-200">
        {value}
      </span>
    </div>
  );
}

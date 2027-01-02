
// "use client";

// import { useMemo } from "react";
// import { TrendingUp } from "lucide-react";

// import Select from "@/components/ui/Select";

// import {
//   formatCurrency,
//   formatReportDate,
//   formatNumber,
//   getPeriodLabel,
// } from "../utils/reports.utils";

// const PERIOD_OPTIONS = [
//   { value: "day", label: "Daily" },
//   { value: "week", label: "Weekly" },
//   { value: "month", label: "Monthly" },
//   { value: "year", label: "Yearly" },
// ];

// function getChartLabel(period, type) {
//   if (!period) return "—";

//   if (type === "day") {
//     return formatReportDate(period, {
//       day: "2-digit",
//       month: "short",
//     });
//   }

//   if (type === "year") {
//     return String(period).slice(0, 4);
//   }

//   return String(period);
// }

// export default function ProfitTrendChart({
//   data,
//   period,
//   onPeriodChange,
//   isLoading,
// }) {
//   const results = data?.results || [];

//   const chartData = useMemo(() => {
//     return results.map((item) => ({
//       ...item,
//       profit: Number(item.adjustedGrossProfit || 0),
//     }));
//   }, [results]);

//   const maxValue = Math.max(
//     ...chartData.map((item) => Math.abs(item.profit)),
//     1,
//   );

//   const totalProfit = chartData.reduce(
//     (total, item) => total + item.profit,
//     0,
//   );

//   const selectedPeriod =
//     PERIOD_OPTIONS.find((option) => option.value === period) ||
//     PERIOD_OPTIONS[0];

//   return (
//     <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
//       <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
//         <div>
//           <div className="flex items-center gap-2">
//             <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
//               <TrendingUp size={18} />
//             </div>
//             <h2 className="font-semibold text-gray-900 dark:text-white">
//               Profit trend
//             </h2>
//           </div>

//           <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
//             Adjusted gross profit over time
//           </p>
//         </div>

//         <div className="w-full sm:w-40">
//           <Select
//             options={PERIOD_OPTIONS}
//             value={selectedPeriod}
//             onChange={(option) => option && onPeriodChange(option.value)}
//             isSearchable={false}
//           />
//         </div>
//       </div>

//       <div className="mt-5 rounded-xl bg-gray-50 p-4 dark:bg-gray-950">
//         <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
//           Total profit in displayed periods
//         </p>
//         <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
//           {isLoading ? "Loading..." : formatCurrency(totalProfit)}
//         </p>
//       </div>

//       {isLoading ? (
//         <div className="mt-6 flex h-52 items-end gap-3">
//           {Array.from({ length: 8 }).map((_, index) => (
//             <div
//               key={index}
//               className="flex-1 animate-pulse rounded-t-lg bg-gray-100 dark:bg-gray-800"
//               style={{ height: `${35 + ((index * 17) % 55)}%` }}
//             />
//           ))}
//         </div>
//       ) : chartData.length === 0 ? (
//         <div className="flex h-52 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
//           No profit data for this period.
//         </div>
//       ) : (
//         <div className="mt-6">
//           <div className="flex h-56 items-end gap-2 overflow-x-auto pb-2 sm:gap-3">
//             {chartData.map((item, index) => {
//               const height = Math.max(
//                 (Math.abs(item.profit) / maxValue) * 100,
//                 3,
//               );

//               const isNegative = item.profit < 0;

//               return (
//                 <div
//                   key={`${item.period}-${index}`}
//                   className="group flex h-full min-w-10 flex-1 flex-col justify-end"
//                   title={`${getChartLabel(item.period, period)}: ${formatCurrency(item.profit)}`}
//                 >
//                   <div className="mb-2 text-center text-[10px] font-medium text-gray-500 opacity-0 transition group-hover:opacity-100">
//                     {formatCurrency(item.profit)}
//                   </div>

//                   <div className="flex h-full items-end">
//                     <div
//                       className={`w-full rounded-t-md transition-all duration-300 group-hover:opacity-80 ${
//                         isNegative
//                           ? "bg-red-400 dark:bg-red-500"
//                           : "bg-emerald-500 dark:bg-emerald-400"
//                       }`}
//                       style={{ height: `${height}%` }}
//                     />
//                   </div>

//                   <p className="mt-2 truncate text-center text-[10px] text-gray-500 dark:text-gray-400">
//                     {getChartLabel(item.period, period)}
//                   </p>
//                 </div>
//               );
//             })}
//           </div>

//           <div className="mt-3 flex items-center gap-4 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
//             <span className="flex items-center gap-1.5">
//               <span className="h-2 w-2 rounded-full bg-emerald-500" />
//               Positive profit
//             </span>
//             <span className="flex items-center gap-1.5">
//               <span className="h-2 w-2 rounded-full bg-red-400" />
//               Negative profit
//             </span>
//           </div>
//         </div>
//       )}
//     </section>
//   );
// }

"use client";

import { useMemo } from "react";
import { TrendingUp } from "lucide-react";

import Select from "@/components/ui/Select";

import {
  formatCurrency,
  formatReportDate,
} from "../utils/reports.utils";

const PERIOD_OPTIONS = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

const SERIES = [
  {
    key: "adjustedGrossProfit",
    label: "Adjusted gross profit",
    color: "bg-violet-500 dark:bg-violet-400",
  },
  {
    key: "operatingExpenses",
    label: "Operating expenses",
    color: "bg-amber-500 dark:bg-amber-400",
  },
  {
    key: "netProfit",
    label: "Net profit",
    color: "bg-emerald-500 dark:bg-emerald-400",
  },
];

function getChartLabel(period, type) {
  if (!period) return "—";

  if (type === "day") {
    return formatReportDate(period, {
      day: "2-digit",
      month: "short",
    });
  }

  if (type === "year") {
    return String(period).slice(0, 4);
  }

  return String(period);
}

export default function ProfitTrendChart({
  data,
  period,
  onPeriodChange,
  isLoading,
}) {
  const results = data?.results || [];

  const chartData = useMemo(() => {
    return results.map((item) => ({
      ...item,

      adjustedGrossProfit: Number(
        item.adjustedGrossProfit ?? item.grossProfit ?? 0
      ),

      operatingExpenses: Number(item.operatingExpenses ?? 0),

      netProfit: Number(
        item.netProfit ??
          Number(item.adjustedGrossProfit ?? item.grossProfit ?? 0) -
            Number(item.operatingExpenses ?? 0)
      ),
    }));
  }, [results]);

  const maxValue = Math.max(
    ...chartData.flatMap((item) =>
      SERIES.map((series) => Math.abs(item[series.key]))
    ),
    1
  );

  const totals = useMemo(() => {
    return chartData.reduce(
      (acc, item) => ({
        adjustedGrossProfit:
          acc.adjustedGrossProfit + item.adjustedGrossProfit,

        operatingExpenses:
          acc.operatingExpenses + item.operatingExpenses,

        netProfit: acc.netProfit + item.netProfit,
      }),
      {
        adjustedGrossProfit: 0,
        operatingExpenses: 0,
        netProfit: 0,
      }
    );
  }, [chartData]);

  const selectedPeriod =
    PERIOD_OPTIONS.find((option) => option.value === period) ||
    PERIOD_OPTIONS[0];

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <TrendingUp size={18} />
            </div>

            <h2 className="font-semibold text-gray-900 dark:text-white">
              Profit & expense trend
            </h2>
          </div>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Adjusted gross profit, operating expenses, and net profit over time
          </p>
        </div>

        <div className="w-full sm:w-40">
          <Select
            options={PERIOD_OPTIONS}
            value={selectedPeriod}
            onChange={(option) => option && onPeriodChange(option.value)}
            isSearchable={false}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {SERIES.map((series) => (
          <div
            key={series.key}
            className="rounded-xl bg-gray-50 p-3 dark:bg-gray-950"
          >
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {series.label}
            </p>

            <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
              {isLoading
                ? "Loading..."
                : formatCurrency(totals[series.key])}
            </p>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="mt-6 flex h-52 items-end gap-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="flex-1 animate-pulse rounded-t-lg bg-gray-100 dark:bg-gray-800"
              style={{ height: `${35 + ((index * 17) % 55)}%` }}
            />
          ))}
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
          No profit or expense data for this period.
        </div>
      ) : (
        <div className="mt-6">
          <div className="flex h-56 items-end gap-3 overflow-x-auto pb-2 sm:gap-4">
            {chartData.map((item, index) => (
              <div
                key={`${item.period}-${index}`}
                className="group flex h-full min-w-16 flex-1 flex-col justify-end"
                title={getChartLabel(item.period, period)}
              >
                <div className="flex h-full items-end justify-center gap-1">
                  {SERIES.map((series) => {
                    const value = item[series.key];

                    const height = Math.max(
                      (Math.abs(value) / maxValue) * 100,
                      value === 0 ? 0 : 3
                    );

                    return (
                      <div
                        key={series.key}
                        className="flex h-full w-1/3 items-end"
                        title={`${series.label}: ${formatCurrency(value)}`}
                      >
                        <div
                          className={`w-full rounded-t-sm transition-all duration-300 group-hover:opacity-80 ${
                            value < 0
                              ? "bg-red-400 dark:bg-red-500"
                              : series.color
                          }`}
                          style={{ height: `${height}%` }}
                        />
                      </div>
                    );
                  })}
                </div>

                <p className="mt-2 truncate text-center text-[10px] text-gray-500 dark:text-gray-400">
                  {getChartLabel(item.period, period)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
            {SERIES.map((series) => (
              <span key={series.key} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${series.color}`} />
                {series.label}
              </span>
            ))}

            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-400" />
              Negative value
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
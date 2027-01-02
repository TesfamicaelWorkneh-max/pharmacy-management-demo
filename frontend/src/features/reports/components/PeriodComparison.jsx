
// "use client";

// import {
//   ArrowDownRight,
//   ArrowUpRight,
//   Minus,
//   GitCompareArrows,
// } from "lucide-react";

// import {
//   formatCurrency,
//   formatNumber,
//   formatPercentage,
// } from "../utils/reports.utils";

// const METRICS = [
//   {
//     key: "grossSales",
//     label: "Gross sales",
//     format: formatCurrency,
//   },
//   {
//     key: "netRevenue",
//     label: "Net revenue",
//     format: formatCurrency,
//   },
//   {
//     key: "adjustedGrossProfit",
//     label: "Adjusted gross profit",
//     format: formatCurrency,
//   },
//   {
//     key: "saleCount",
//     label: "Number of sales",
//     format: formatNumber,
//   },
// ];

// const CHANGE_KEYS = {
//   grossSales: "grossSalesPercentage",
//   netRevenue: "netRevenuePercentage",
//   adjustedGrossProfit: "adjustedGrossProfitPercentage",
//   saleCount: "saleCountPercentage",
// };

// function ChangeIndicator({ value }) {
//   if (value === null || value === undefined) {
//     return (
//       <span className="inline-flex items-center gap-1 text-xs text-gray-500">
//         <Minus size={14} />
//         No previous data
//       </span>
//     );
//   }

//   const number = Number(value);

//   if (number > 0) {
//     return (
//       <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
//         <ArrowUpRight size={15} />
//         {formatPercentage(number)}
//       </span>
//     );
//   }

//   if (number < 0) {
//     return (
//       <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
//         <ArrowDownRight size={15} />
//         {formatPercentage(number)}
//       </span>
//     );
//   }

//   return (
//     <span className="inline-flex items-center gap-1 text-xs text-gray-500">
//       <Minus size={14} />
//       0.00%
//     </span>
//   );
// }

// export default function PeriodComparison({ data, isLoading }) {
//   const current = data?.current;
//   const previous = data?.previous;
//   const changes = data?.changes;

//   return (
//     <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
//       <div className="flex items-center gap-2">
//         <div className="rounded-lg bg-violet-50 p-2 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
//           <GitCompareArrows size={18} />
//         </div>
//         <div>
//           <h2 className="font-semibold text-gray-900 dark:text-white">
//             Period comparison
//           </h2>
//           <p className="text-xs text-gray-500 dark:text-gray-400">
//             Current period compared with the previous equivalent period
//           </p>
//         </div>
//       </div>

//       {isLoading ? (
//         <div className="mt-5 space-y-4">
//           {[1, 2, 3, 4].map((item) => (
//             <div
//               key={item}
//               className="h-14 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"
//             />
//           ))}
//         </div>
//       ) : !current || !previous ? (
//         <div className="flex h-36 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
//           No comparison data available.
//         </div>
//       ) : (
//         <>
//           <div className="mt-5 grid grid-cols-2 gap-3">
//             <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-950">
//               <p className="text-xs text-gray-500 dark:text-gray-400">
//                 Current period
//               </p>
//               <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
//                 {current.startDate
//                   ? new Date(current.startDate).toLocaleDateString("en-ET", {
//                       timeZone: "Africa/Addis_Ababa",
//                       day: "2-digit",
//                       month: "short",
//                       year: "numeric",
//                     })
//                   : "Selected range"}
//               </p>
//             </div>

//             <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-950">
//               <p className="text-xs text-gray-500 dark:text-gray-400">
//                 Previous period
//               </p>
//               <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
//                 {previous.startDate
//                   ? new Date(previous.startDate).toLocaleDateString("en-ET", {
//                       timeZone: "Africa/Addis_Ababa",
//                       day: "2-digit",
//                       month: "short",
//                       year: "numeric",
//                     })
//                   : "Previous range"}
//               </p>
//             </div>
//           </div>

//           <div className="mt-5 divide-y divide-gray-100 dark:divide-gray-800">
//             {METRICS.map((metric) => {
//               const changeKey = CHANGE_KEYS[metric.key];

//               return (
//                 <div
//                   key={metric.key}
//                   className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-[1.2fr_1fr_1fr_0.8fr]"
//                 >
//                   <p className="col-span-2 text-sm font-medium text-gray-700 dark:text-gray-300 sm:col-span-1">
//                     {metric.label}
//                   </p>

//                   <div>
//                     <p className="text-[11px] text-gray-500 sm:hidden">
//                       Current
//                     </p>
//                     <p className="text-sm font-semibold text-gray-900 dark:text-white">
//                       {metric.format(current[metric.key])}
//                     </p>
//                   </div>

//                   <div>
//                     <p className="text-[11px] text-gray-500 sm:hidden">
//                       Previous
//                     </p>
//                     <p className="text-sm text-gray-600 dark:text-gray-400">
//                       {metric.format(previous[metric.key])}
//                     </p>
//                   </div>

//                   <div className="col-span-2 sm:col-span-1 sm:text-right">
//                     <ChangeIndicator value={changes?.[changeKey]} />
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         </>
//       )}
//     </section>
//   );
// }

"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  GitCompareArrows,
} from "lucide-react";

import {
  formatCurrency,
  formatNumber,
  formatPercentage,
} from "../utils/reports.utils";

const METRICS = [
  {
    key: "grossSales",
    label: "Gross sales",
    format: formatCurrency,
  },
  {
    key: "netRevenue",
    label: "Net revenue",
    format: formatCurrency,
  },
  {
    key: "adjustedGrossProfit",
    label: "Adjusted gross profit",
    format: formatCurrency,
  },
  {
    key: "operatingExpenses",
    label: "Operating expenses",
    format: formatCurrency,
    inverse: true,
  },
  {
    key: "netProfit",
    label: "Net profit",
    format: formatCurrency,
  },
  {
    key: "saleCount",
    label: "Number of sales",
    format: formatNumber,
  },
];

const CHANGE_KEYS = {
  grossSales: "grossSalesPercentage",
  netRevenue: "netRevenuePercentage",
  adjustedGrossProfit: "adjustedGrossProfitPercentage",
  operatingExpenses: "operatingExpensesPercentage",
  netProfit: "netProfitPercentage",
  saleCount: "saleCountPercentage",
};

function ChangeIndicator({ value, inverse = false }) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-gray-500">
        <Minus size={14} />
        No previous data
      </span>
    );
  }

  const number = Number(value);

  const isPositive = inverse ? number < 0 : number > 0;
  const isNegative = inverse ? number > 0 : number < 0;

  if (isPositive) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        <ArrowUpRight size={15} />
        {formatPercentage(number)}
      </span>
    );
  }

  if (isNegative) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
        <ArrowDownRight size={15} />
        {formatPercentage(number)}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-gray-500">
      <Minus size={14} />
      0.00%
    </span>
  );
}

function formatPeriodDate(value, fallback) {
  if (!value) return fallback;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return fallback;
  }

  return date.toLocaleDateString("en-ET", {
    timeZone: "Africa/Addis_Ababa",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PeriodComparison({ data, isLoading }) {
  const current = data?.current;
  const previous = data?.previous;
  const changes = data?.changes;

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-violet-50 p-2 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
          <GitCompareArrows size={18} />
        </div>

        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Period comparison
          </h2>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Current period compared with the previous equivalent period
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-5 space-y-4">
          {METRICS.map((metric) => (
            <div
              key={metric.key}
              className="h-14 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </div>
      ) : !current || !previous ? (
        <div className="flex h-36 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
          No comparison data available.
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-950">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Current period
              </p>

              <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                {formatPeriodDate(current.startDate, "Selected range")}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-950">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Previous period
              </p>

              <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                {formatPeriodDate(previous.startDate, "Previous range")}
              </p>
            </div>
          </div>

          <div className="mt-5 divide-y divide-gray-100 dark:divide-gray-800">
            {METRICS.map((metric) => {
              const changeKey = CHANGE_KEYS[metric.key];

              return (
                <div
                  key={metric.key}
                  className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-[1.2fr_1fr_1fr_0.8fr]"
                >
                  <p className="col-span-2 text-sm font-medium text-gray-700 dark:text-gray-300 sm:col-span-1">
                    {metric.label}
                  </p>

                  <div>
                    <p className="text-[11px] text-gray-500 sm:hidden">
                      Current
                    </p>

                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {metric.format(current[metric.key])}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-gray-500 sm:hidden">
                      Previous
                    </p>

                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {metric.format(previous[metric.key])}
                    </p>
                  </div>

                  <div className="col-span-2 sm:col-span-1 sm:text-right">
                    <ChangeIndicator
                      value={changes?.[changeKey]}
                      inverse={metric.inverse}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
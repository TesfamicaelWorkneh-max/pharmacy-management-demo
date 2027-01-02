
// "use client";

// import {
//   ShoppingCart,
//   Wallet,
//   TrendingUp,
//   RotateCcw,
// } from "lucide-react";

// import { formatCurrency, formatNumber } from "../utils/reports.utils";

// const cards = [
//   {
//     key: "sales",
//     label: "Total sales",
//     description: "Completed transactions",
//     icon: ShoppingCart,
//     color: "blue",
//     getValue: (data) => formatNumber(data?.sales?.saleCount),
//   },
//   {
//     key: "revenue",
//     label: "Net revenue",
//     description: "After approved returns",
//     icon: Wallet,
//     color: "emerald",
//     getValue: (data) => formatCurrency(data?.sales?.netRevenue),
//   },
//   {
//     key: "profit",
//     label: "Adjusted profit",
//     description: "After return cost adjustments",
//     icon: TrendingUp,
//     color: "violet",
//     getValue: (data) => formatCurrency(data?.sales?.adjustedGrossProfit),
//   },
//   {
//     key: "returns",
//     label: "Approved returns",
//     description: "Refund amount approved",
//     icon: RotateCcw,
//     color: "amber",
//     getValue: (data) => formatCurrency(data?.sales?.approvedReturns),
//   },
// ];

// const COLOR_STYLES = {
//   blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
//   emerald:
//     "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
//   violet:
//     "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400",
//   amber:
//     "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
// };

// function KpiCard({ card, data, isLoading }) {
//   const Icon = card.icon;

//   return (
//     <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
//       <div className="flex items-start justify-between gap-3">
//         <div>
//           <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
//             {card.label}
//           </p>

//           <div className="mt-3">
//             {isLoading ? (
//               <div className="h-8 w-32 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
//             ) : (
//               <p className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
//                 {card.getValue(data)}
//               </p>
//             )}
//           </div>

//           <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
//             {card.description}
//           </p>
//         </div>

//         <div className={`rounded-xl p-3 ${COLOR_STYLES[card.color]}`}>
//           <Icon size={20} />
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function ReportsKpiCards({ data, isLoading }) {
//   return (
//     <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
//       {cards.map((card) => (
//         <KpiCard
//           key={card.key}
//           card={card}
//           data={data}
//           isLoading={isLoading}
//         />
//       ))}
//     </div>
//   );
// }

"use client";

import {
  ShoppingCart,
  Wallet,
  TrendingUp,
  RotateCcw,
  Receipt,
  ChartNoAxesCombined,
} from "lucide-react";

import { formatCurrency, formatNumber } from "../utils/reports.utils";

const cards = [
  {
    key: "sales",
    label: "Total sales",
    description: "Completed transactions",
    icon: ShoppingCart,
    color: "blue",
    getValue: (data) => formatNumber(data?.sales?.saleCount),
  },
  {
    key: "revenue",
    label: "Net revenue",
    description: "After approved returns",
    icon: Wallet,
    color: "emerald",
    getValue: (data) => formatCurrency(data?.sales?.netRevenue),
  },
  {
    key: "grossProfit",
    label: "Adjusted gross profit",
    description: "After return cost adjustments",
    icon: TrendingUp,
    color: "violet",
    getValue: (data) =>
      formatCurrency(data?.sales?.adjustedGrossProfit),
  },
  {
    key: "expenses",
    label: "Operating expenses",
    description: "Posted expenses in this period",
    icon: Receipt,
    color: "amber",
    getValue: (data) =>
      formatCurrency(data?.profit?.operatingExpenses),
  },
  {
    key: "netProfit",
    label: "Net profit",
    description: "After operating expenses",
    icon: ChartNoAxesCombined,
    color: "indigo",
    getValue: (data) =>
      formatCurrency(data?.profit?.netProfit),
  },
  {
    key: "returns",
    label: "Approved returns",
    description: "Refund amount approved",
    icon: RotateCcw,
    color: "rose",
    getValue: (data) =>
      formatCurrency(data?.sales?.approvedReturns),
  },
];

const COLOR_STYLES = {
  blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  emerald:
    "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
  violet:
    "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400",
  amber:
    "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
  indigo:
    "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400",
  rose:
    "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
};

function KpiCard({ card, data, isLoading }) {
  const Icon = card.icon;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {card.label}
          </p>

          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-32 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
            ) : (
              <p className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                {card.getValue(data)}
              </p>
            )}
          </div>

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {card.description}
          </p>
        </div>

        <div className={`shrink-0 rounded-xl p-3 ${COLOR_STYLES[card.color]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

export default function ReportsKpiCards({ data, isLoading }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => (
        <KpiCard
          key={card.key}
          card={card}
          data={data}
          isLoading={isLoading}
        />
      ))}
    </div>
  );
}
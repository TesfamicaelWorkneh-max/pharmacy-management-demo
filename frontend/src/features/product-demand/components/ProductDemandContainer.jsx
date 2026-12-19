
// "use client";

// import { useMemo, useState } from "react";
// import {
//   CalendarDays,
//   ClipboardList,
//   MessageSquarePlus,
//   Plus,
//   RotateCcw,
// } from "lucide-react";

// import ProductDemandForm from "./ProductDemandForm";
// import ProductDemandSummary from "./ProductDemandSummary";
// import ProductDemandAnalytics from "./ProductDemandAnalytics";
// import ProductDemandHistory from "./ProductDemandHistory";

// import {
//   useProductRequests,
//   useProductDemandAnalytics,
// } from "../hooks/useProductDemand";

// const toAddisDateTime = (date, end = false) => {
//   if (!date) return undefined;

//   let targetDate = date;

//   if (end) {
//     const next = new Date(`${date}T00:00:00Z`);
//     next.setUTCDate(next.getUTCDate() + 1);
//     targetDate = next.toISOString().slice(0, 10);
//   }

//   return new Date(`${targetDate}T00:00:00+03:00`).toISOString();
// };

// export default function ProductDemandContainer({ user }) {
//   const isManager = user?.role === "MANAGER";

//   const [formOpen, setFormOpen] = useState(false);
//   const [startDate, setStartDate] = useState("");
//   const [endDate, setEndDate] = useState("");
//   const [historyPage, setHistoryPage] = useState(1);
//   const [analyticsPage, setAnalyticsPage] = useState(1);
//   const [historySearch, setHistorySearch] = useState("");

//   const dateParams = useMemo(() => {
//     if (!startDate || !endDate) return {};

//     return {
//       startDate: toAddisDateTime(startDate),
//       endDate: toAddisDateTime(endDate, true),
//     };
//   }, [startDate, endDate]);

//   const historyParams = useMemo(
//     () => ({
//       ...dateParams,
//       page: historyPage,
//       limit: 20,
//     }),
//     [dateParams, historyPage],
//   );

//   const analyticsParams = useMemo(
//     () => ({
//       ...dateParams,
//       page: analyticsPage,
//       limit: 10,
//     }),
//     [dateParams, analyticsPage],
//   );

//   const historyQuery = useProductRequests(historyParams);
//   const analyticsQuery = useProductDemandAnalytics(analyticsParams);

//   const handleDateChange = (setter, value) => {
//     setter(value);
//     setHistoryPage(1);
//     setAnalyticsPage(1);
//   };

//   const clearFilters = () => {
//     setStartDate("");
//     setEndDate("");
//     setHistoryPage(1);
//     setAnalyticsPage(1);
//   };

//   const invalidDateRange =
//     startDate && endDate && startDate > endDate;

//   const hasDateFilter = Boolean(startDate && endDate);

//   const analyticsResponse = analyticsQuery.data;
//   const historyResponse = historyQuery.data;

//   const analyticsData =
//     analyticsResponse?.data?.data ??
//     analyticsResponse?.data ??
//     analyticsResponse ??
//     {};

//   const historyData =
//     historyResponse?.data?.data ??
//     historyResponse?.data ??
//     historyResponse ??
//     {};

//   const summary =
//     analyticsResponse?.summary ??
//     analyticsResponse?.data?.summary ??
//     analyticsData?.summary ??
//     {};

//   const products = analyticsData?.products ?? [];
//   const requests = historyData?.requests ?? [];

//   const analyticsPagination =
//     analyticsResponse?.pagination ??
//     analyticsResponse?.data?.pagination ??
//     analyticsData?.pagination ??
//     {};

//   const historyPagination =
//     historyResponse?.pagination ??
//     historyResponse?.data?.pagination ??
//     historyData?.pagination ??
//     {};

//   const filteredRequests = useMemo(() => {
//     const term = historySearch.trim().toLowerCase();

//     if (!term) return requests;

//     return requests.filter((request) =>
//       [
//         request.productName,
//         request.strength,
//         request.dosageForm,
//         request.brandName,
//         request.quantityUnit,
//         request.requestedBy?.username,
//       ]
//         .filter(Boolean)
//         .some((value) => String(value).toLowerCase().includes(term)),
//     );
//   }, [requests, historySearch]);

//   if (!isManager) {
//     return (
//       <div className="space-y-6">
//         <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between">
//           <div className="flex items-start gap-4">
//             <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
//               <MessageSquarePlus size={23} />
//             </div>

//             <div>
//               <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
//                 Customer product demand
//               </h2>
//               <p className="mt-1 max-w-xl text-sm text-gray-500 dark:text-gray-400">
//                 Record products customers are looking for when they are
//                 currently unavailable at the pharmacy.
//               </p>
//             </div>
//           </div>

//           <button
//             type="button"
//             onClick={() => setFormOpen(true)}
//             className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
//           >
//             <Plus size={18} />
//             Register demand
//           </button>
//         </div>

//         <ProductDemandForm
//           open={formOpen}
//           onOpenChange={setFormOpen}
//         />
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6">
//       {/* PAGE HEADER */}

//       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
//         <div>
//           <div className="flex items-center gap-2">
//             <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
//               <ClipboardList size={21} />
//             </div>

//             <h2 className="text-xl font-bold text-gray-900 dark:text-white">
//               Product Demand
//             </h2>
//           </div>

//           <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
//             Monitor customer requests and identify products with recurring
//             demand.
//           </p>
//         </div>

//         <button
//           type="button"
//           onClick={() => setFormOpen(true)}
//           className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
//         >
//           <Plus size={18} />
//           Register demand
//         </button>
//       </div>

//       {/* DATE FILTER */}

//       <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
//         <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
//           <CalendarDays size={17} className="text-emerald-600" />
//           Filter demand period
//         </div>

//         <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
//           <div className="flex-1">
//             <label className="mb-1.5 block text-xs font-medium text-gray-500">
//               From
//             </label>
//             <input
//               type="date"
//               value={startDate}
//               max={endDate || undefined}
//               onChange={(event) =>
//                 handleDateChange(setStartDate, event.target.value)
//               }
//               className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
//             />
//           </div>

//           <div className="flex-1">
//             <label className="mb-1.5 block text-xs font-medium text-gray-500">
//               To
//             </label>
//             <input
//               type="date"
//               value={endDate}
//               min={startDate || undefined}
//               onChange={(event) =>
//                 handleDateChange(setEndDate, event.target.value)
//               }
//               className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
//             />
//           </div>

//           <button
//             type="button"
//             onClick={clearFilters}
//             disabled={!startDate && !endDate}
//             className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
//           >
//             <RotateCcw size={15} />
//             Clear
//           </button>
//         </div>

//         {invalidDateRange && (
//           <p className="mt-2 text-xs text-red-500">
//             The start date must be before or equal to the end date.
//           </p>
//         )}

//         {Boolean(startDate) !== Boolean(endDate) && (
//           <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
//             Select both dates to apply the period filter.
//           </p>
//         )}
//       </div>

//       {!invalidDateRange && (
//         <>
//           <ProductDemandSummary
//             summary={summary}
//             isLoading={analyticsQuery.isLoading}
//             error={analyticsQuery.isError}
//           />

//           <ProductDemandAnalytics
//             products={products}
//             pagination={analyticsPagination}
//             page={analyticsPage}
//             onPageChange={setAnalyticsPage}
//             isLoading={analyticsQuery.isLoading}
//             isFetching={analyticsQuery.isFetching}
//             error={analyticsQuery.isError}
//           />

//           <ProductDemandHistory
//             requests={filteredRequests}
//             pagination={historyPagination}
//             page={historyPage}
//             onPageChange={setHistoryPage}
//             search={historySearch}
//             onSearchChange={setHistorySearch}
//             isLoading={historyQuery.isLoading}
//             isFetching={historyQuery.isFetching}
//             error={historyQuery.isError}
//           />
//         </>
//       )}

//       <ProductDemandForm
//         open={formOpen}
//         onOpenChange={setFormOpen}
//       />
//     </div>
//   );
// }
"use client";

import { useMemo, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  CalendarDays,
  ClipboardList,
  MessageSquarePlus,
  Plus,
  RotateCcw,
} from "lucide-react";

import ProductDemandForm from "./ProductDemandForm";
import ProductDemandSummary from "./ProductDemandSummary";
import ProductDemandAnalytics from "./ProductDemandAnalytics";
import ProductDemandHistory from "./ProductDemandHistory";

import {
  useProductRequests,
  useProductDemandAnalytics,
} from "../hooks/useProductDemand";

const toAddisDateTime = (date, end = false) => {
  if (!date) return undefined;

  let targetDate = date;

  if (end) {
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    targetDate = next.toISOString().slice(0, 10);
  }

  return new Date(`${targetDate}T00:00:00+03:00`).toISOString();
};

// Convert a Date object to a local YYYY-MM-DD string.
const formatLocalDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Convert a YYYY-MM-DD string to a local Date object.
const parseLocalDate = (value) => {
  if (!value) return null;

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime()) ? null : date;
};

function DatePickerStyles() {
  return (
    <style jsx global>{`
      .demand-datepicker {
        font-family: inherit;
        border: 1px solid #e5e7eb;
        border-radius: 0.75rem;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1),
          0 8px 10px -6px rgba(0, 0, 0, 0.1);
        background: #ffffff;
      }

      .dark .demand-datepicker {
        background: #030712;
        border-color: #1f2937;
        color: #f3f4f6;
      }

      .demand-datepicker .react-datepicker__header {
        background: #f9fafb;
        border-bottom: 1px solid #e5e7eb;
        border-radius: 0.75rem 0.75rem 0 0;
        padding-top: 0.75rem;
      }

      .dark .demand-datepicker .react-datepicker__header {
        background: #111827;
        border-bottom-color: #1f2937;
      }

      .demand-datepicker .react-datepicker__current-month {
        font-size: 0.875rem;
        font-weight: 600;
        color: #111827;
      }

      .dark .demand-datepicker .react-datepicker__current-month {
        color: #f9fafb;
      }

      .demand-datepicker .react-datepicker__day-name {
        color: #6b7280;
        font-size: 0.75rem;
      }

      .dark .demand-datepicker .react-datepicker__day-name {
        color: #9ca3af;
      }

      .demand-datepicker .react-datepicker__day {
        border-radius: 0.5rem;
        color: #111827;
        font-size: 0.8125rem;
        line-height: 1.75rem;
      }

      .dark .demand-datepicker .react-datepicker__day {
        color: #e5e7eb;
      }

      .demand-datepicker .react-datepicker__day:hover {
        background: #d1fae5;
        color: #065f46;
      }

      .dark .demand-datepicker .react-datepicker__day:hover {
        background: rgba(16, 185, 129, 0.15);
        color: #6ee7b7;
      }

      .demand-datepicker .react-datepicker__day--selected,
      .demand-datepicker .react-datepicker__day--keyboard-selected {
        background: #059669;
        color: #ffffff;
      }

      .demand-datepicker .react-datepicker__day--selected:hover {
        background: #047857;
        color: #ffffff;
      }

      .demand-datepicker .react-datepicker__day--today {
        font-weight: 700;
      }

      .demand-datepicker .react-datepicker__navigation {
        top: 0.75rem;
      }

      .demand-datepicker .react-datepicker__navigation-icon::before {
        border-color: #6b7280;
      }

      .dark .demand-datepicker .react-datepicker__navigation-icon::before {
        border-color: #9ca3af;
      }

      .demand-datepicker .react-datepicker__close-icon::after {
        background: #059669;
        font-size: 0.875rem;
      }

      .demand-datepicker .react-datepicker__close-icon:hover::after {
        background: #047857;
      }

      /* Mobile responsiveness */
      @media (max-width: 640px) {
        .demand-datepicker {
          width: 100% !important;
          max-width: 320px;
          font-size: 0.8125rem;
        }

        .demand-datepicker .react-datepicker__day {
          font-size: 0.75rem;
          line-height: 1.5rem;
          margin: 0.125rem;
        }

        .demand-datepicker .react-datepicker__day-name {
          font-size: 0.6875rem;
        }

        .demand-datepicker .react-datepicker__current-month {
          font-size: 0.8125rem;
        }
      }

      .react-datepicker-popper {
        z-index: 70 !important;
      }

      @media (max-width: 640px) {
        .react-datepicker-popper {
          width: 100% !important;
          max-width: 320px;
        }
      }
    `}</style>
  );
}

export default function ProductDemandContainer({ user }) {
  const isManager = user?.role === "MANAGER";

  const [formOpen, setFormOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [analyticsPage, setAnalyticsPage] = useState(1);
  const [historySearch, setHistorySearch] = useState("");

  const dateParams = useMemo(() => {
    if (!startDate || !endDate) return {};

    return {
      startDate: toAddisDateTime(startDate),
      endDate: toAddisDateTime(endDate, true),
    };
  }, [startDate, endDate]);

  const historyParams = useMemo(
    () => ({
      ...dateParams,
      page: historyPage,
      limit: 20,
    }),
    [dateParams, historyPage],
  );

  const analyticsParams = useMemo(
    () => ({
      ...dateParams,
      page: analyticsPage,
      limit: 10,
    }),
    [dateParams, analyticsPage],
  );

  const historyQuery = useProductRequests(historyParams);
  const analyticsQuery = useProductDemandAnalytics(analyticsParams);

  const handleDateChange = (setter, value) => {
    setter(value);
    setHistoryPage(1);
    setAnalyticsPage(1);
  };

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setHistoryPage(1);
    setAnalyticsPage(1);
  };

  const invalidDateRange =
    startDate && endDate && startDate > endDate;

  const hasDateFilter = Boolean(startDate && endDate);

  const analyticsResponse = analyticsQuery.data;
  const historyResponse = historyQuery.data;

  const analyticsData =
    analyticsResponse?.data?.data ??
    analyticsResponse?.data ??
    analyticsResponse ??
    {};

  const historyData =
    historyResponse?.data?.data ??
    historyResponse?.data ??
    historyResponse ??
    {};

  const summary =
    analyticsResponse?.summary ??
    analyticsResponse?.data?.summary ??
    analyticsData?.summary ??
    {};

  const products = analyticsData?.products ?? [];
  const requests = historyData?.requests ?? [];

  const analyticsPagination =
    analyticsResponse?.pagination ??
    analyticsResponse?.data?.pagination ??
    analyticsData?.pagination ??
    {};

  const historyPagination =
    historyResponse?.pagination ??
    historyResponse?.data?.pagination ??
    historyData?.pagination ??
    {};

  const filteredRequests = useMemo(() => {
    const term = historySearch.trim().toLowerCase();

    if (!term) return requests;

    return requests.filter((request) =>
      [
        request.productName,
        request.strength,
        request.dosageForm,
        request.brandName,
        request.quantityUnit,
        request.requestedBy?.username,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [requests, historySearch]);

  if (!isManager) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <MessageSquarePlus size={23} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Customer product demand
              </h2>
              <p className="mt-1 max-w-xl text-sm text-gray-500 dark:text-gray-400">
                Record products customers are looking for when they are
                currently unavailable at the pharmacy.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <Plus size={18} />
            Register demand
          </button>
        </div>

        <ProductDemandForm
          open={formOpen}
          onOpenChange={setFormOpen}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <ClipboardList size={21} />
            </div>

            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Product Demand
            </h2>
          </div>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Monitor customer requests and identify products with recurring
            demand.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus size={18} />
          Register demand
        </button>
      </div>

      {/* DATE FILTER */}

      <DatePickerStyles />

      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
          <CalendarDays size={17} className="text-emerald-600" />
          Filter demand period
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1.5 block text-xs font-medium text-gray-500">
              From
            </label>
            <DatePicker
              selected={parseLocalDate(startDate)}
              onChange={(date) =>
                handleDateChange(
                  setStartDate,
                  date ? formatLocalDate(date) : "",
                )
              }
              maxDate={parseLocalDate(endDate) || undefined}
              dateFormat="dd/MM/yyyy"
              placeholderText="Select start date"
              className="h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              wrapperClassName="w-full"
              popperClassName="z-[70]"
              calendarClassName="demand-datepicker"
              isClearable
              showPopperArrow={false}
              popperPlacement="bottom-start"
              autoComplete="off"
            />
          </div>

          <div className="flex-1">
            <label className="mb-1.5 block text-xs font-medium text-gray-500">
              To
            </label>
            <DatePicker
              selected={parseLocalDate(endDate)}
              onChange={(date) =>
                handleDateChange(
                  setEndDate,
                  date ? formatLocalDate(date) : "",
                )
              }
              minDate={parseLocalDate(startDate) || undefined}
              dateFormat="dd/MM/yyyy"
              placeholderText="Select end date"
              className="h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              wrapperClassName="w-full"
              popperClassName="z-[70]"
              calendarClassName="demand-datepicker"
              isClearable
              showPopperArrow={false}
              popperPlacement="bottom-start"
              autoComplete="off"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!startDate && !endDate}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <RotateCcw size={15} />
            Clear
          </button>
        </div>

        {invalidDateRange && (
          <p className="mt-2 text-xs text-red-500">
            The start date must be before or equal to the end date.
          </p>
        )}

        {Boolean(startDate) !== Boolean(endDate) && (
          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
            Select both dates to apply the period filter.
          </p>
        )}
      </div>

      {!invalidDateRange && (
        <>
          <ProductDemandSummary
            summary={summary}
            isLoading={analyticsQuery.isLoading}
            error={analyticsQuery.isError}
          />

          <ProductDemandAnalytics
            products={products}
            pagination={analyticsPagination}
            page={analyticsPage}
            onPageChange={setAnalyticsPage}
            isLoading={analyticsQuery.isLoading}
            isFetching={analyticsQuery.isFetching}
            error={analyticsQuery.isError}
          />

          <ProductDemandHistory
            requests={filteredRequests}
            pagination={historyPagination}
            page={historyPage}
            onPageChange={setHistoryPage}
            search={historySearch}
            onSearchChange={setHistorySearch}
            isLoading={historyQuery.isLoading}
            isFetching={historyQuery.isFetching}
            error={historyQuery.isError}
          />
        </>
      )}

      <ProductDemandForm
        open={formOpen}
        onOpenChange={setFormOpen}
      />
    </div>
  );
}
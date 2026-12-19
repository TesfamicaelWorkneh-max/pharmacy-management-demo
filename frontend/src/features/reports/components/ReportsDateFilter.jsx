
// "use client";

// import Select from "@/components/ui/Select";

// const RANGE_OPTIONS = [
//   { value: "today", label: "Today" },
//   { value: "last7", label: "Last 7 days" },
//   { value: "last30", label: "Last 30 days" },
//   { value: "thisMonth", label: "This month" },
//   { value: "custom", label: "Custom range" },
// ];

// function getAddisDate(date = new Date()) {
//   return new Intl.DateTimeFormat("en-CA", {
//     timeZone: "Africa/Addis_Ababa",
//     year: "numeric",
//     month: "2-digit",
//     day: "2-digit",
//   }).format(date);
// }

// function shiftDate(dateString, amount) {
//   const [year, month, day] = dateString.split("-").map(Number);
//   const date = new Date(Date.UTC(year, month - 1, day + amount));

//   return [
//     date.getUTCFullYear(),
//     String(date.getUTCMonth() + 1).padStart(2, "0"),
//     String(date.getUTCDate()).padStart(2, "0"),
//   ].join("-");
// }

// function getMonthStart(dateString) {
//   return `${dateString.slice(0, 7)}-01`;
// }

// export default function ReportsDateFilter({
//   startDate,
//   endDate,
//   onDateChange,
// }) {
//   const today = getAddisDate();

//   const selectedRange =
//     RANGE_OPTIONS.find((option) => {
//       if (option.value === "today") {
//         return startDate === today && endDate === today;
//       }

//       if (option.value === "last7") {
//         return startDate === shiftDate(today, -6) && endDate === today;
//       }

//       if (option.value === "last30") {
//         return startDate === shiftDate(today, -29) && endDate === today;
//       }

//       if (option.value === "thisMonth") {
//         return startDate === getMonthStart(today) && endDate === today;
//       }

//       return false;
//     }) || RANGE_OPTIONS[4];

//   const handleRangeChange = (option) => {
//     if (!option) return;

//     let nextStartDate;

//     switch (option.value) {
//       case "today":
//         nextStartDate = today;
//         break;

//       case "last7":
//         nextStartDate = shiftDate(today, -6);
//         break;

//       case "last30":
//         nextStartDate = shiftDate(today, -29);
//         break;

//       case "thisMonth":
//         nextStartDate = getMonthStart(today);
//         break;

//       case "custom":
//         return;

//       default:
//         return;
//     }

//     onDateChange({
//       startDate: nextStartDate,
//       endDate: today,
//     });
//   };

//   const handleStartDateChange = (event) => {
//     const nextStartDate = event.target.value;

//     onDateChange({
//       startDate: nextStartDate,
//       endDate:
//         nextStartDate > endDate ? nextStartDate : endDate,
//     });
//   };

//   const handleEndDateChange = (event) => {
//     const nextEndDate = event.target.value;

//     onDateChange({
//       startDate:
//         nextEndDate < startDate ? nextEndDate : startDate,
//       endDate: nextEndDate,
//     });
//   };

//   return (
//     <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
//       <div className="mb-4 flex items-center gap-2">
//         <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/10">
//           <svg
//             xmlns="http://www.w3.org/2000/svg"
//             width="18"
//             height="18"
//             viewBox="0 0 24 24"
//             fill="none"
//             stroke="currentColor"
//             strokeWidth="2"
//             strokeLinecap="round"
//             strokeLinejoin="round"
//             className="text-emerald-600 dark:text-emerald-400"
//           >
//             <rect x="3" y="4" width="18" height="18" rx="2" />
//             <path d="M16 2v4M8 2v4M3 10h18" />
//           </svg>
//         </div>

//         <div>
//           <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
//             Report period
//           </h2>

//           <p className="text-xs text-gray-500 dark:text-gray-400">
//             All dates use Addis Ababa time.
//           </p>
//         </div>
//       </div>

//       <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
//         <Select
//           label="Date range"
//           options={RANGE_OPTIONS}
//           value={selectedRange}
//           onChange={handleRangeChange}
//           isSearchable={false}
//           className="w-full"
//         />

//         <div>
//           <label
//             htmlFor="report-start-date"
//             className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
//           >
//             Start date
//           </label>

//           <input
//             id="report-start-date"
//             type="date"
//             value={startDate}
//             max={endDate || today}
//             onChange={handleStartDateChange}
//             className="h-[42px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
//           />
//         </div>

//         <div>
//           <label
//             htmlFor="report-end-date"
//             className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
//           >
//             End date
//           </label>

//           <input
//             id="report-end-date"
//             type="date"
//             value={endDate}
//             min={startDate}
//             max={today}
//             onChange={handleEndDateChange}
//             className="h-[42px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
//           />
//         </div>
//       </div>
//     </div>
//   );
// }
"use client";

import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "@/components/ui/Select";

const RANGE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
  { value: "thisMonth", label: "This month" },
  { value: "custom", label: "Custom range" },
];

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
  const date = new Date(Date.UTC(year, month - 1, day + amount));

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getMonthStart(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

// Convert a Date object to a local YYYY-MM-DD string.
function formatLocalDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Convert a YYYY-MM-DD string to a local Date object.
function parseLocalDate(value) {
  if (!value) return null;

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function DatePickerStyles() {
  return (
    <style jsx global>{`
      .report-datepicker {
        font-family: inherit;
        border: 1px solid #e5e7eb;
        border-radius: 0.75rem;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1),
          0 8px 10px -6px rgba(0, 0, 0, 0.1);
        background: #ffffff;
      }

      .dark .report-datepicker {
        background: #030712;
        border-color: #1f2937;
        color: #f3f4f6;
      }

      .report-datepicker .react-datepicker__header {
        background: #f9fafb;
        border-bottom: 1px solid #e5e7eb;
        border-radius: 0.75rem 0.75rem 0 0;
        padding-top: 0.75rem;
      }

      .dark .report-datepicker .react-datepicker__header {
        background: #111827;
        border-bottom-color: #1f2937;
      }

      .report-datepicker .react-datepicker__current-month {
        font-size: 0.875rem;
        font-weight: 600;
        color: #111827;
      }

      .dark .report-datepicker .react-datepicker__current-month {
        color: #f9fafb;
      }

      .report-datepicker .react-datepicker__day-name {
        color: #6b7280;
        font-size: 0.75rem;
      }

      .dark .report-datepicker .react-datepicker__day-name {
        color: #9ca3af;
      }

      .report-datepicker .react-datepicker__day {
        border-radius: 0.5rem;
        color: #111827;
        font-size: 0.8125rem;
        line-height: 1.75rem;
      }

      .dark .report-datepicker .react-datepicker__day {
        color: #e5e7eb;
      }

      .report-datepicker .react-datepicker__day:hover {
        background: #d1fae5;
        color: #065f46;
      }

      .dark .report-datepicker .react-datepicker__day:hover {
        background: rgba(16, 185, 129, 0.15);
        color: #6ee7b7;
      }

      .report-datepicker .react-datepicker__day--selected,
      .report-datepicker .react-datepicker__day--keyboard-selected {
        background: #059669;
        color: #ffffff;
      }

      .report-datepicker .react-datepicker__day--selected:hover {
        background: #047857;
        color: #ffffff;
      }

      .report-datepicker .react-datepicker__day--today {
        font-weight: 700;
      }

      .report-datepicker .react-datepicker__navigation {
        top: 0.75rem;
      }

      .report-datepicker .react-datepicker__navigation-icon::before {
        border-color: #6b7280;
      }

      .dark .report-datepicker .react-datepicker__navigation-icon::before {
        border-color: #9ca3af;
      }

      .report-datepicker .react-datepicker__close-icon::after {
        background: #059669;
        font-size: 0.875rem;
      }

      .report-datepicker .react-datepicker__close-icon:hover::after {
        background: #047857;
      }

      /* Mobile responsiveness */
      @media (max-width: 640px) {
        .report-datepicker {
          width: 100% !important;
          max-width: 320px;
          font-size: 0.8125rem;
        }

        .report-datepicker .react-datepicker__day {
          font-size: 0.75rem;
          line-height: 1.5rem;
          margin: 0.125rem;
        }

        .report-datepicker .react-datepicker__day-name {
          font-size: 0.6875rem;
        }

        .report-datepicker .react-datepicker__current-month {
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

export default function ReportsDateFilter({
  startDate,
  endDate,
  onDateChange,
}) {
  const today = getAddisDate();

  const selectedRange =
    RANGE_OPTIONS.find((option) => {
      if (option.value === "today") {
        return startDate === today && endDate === today;
      }

      if (option.value === "last7") {
        return startDate === shiftDate(today, -6) && endDate === today;
      }

      if (option.value === "last30") {
        return startDate === shiftDate(today, -29) && endDate === today;
      }

      if (option.value === "thisMonth") {
        return startDate === getMonthStart(today) && endDate === today;
      }

      return false;
    }) || RANGE_OPTIONS[4];

  const handleRangeChange = (option) => {
    if (!option) return;

    let nextStartDate;

    switch (option.value) {
      case "today":
        nextStartDate = today;
        break;

      case "last7":
        nextStartDate = shiftDate(today, -6);
        break;

      case "last30":
        nextStartDate = shiftDate(today, -29);
        break;

      case "thisMonth":
        nextStartDate = getMonthStart(today);
        break;

      case "custom":
        return;

      default:
        return;
    }

    onDateChange({
      startDate: nextStartDate,
      endDate: today,
    });
  };

  const handleStartDateChange = (date) => {
    const nextStartDate = date ? formatLocalDate(date) : "";

    if (!nextStartDate) return;

    onDateChange({
      startDate: nextStartDate,
      endDate:
        nextStartDate > endDate ? nextStartDate : endDate,
    });
  };

  const handleEndDateChange = (date) => {
    const nextEndDate = date ? formatLocalDate(date) : "";

    if (!nextEndDate) return;

    onDateChange({
      startDate:
        nextEndDate < startDate ? nextEndDate : startDate,
      endDate: nextEndDate,
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <DatePickerStyles />

      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/10">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-emerald-600 dark:text-emerald-400"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Report period
          </h2>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            All dates use Addis Ababa time.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Select
          label="Date range"
          options={RANGE_OPTIONS}
          value={selectedRange}
          onChange={handleRangeChange}
          isSearchable={false}
          className="w-full"
        />

        <div>
          <label
            htmlFor="report-start-date"
            className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Start date
          </label>

          <DatePicker
            id="report-start-date"
            selected={parseLocalDate(startDate)}
            onChange={handleStartDateChange}
            maxDate={parseLocalDate(endDate) || parseLocalDate(today)}
            dateFormat="dd/MM/yyyy"
            placeholderText="Select start date"
            className="h-[42px] w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            wrapperClassName="w-full"
            popperClassName="z-[70]"
            calendarClassName="report-datepicker"
            showPopperArrow={false}
            popperPlacement="bottom-start"
            autoComplete="off"
          />
        </div>

        <div>
          <label
            htmlFor="report-end-date"
            className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            End date
          </label>

          <DatePicker
            id="report-end-date"
            selected={parseLocalDate(endDate)}
            onChange={handleEndDateChange}
            minDate={parseLocalDate(startDate) || undefined}
            maxDate={parseLocalDate(today)}
            dateFormat="dd/MM/yyyy"
            placeholderText="Select end date"
            className="h-[42px] w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            wrapperClassName="w-full"
            popperClassName="z-[70]"
            calendarClassName="report-datepicker"
            showPopperArrow={false}
            popperPlacement="bottom-start"
            autoComplete="off"
          />
        </div>
      </div>
    </div>
  );
}
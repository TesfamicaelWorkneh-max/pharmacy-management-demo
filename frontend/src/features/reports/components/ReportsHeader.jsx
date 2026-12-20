
"use client";

import { BarChart3, Download, Loader2 } from "lucide-react";

export default function ReportsHeader({
  onDownload,
  isDownloading = false,
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
          <BarChart3 size={22} />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Reports & Analytics
          </h1>

          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Understand your pharmacy's performance.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDownload}
        disabled={isDownloading}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isDownloading ? (
          <>
            <Loader2 size={17} className="animate-spin" />
            Generating PDF...
          </>
        ) : (
          <>
            <Download size={17} />
            Download PDF
          </>
        )}
      </button>
    </div>
  );
}

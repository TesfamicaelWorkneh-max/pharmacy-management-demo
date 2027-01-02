
export default function ExpenseSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* KPI SKELETONS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="mt-4 h-7 w-36 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="mt-3 h-3 w-24 rounded bg-gray-100 dark:bg-gray-800/70" />
          </div>
        ))}
      </div>

      {/* FILTER SKELETON */}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-10 rounded-xl bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </div>
      </div>

      {/* TABLE SKELETON */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <div className="h-12 bg-gray-100 dark:bg-gray-800" />

        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 border-t border-gray-100 p-5 dark:border-gray-800"
          >
            <div className="h-4 w-32 rounded bg-gray-100 dark:bg-gray-800" />
            <div className="h-4 w-24 rounded bg-gray-100 dark:bg-gray-800" />
            <div className="h-4 w-20 rounded bg-gray-100 dark:bg-gray-800" />
            <div className="ml-auto h-4 w-28 rounded bg-gray-100 dark:bg-gray-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

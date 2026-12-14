
"use client";

import { useState } from "react";
import { useQueryClient, useIsFetching } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

export default function GlobalRefreshButton() {
  const queryClient = useQueryClient();
  const isFetching = useIsFetching();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);

    try {
      // Invalidate and refetch all cached queries,
      // including queries belonging to inactive features.
      await queryClient.invalidateQueries({
        refetchType: "all",
      });
    } finally {
      setRefreshing(false);
    }
  };

  const spinning = refreshing || isFetching > 0;

  return (
    <button
      type="button"
      onClick={handleRefresh}
      disabled={refreshing}
      aria-label="Refresh application data"
      title="Refresh all application data"
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
    >
      <RefreshCw
        size={18}
        className={spinning ? "animate-spin" : ""}
      />
    </button>
  );
}

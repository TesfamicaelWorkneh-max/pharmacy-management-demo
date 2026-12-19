
"use client";

import { Boxes, ShieldCheck } from "lucide-react";

const TAB_DESCRIPTIONS = {
  OVERVIEW:
    "Monitor stock levels, product availability, and inventory health.",
  VALUATION:
    "Monitor inventory value, stock costs, and valuation breakdowns.",
  LOW_STOCK:
    "Identify products that need replenishment.",
  EXPIRY:
    "Monitor expired and soon-to-expire product batches.",
  QUARANTINED:
    "Review stock batches that are unavailable for sale.",
  MOVEMENTS:
    "Track inventory movement history and stock activity.",
  ADJUSTMENTS:
    "Review inventory corrections and adjustment records.",
  WRITE_OFFS:
    "Monitor damaged, expired, and written-off stock.",
};

export default function InventoryHeader({
  isManager,
  activeTab = "OVERVIEW",
}) {
  const description =
    TAB_DESCRIPTIONS[activeTab] ?? TAB_DESCRIPTIONS.OVERVIEW;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
            <Boxes size={21} />
          </div>

          <div>
            <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 sm:text-2xl">
              Inventory Management
            </h1>

            <p className="text-sm text-gray-500 dark:text-gray-400">
              {description}
            </p>
          </div>
        </div>

        {isManager && (
          <div className="flex items-center gap-1.5 pt-1 text-xs text-gray-500 dark:text-gray-400">
            <ShieldCheck size={14} />
            <span>Manager inventory overview</span>
          </div>
        )}
      </div>
    </div>
  );
}

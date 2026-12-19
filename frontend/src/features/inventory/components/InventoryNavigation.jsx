"use client";

import {
  LayoutDashboard,
  ChartNoAxesCombined,
  AlertTriangle,
  CalendarClock,
  ShieldAlert,
  ArrowLeftRight,
  SlidersHorizontal,
  FileX,
} from "lucide-react";

const INVENTORY_TABS = [
  {
    id: "OVERVIEW",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "VALUATION",
    label: "Valuation",
    icon: ChartNoAxesCombined,
  },
  {
    id: "LOW_STOCK",
    label: "Low Stock",
    icon: AlertTriangle,
  },
  {
    id: "EXPIRY",
    label: "Expiry",
    icon: CalendarClock,
  },
  {
    id: "QUARANTINED",
    label: "Quarantined",
    icon: ShieldAlert,
  },
  {
    id: "MOVEMENTS",
    label: "Movements",
    icon: ArrowLeftRight,
  },
  {
    id: "ADJUSTMENTS",
    label: "Adjustments",
    icon: SlidersHorizontal,
  },
  {
    id: "WRITE_OFFS",
    label: "Write-offs",
    icon: FileX,
  },
];

export default function InventoryNavigation({
  activeTab,
  onTabChange,
}) {
  return (
    <div className="border-b border-gray-200 dark:border-gray-800">
      <nav
        aria-label="Inventory sections"
        className="-mb-px flex gap-2 overflow-x-auto overflow-y-hidden pb-px [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {INVENTORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`
                inline-flex shrink-0 items-center gap-2
                border-b-2 px-3 py-3 text-sm font-medium
                transition-colors
                ${
                  isActive
                    ? "border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-400"
                    : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-600 dark:hover:text-gray-200"
                }
              `}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

import {
  LayoutDashboard,
  ChartNoAxesCombined,
  AlertTriangle,
  CalendarClock,
  ShieldAlert,
  ArrowLeftRight,
  SlidersHorizontal,
  FileX,
  ChevronLeft,
  ChevronRight,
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
  const scrollContainerRef = useRef(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = () => {
    const container = scrollContainerRef.current;

    if (!container) return;

    setCanScrollLeft(container.scrollLeft > 0);

    setCanScrollRight(
      container.scrollLeft + container.clientWidth <
        container.scrollWidth - 1
    );
  };

  useEffect(() => {
    const container = scrollContainerRef.current;

    if (!container) return;

    updateScrollButtons();

    container.addEventListener("scroll", updateScrollButtons);
    window.addEventListener("resize", updateScrollButtons);

    return () => {
      container.removeEventListener("scroll", updateScrollButtons);
      window.removeEventListener("resize", updateScrollButtons);
    };
  }, []);

  useEffect(() => {
    updateScrollButtons();
  }, [activeTab]);

  const scrollTabs = (direction) => {
    const container = scrollContainerRef.current;

    if (!container) return;

    container.scrollBy({
      left: direction * 280,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative border-b border-gray-200 dark:border-gray-800">
      <div className="flex items-center">
        {/* Left Scroll Button */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollTabs(-1)}
            aria-label="Scroll inventory tabs left"
            className="z-10 flex h-10 w-9 shrink-0 items-center justify-center
              border-r border-gray-200 bg-white text-gray-500
              hover:bg-gray-100 hover:text-gray-900
              dark:border-gray-800 dark:bg-gray-950
              dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <ChevronLeft size={18} />
          </button>
        )}

        {/* Inventory Tabs */}
        <nav
          ref={scrollContainerRef}
          aria-label="Inventory sections"
          className="flex min-w-0 flex-1 gap-1 overflow-x-auto overflow-y-hidden
            [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                  border-b-2 px-2.5 py-3 text-sm font-medium
                  whitespace-nowrap transition-colors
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

        {/* Right Scroll Button */}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollTabs(1)}
            aria-label="Scroll inventory tabs right"
            className="z-10 flex h-10 w-9 shrink-0 items-center justify-center
              border-l border-gray-200 bg-white text-gray-500
              hover:bg-gray-100 hover:text-gray-900
              dark:border-gray-800 dark:bg-gray-950
              dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <ChevronRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}


"use client";

import { useId } from "react";
import ReactSelect from "react-select";
import { useTheme } from "next-themes";

export default function Select({
  label,
  error,
  className = "",
  ...props
}) {
  const id = useId();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const styles = {
    control: (base, state) => ({
      ...base,
      minHeight: 42,
      borderRadius: 10,
      borderColor: error
        ? "#ef4444"
        : state.isFocused
          ? "#16a34a"
          : isDark
            ? "#374151"
            : "#e5e7eb",
      backgroundColor: isDark ? "#111827" : "#ffffff",
      boxShadow: state.isFocused
        ? "0 0 0 1px #16a34a"
        : "none",
      "&:hover": {
        borderColor: "#16a34a",
      },
    }),

    menu: (base) => ({
      ...base,
      zIndex: 100,
      backgroundColor: isDark ? "#1f2937" : "#ffffff",
      borderRadius: 10,
      overflow: "hidden",
    }),

   menuPortal: (base) => ({
  ...base,
  zIndex: 1000,
  pointerEvents: "auto",
}),
    option: (base, state) => ({
      ...base,
      fontSize: 14,
      cursor: "pointer",
      color: state.isSelected
        ? "#ffffff"
        : isDark
          ? "#f9fafb"
          : "#111827",
      backgroundColor: state.isSelected
        ? "#166534"
        : state.isFocused
          ? isDark
            ? "#374151"
            : "#f3f4f6"
          : "transparent",
      "&:active": {
        backgroundColor: "#166534",
      },
    }),

    singleValue: (base) => ({
      ...base,
      color: isDark ? "#f9fafb" : "#111827",
      fontSize: 14,
    }),

    input: (base) => ({
      ...base,
      color: isDark ? "#f9fafb" : "#111827",
    }),

    placeholder: (base) => ({
      ...base,
      color: isDark ? "#9ca3af" : "#9ca3af",
      fontSize: 14,
    }),

    multiValue: (base) => ({
      ...base,
      backgroundColor: isDark ? "#14532d" : "#dcfce7",
    }),

    multiValueLabel: (base) => ({
      ...base,
      color: isDark ? "#bbf7d0" : "#166534",
    }),

    indicatorSeparator: (base) => ({
      ...base,
      backgroundColor: isDark ? "#374151" : "#e5e7eb",
    }),

    dropdownIndicator: (base) => ({
      ...base,
      color: isDark ? "#9ca3af" : "#6b7280",
    }),
  };

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          {label}
        </label>
      )}
<ReactSelect
  instanceId={id}
  inputId={id}
  styles={styles}
  menuPortalTarget={
    typeof document !== "undefined" ? document.body : undefined
  }
  menuPosition="fixed"
  {...props}
/>

      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

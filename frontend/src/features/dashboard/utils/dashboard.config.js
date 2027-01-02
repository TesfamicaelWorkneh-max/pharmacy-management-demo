
import {
  LayoutDashboard,
  Package,
  BookOpen,
  TrendingUp,
  Boxes,
  BarChart3,
  FileSpreadsheet,
  Users,
  Settings,
  ShoppingCart,
  RotateCcw,
  Truck,
  ClipboardList,
  Receipt,
  Wallet,
  Tags,
} from "lucide-react";

// --------------------------------------------------
// ROLE DETAILS
// --------------------------------------------------

export const roleDetails = {
  MANAGER: {
    label: "Manager",
    description: "Manage pharmacy operations and business performance.",
  },

  CASHIER: {
    label: "Cashier",
    description: "Manage checkout and customer sales.",
  },

  SELLER: {
    label: "Seller",
    description: "Manage products and sales orders.",
  },
};

// --------------------------------------------------
// COMMON NAVIGATION
// --------------------------------------------------

const commonNavigation = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "products",
    label: "Products",
    icon: Package,
  },
  {
    id: "productReferences",
    label: "Product References",
    icon: BookOpen,
  },
  {
    id: "productDemand",
    label: "Product Demand",
    icon: TrendingUp,
  },
  {
    id: "sales",
    label: "Sales",
    icon: ShoppingCart,
  },
  {
    id: "returns",
    label: "Returns",
    icon: RotateCcw,
  },
  {
    id: "account",
    label: "Account Settings",
    icon: Settings,
  },
];

// --------------------------------------------------
// MANAGER NAVIGATION
// --------------------------------------------------

const managerNavigation = [
  {
    id: "inventory",
    label: "Inventory",
    icon: Boxes,
  },
  {
    id: "reports",
    label: "Reports & Analytics",
    icon: BarChart3,
  },
  {
    id: "reportExportCenter",
    label: "Report & Export Center",
    icon: FileSpreadsheet,
  },

  // EXPENSE MANAGEMENT
  {
    id: "expenseMenu",
    label: "Expense Management",
    icon: Wallet,
    children: [
      {
        id: "expenses",
        label: "All Expenses",
        icon: Receipt,
      },
      {
        id: "expenseCategories",
        label: "Expense Categories",
        icon: Tags,
      },
    ],
  },

  {
    id: "employees",
    label: "Employees",
    icon: Users,
  },

  // PURCHASES
  {
    id: "purchases",
    label: "Purchases",
    icon: Receipt,
    children: [
      {
        id: "suppliers",
        label: "Suppliers",
        icon: Truck,
      },
      {
        id: "stockReceiving",
        label: "Stock Receiving",
        icon: ClipboardList,
      },
      {
        id: "supplierInvoices",
        label: "Supplier Invoices",
        icon: Receipt,
      },
    ],
  },
];

// --------------------------------------------------
// ROLE-BASED NAVIGATION
// --------------------------------------------------

export function getDashboardNavigation(role) {
  if (role === "MANAGER") {
    return [
      ...commonNavigation.filter((item) =>
        [
          "overview",
          "products",
          "productReferences",
          "productDemand",
        ].includes(item.id)
      ),

      ...managerNavigation,

      ...commonNavigation.filter((item) =>
        ["sales", "returns", "account"].includes(item.id)
      ),
    ];
  }

  if (role === "CASHIER") {
    return commonNavigation.filter((item) =>
      ["overview", "sales", "returns", "account"].includes(item.id)
    );
  }

  if (role === "SELLER") {
    return commonNavigation.filter((item) =>
      [
        "overview",
        "products",
        "productReferences",
        "productDemand",
        "sales",
        "account",
      ].includes(item.id)
    );
  }

  return commonNavigation.filter((item) =>
    ["overview", "account"].includes(item.id)
  );
}

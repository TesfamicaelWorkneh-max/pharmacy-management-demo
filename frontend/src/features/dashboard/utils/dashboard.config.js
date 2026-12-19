
import {
  LayoutDashboard,
  Users,
  Settings,
  ShieldCheck,
  ShoppingCart,
  PackageCheck,
  Package,
  Layers3,
  Building2,
  Truck,
  ReceiptText,
  Boxes,
  ClipboardList,
  RotateCcw,
  BarChart3,
  MessageSquarePlus,
} from "lucide-react";

export const roleDetails = {
  MANAGER: {
    title: "Manager Dashboard",
    description: "Manage employee accounts and pharmacy access.",
    icon: ShieldCheck,
    welcome: "Manage your pharmacy team with confidence.",
    features: [
      "Create and manage employee accounts",
      "Control account access and permissions",
      "Maintain secure staff credentials",
    ],
  },

  CASHIER: {
    title: "Cashier Dashboard",
    description: "Your cashier account and personal workspace.",
    icon: ShoppingCart,
    welcome: "Welcome to your cashier workspace.",
    features: [
      "Access your personal pharmacy account",
      "Keep your login credentials up to date",
      "Contact your manager for account assistance",
    ],
  },

  SELLER: {
    title: "Seller Dashboard",
    description: "Your seller account and personal workspace.",
    icon: PackageCheck,
    welcome: "Welcome to your seller workspace.",
    features: [
      "Access your personal pharmacy account",
      "Keep your login credentials up to date",
      "Contact your manager for account assistance",
    ],
  },
};

export const getDashboardNavigation = (role) => [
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
    icon: Layers3,
  },
  {
    id: "productDemand",
    label: "Product Demand",
    icon: MessageSquarePlus,
  },
  {
    id: "sales",
    label: "Sales Orders",
    icon: ClipboardList,
  },

  ...(role === "CASHIER" || role === "MANAGER"
    ? [
        {
          id: "returns",
          label: "Sales Returns",
          icon: RotateCcw,
        },
      ]
    : []),

  ...(role === "MANAGER"
    ? [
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
          id: "employees",
          label: "Employees",
          icon: Users,
        },
        {
          id: "purchases",
          label: "Purchases",
          icon: ShoppingCart,
          children: [
            {
              id: "suppliers",
              label: "Suppliers",
              icon: Building2,
            },
            {
              id: "stockReceiving",
              label: "Stock Receiving",
              icon: Truck,
            },
            {
              id: "supplierInvoices",
              label: "Supplier Invoices",
              icon: ReceiptText,
            },
          ],
        },
      ]
    : []),

  {
    id: "account",
    label: "Account settings",
    icon: Settings,
  },
];

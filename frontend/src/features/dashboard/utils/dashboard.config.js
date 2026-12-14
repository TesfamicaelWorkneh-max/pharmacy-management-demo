
import {
  LayoutDashboard,
  Users,
  Settings,
  ShieldCheck,
  ShoppingCart,
  PackageCheck,
  Package,
  Layers3,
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
  ...(role === "MANAGER"
    ? [
        {
          id: "employees",
          label: "Employees",
          icon: Users,
        },
      ]
    : []),
  {
    id: "account",
    label: "Account settings",
    icon: Settings,
  },
];

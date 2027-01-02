
"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { usePublicWebsiteAssets } from "@/features/website-assets/hooks/useWebsiteAssets";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

import DashboardOverview from "@/features/dashboard/components/DashboardOverview";
import EmployeeManagement from "@/features/employees/components/EmployeeManagement";
import AccountSettings from "@/features/employees/components/AccountSettings";
import ProductManagement from "@/features/products/components/ProductManagement";
import ProductReferenceManagement from "@/features/products/components/ProductReferenceManagement";
import SuppliersPage from "@/features/suppliers/components/SuppliersPage";
import StockReceivingContainer from "@/features/stock/components/StockReceivingContainer";
import SupplierInvoiceContainer from "@/features/supplier-invoices/components/SupplierInvoiceContainer";
import InventoryManagement from "@/features/inventory/components/InventoryManagement";
import SalesManagement from "@/features/sales/components/SalesManagement";
import SalesReturnContainer from "@/features/returns/components/SalesReturnContainer";
import ReportsContainer from "@/features/reports/components/ReportsContainer";
import ProductDemandContainer from "@/features/product-demand/components/ProductDemandContainer";
import ReportExportCenter from "@/features/reports/components/ReportExportCenter";
import ExpensesContainer from "@/features/expenses/components/ExpensesContainer";
import ExpenseCategoryManagement from "@/features/expenses/components/ExpenseCategoryManagement";

import LoadingState from "@/components/ui/LoadingState";

import {
  roleDetails,
  getDashboardNavigation,
} from "@/features/dashboard/utils/dashboard.config";

export default function DashboardLayout() {
  const { user, accessToken, logout } = useAuth();

  const [activePage, setActivePage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const { data: websiteAssetsResponse } = usePublicWebsiteAssets();

  const websiteAssets = websiteAssetsResponse?.data?.assets || [];

  const logoUrl =
    websiteAssets.find((asset) => asset.key === "LOGO")?.url || null;

  // --------------------------------------------------
  // LOADING STATES
  // --------------------------------------------------

  if (loggingOut) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <img
            src={logoUrl || "/images/logo.jpg"}
            alt="Woyinetibeb Pharmacy"
            className="h-28 w-28 object-contain"
          />

          <LoaderCircle
            size={22}
            className="animate-spin text-emerald-600"
          />

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Signing out...
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <LoadingState
        message="Preparing your workspace..."
        fullPage
        logoUrl={logoUrl}
      />
    );
  }

  const details = roleDetails[user.role] || roleDetails.SELLER;
  const navigation = getDashboardNavigation(user.role);

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      window.location.replace("/login");
    }
  };

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  const selectPage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  const pageTitles = {
    overview: details.title || "Dashboard Overview",
    products: "Product Management",
    productReferences: "Product References",
    productDemand: "Product Demand",
    inventory: "Inventory Management",
    reports: "Reports & Analytics",
    sales: "Sales Orders",
    returns: "Sales Returns",
    employees: "Employee Management",
    suppliers: "Supplier Management",
    purchases: "Purchases",
    stockReceiving: "Stock Receiving",
    supplierInvoices: "Supplier Invoices",
    reportExportCenter: "Report & Export Center",
    expenses: "Expense Management",
    expenseCategories: "Expense Categories",
    account: "Account Settings",
  };

  // --------------------------------------------------
  // DASHBOARD
  // --------------------------------------------------

  return (
    <main className="flex min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar
        user={user}
        logoUrl={logoUrl}
        navigation={navigation}
        activePage={activePage}
        sidebarOpen={sidebarOpen}
        loggingOut={loggingOut}
        onSelectPage={selectPage}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <section className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Topbar
          user={user}
          title={pageTitles[activePage] || details.title}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <div className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1600px]">
            {/* OVERVIEW */}

            {activePage === "overview" && (
              <DashboardOverview
                user={user}
                details={details}
                onManageAccount={() => selectPage("account")}
              />
            )}

            {/* PRODUCTS */}

            {activePage === "products" && (
              <ProductManagement user={user} />
            )}

            {/* PRODUCT REFERENCES */}

            {activePage === "productReferences" && (
              <ProductReferenceManagement />
            )}

            {/* PRODUCT DEMAND */}

            {activePage === "productDemand" && (
              <ProductDemandContainer user={user} />
            )}

            {/* INVENTORY */}

            {activePage === "inventory" && user.role === "MANAGER" && (
              <InventoryManagement user={user} />
            )}

            {/* REPORTS */}

            {activePage === "reports" && user.role === "MANAGER" && (
              <ReportsContainer />
            )}

            {/* SALES */}

            {activePage === "sales" && (
              <SalesManagement user={user} />
            )}

            {/* RETURNS */}

            {activePage === "returns" && (
              <SalesReturnContainer role={user.role} />
            )}

            {/* SUPPLIERS */}

            {activePage === "suppliers" && (
              <SuppliersPage userRole={user.role} />
            )}

            {/* SUPPLIER INVOICES */}

            {activePage === "supplierInvoices" &&
              user.role === "MANAGER" && (
                <SupplierInvoiceContainer />
              )}

            {/* STOCK RECEIVING */}

            {activePage === "stockReceiving" &&
              user.role === "MANAGER" && (
                <StockReceivingContainer canManagePrices={true} />
              )}

            {/* EMPLOYEES */}

            {activePage === "employees" && user.role === "MANAGER" && (
              <EmployeeManagement />
            )}

            {/* REPORT EXPORT CENTER */}

            {activePage === "reportExportCenter" &&
              user.role === "MANAGER" && (
                <ReportExportCenter />
              )}

            {/* EXPENSE MANAGEMENT */}

            {activePage === "expenses" &&
              user.role === "MANAGER" && (
                <ExpensesContainer />
              )}

            {/* EXPENSE CATEGORIES */}

        {activePage === "expenseCategories" &&
  user.role === "MANAGER" && (
    <ExpenseCategoryManagement
      token={accessToken}
      isManager={user.role === "MANAGER"}
    />
  )}

            {/* ACCOUNT */}

            {activePage === "account" && (
              <AccountSettings />
            )}
          </div>
        </div>

        {/* FOOTER */}

        <footer className="flex flex-col gap-2 border-t border-gray-200 bg-white px-4 py-4 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
          <span>
            © {new Date().getFullYear()} Woyinetibeb Pharmacy
          </span>

          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Secure staff portal
          </span>
        </footer>
      </section>
    </main>
  );
}

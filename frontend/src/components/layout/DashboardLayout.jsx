"use client";

import { useState } from "react";

import { useAuth } from "@/features/auth/hooks/useAuth";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

import DashboardOverview from "@/features/dashboard/components/DashboardOverview";
import EmployeeManagement from "@/features/employees/components/EmployeeManagement";
import AccountSettings from "@/features/employees/components/AccountSettings";
import ProductManagement from "@/features/products/components/ProductManagement";
import ProductReferenceManagement from "@/features/products/components/ProductReferenceManagement";

import LoadingState from "@/components/ui/LoadingState";

import {
  roleDetails,
  getDashboardNavigation,
} from "@/features/dashboard/utils/dashboard.config";

export default function DashboardLayout() {
  const { user, logout } = useAuth();

  const [activePage, setActivePage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) {
    return <LoadingState message="Preparing your workspace..." fullPage />;
  }

  const details = roleDetails[user.role] || roleDetails.SELLER;
  const navigation = getDashboardNavigation(user.role);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
    } finally {
      window.location.replace("/login");
    }
  };

  const selectPage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  const pageTitles = {
    overview: details.title,
    products: "Product Management",
    productReferences: "Product References",
    employees: "Employee Management",
    account: "Account Settings",
  };

  return (
    <main className="flex min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar
        user={user}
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
            {activePage === "overview" && (
              <DashboardOverview
                user={user}
                details={details}
                onManageAccount={() => selectPage("account")}
              />
            )}

            {activePage === "products" && (
              <ProductManagement user={user} />
            )}

            {activePage === "productReferences" && (
              <ProductReferenceManagement />
            )}

            {activePage === "employees" && user.role === "MANAGER" && (
              <EmployeeManagement />
            )}

            {activePage === "account" && (
              <AccountSettings />
            )}
          </div>
        </div>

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
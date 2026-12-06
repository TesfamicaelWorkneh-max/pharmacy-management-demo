"use client";

import { useState } from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ShoppingCart,
  PackageCheck,
  UserRound,
  Clock3,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import AccountSettings from "@/components/AccountSettings";
import EmployeeManagement from "@/components/EmployeeManagement";

const roleDetails = {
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

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [activePage, setActivePage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const details = roleDetails[user.role] || roleDetails.SELLER;
  const RoleIcon = details.icon;

  const navigation = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
    },
    ...(user.role === "MANAGER"
      ? [{
          id: "employees",
          label: "Employees",
          icon: Users,
        }]
      : []),
    {
      id: "account",
      label: "Account settings",
      icon: Settings,
    },
  ];

  const handleLogout = async () => {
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

  return (
    <main className="dashboard-layout">
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <Image
            src="/images/logo.jpg"
            alt="Woyinetibeb Pharmacy"
            width={48}
            height={48}
            className="sidebar-logo"
          />
          <div>
            <strong>Woyinetibeb</strong>
            <span>PHARMACY</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                onClick={() => selectPage(item.id)}
                className={`nav-item ${
                  activePage === item.id ? "nav-active" : ""
                }`}
              >
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              <UserRound size={19} />
            </div>
            <div className="sidebar-user-info">
              <strong>{user.username}</strong>
              <span>{user.role}</span>
            </div>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={18} />
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="topbar-label">WOYINETIBEB PHARMACY</span>
              <h1>{details.title}</h1>
            </div>
          </div>

          <div className="topbar-profile">
            <div className="topbar-profile-text">
              <strong>{user.username}</strong>
              <span>{user.role}</span>
            </div>
            <div className="user-avatar topbar-avatar">
              <UserRound size={19} />
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          {activePage === "overview" && (
            <section className="content-section">
              <div className="welcome-panel">
                <div className="welcome-content">
                  <span className="eyebrow">YOUR WORKSPACE</span>
                  <h2>{details.welcome}</h2>
                  <p>
                    {details.description}
                  </p>
                </div>

                <div className="welcome-icon">
                  <RoleIcon size={48} strokeWidth={1.4} />
                </div>
              </div>

              <div className="overview-heading">
                <div>
                  <h2>Account overview</h2>
                  <p>Your current access and account information.</p>
                </div>
                <span className="status-pill active">
                  <span className="status-dot" />
                  Signed in
                </span>
              </div>

              <div className="overview-grid">
                <div className="overview-card">
                  <div className="overview-card-icon">
                    <UserRound size={21} />
                  </div>
                  <span>Username</span>
                  <strong>{user.username}</strong>
                </div>

                <div className="overview-card">
                  <div className="overview-card-icon">
                    <ShieldCheck size={21} />
                  </div>
                  <span>Account role</span>
                  <strong>{user.role}</strong>
                </div>

                <div className="overview-card">
                  <div className="overview-card-icon">
                    <Clock3 size={21} />
                  </div>
                  <span>Session</span>
                  <strong>Active</strong>
                </div>
              </div>

              <div className="panel workspace-panel">
                <div className="panel-heading">
                  <div className="panel-icon">
                    <RoleIcon size={20} />
                  </div>
                  <div>
                    <h3>Your workspace</h3>
                    <p>Available account functions for your role.</p>
                  </div>
                </div>

                <div className="workspace-list">
                  {details.features.map((feature, index) => (
                    <div className="workspace-list-item" key={feature}>
                      <span className="feature-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                <button
                  className="secondary-button"
                  onClick={() => selectPage("account")}
                >
                  Manage my account
                  <Settings size={16} />
                </button>
              </div>
            </section>
          )}

          {activePage === "employees" && user.role === "MANAGER" && (
            <EmployeeManagement />
          )}

          {activePage === "account" && (
            <AccountSettings />
          )}
        </div>

        <footer className="dashboard-footer">
          © {new Date().getFullYear()} Woyinetibeb Pharmacy
          <span>Secure staff portal</span>
        </footer>
      </section>
    </main>
  );
}
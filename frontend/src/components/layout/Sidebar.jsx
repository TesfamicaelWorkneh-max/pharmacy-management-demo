"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  X,
  LogOut,
  UserRound,
  ChevronDown,
} from "lucide-react";

import { usePublicWebsiteAssets } from "@/features/website-assets/hooks/useWebsiteAssets";

export default function Sidebar({
  user,
  navigation,
  activePage,
  sidebarOpen,
  loggingOut,
  onSelectPage,
  onClose,
  onLogout,
}) {
  const [expandedMenus, setExpandedMenus] = useState(() =>
    Object.fromEntries(
      navigation
        .filter((item) => item.children?.length > 0)
        .map((item) => [item.id, true])
    )
  );

  // Load the public pharmacy logo.
  const { data: websiteAssetsResponse } = usePublicWebsiteAssets();

  const websiteAssets = websiteAssetsResponse?.data?.assets || [];

  const logoUrl =
    websiteAssets.find((asset) => asset.key === "LOGO")?.url ||
    "/images/logo.jpg";

  const profileImageUrl = user?.profileImageUrl || null;

  // Keep the active submenu's parent expanded.
  useEffect(() => {
    const activeParent = navigation.find((item) =>
      item.children?.some((child) => child.id === activePage)
    );

    if (activeParent) {
      setExpandedMenus((previous) => ({
        ...previous,
        [activeParent.id]: true,
      }));
    }
  }, [activePage, navigation]);

  const toggleMenu = (menuId) => {
    setExpandedMenus((previous) => ({
      ...previous,
      [menuId]: !previous[menuId],
    }));
  };

  const handlePageSelect = (page) => {
    onSelectPage(page);
    onClose();
  };

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-72 flex-col overflow-hidden border-r border-gray-200 bg-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 dark:border-gray-800 dark:bg-gray-950 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-gray-200 px-5 dark:border-gray-800">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src={logoUrl}
              alt="Woyinetibeb Pharmacy"
              width={44}
              height={44}
              unoptimized
              className="h-11 w-11 shrink-0 rounded-xl object-cover"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                Woyinetibeb
              </p>

              <p className="text-[10px] font-bold tracking-[0.2em] text-green-700 dark:text-green-400">
                PHARMACY
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <div
          className="
            min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6
            [scrollbar-width:thin]
            [scrollbar-color:rgb(34_197_94/0.5)_transparent]
            [&::-webkit-scrollbar]:w-1.5
            [&::-webkit-scrollbar-track]:bg-transparent
            [&::-webkit-scrollbar-thumb]:rounded-full
            [&::-webkit-scrollbar-thumb]:bg-green-600/40
            [&::-webkit-scrollbar-thumb:hover]:bg-green-600/70
            dark:[scrollbar-color:rgb(74_222_128/0.4)_transparent]
            dark:[&::-webkit-scrollbar-thumb]:bg-green-400/30
            dark:[&::-webkit-scrollbar-thumb:hover]:bg-green-400/60
          "
        >
          <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.18em] text-gray-400 dark:text-gray-500">
            WORKSPACE
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const hasChildren = item.children?.length > 0;
              const isActive = activePage === item.id;

              const hasActiveChild = item.children?.some(
                (child) => child.id === activePage
              );

              const isExpanded = Boolean(expandedMenus[item.id]);

              if (!hasChildren) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePageSelect(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                      isActive
                        ? "bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                    }`}
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>

                    {isActive && (
                      <span className="ml-auto h-2 w-2 rounded-full bg-green-600 dark:bg-green-400" />
                    )}
                  </button>
                );
              }

              return (
                <div key={item.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleMenu(item.id)}
                    aria-expanded={isExpanded}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                      hasActiveChild || isActive
                        ? "bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                    }`}
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>

                    <ChevronDown
                      size={17}
                      className={`ml-auto shrink-0 transition-transform duration-200 ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="ml-4 space-y-1 border-l border-gray-200 pl-3 dark:border-gray-700">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;
                        const isChildActive =
                          activePage === child.id;

                        return (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() =>
                              handlePageSelect(child.id)
                            }
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                              isChildActive
                                ? "bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                : "text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                            }`}
                          >
                            <ChildIcon size={17} />
                            <span>{child.label}</span>

                            {isChildActive && (
                              <span className="ml-auto h-2 w-2 rounded-full bg-green-600 dark:bg-green-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* User and Logout */}
        <div className="shrink-0 border-t border-gray-200 p-4 dark:border-gray-800">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
              {profileImageUrl ? (
                <Image
                  src={profileImageUrl}
                  alt={`${user.username} profile`}
                  width={40}
                  height={40}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound size={19} />
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                {user.username}
              </p>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                {user.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <LogOut size={18} />
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>
    </>
  );
}
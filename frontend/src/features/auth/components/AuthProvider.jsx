
"use client";

import { useEffect, useRef } from "react";

import { useAuthStore } from "@/stores/auth.store";
import { refreshSessionRequest } from "../api/auth.api";

import LoadingState from "@/components/ui/LoadingState";
import { usePublicWebsiteAssets } from "@/features/website-assets/hooks/useWebsiteAssets";

const USER_STORAGE_KEY = "pharmacy_user";

export function AuthProvider({ children }) {
  const started = useRef(false);

  const setUser = useAuthStore((state) => state.setUser);
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const setLoading = useAuthStore((state) => state.setLoading);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const loading = useAuthStore((state) => state.loading);

  const { data: websiteAssetsResponse } = usePublicWebsiteAssets();

  const websiteAssets = websiteAssetsResponse?.data?.assets || [];

  const logoUrl =
    websiteAssets.find((asset) => asset.key === "LOGO")?.url || null;

  useEffect(() => {
    if (started.current) return;

    started.current = true;

    const restoreSession = async () => {
      setLoading(true);

      try {
        const savedUser = sessionStorage.getItem(USER_STORAGE_KEY);

        if (!savedUser) {
          clearAuth();
          return;
        }

        const parsedUser = JSON.parse(savedUser);

        const result = await refreshSessionRequest();

        setUser(parsedUser);
        setAccessToken(result.data.accessToken);
      } catch (error) {
        console.error("Session restoration failed:", error);
        clearAuth();
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, [clearAuth, setAccessToken, setLoading, setUser]);

  return (
    <>
      {loading && (
        <LoadingState
          message="Restoring your session..."
          fullPage
          logoUrl={logoUrl}
        />
      )}

      {children}
    </>
  );
}

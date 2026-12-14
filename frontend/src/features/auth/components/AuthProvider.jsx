
"use client";

import { useEffect, useRef } from "react";

import { useAuthStore } from "@/stores/auth.store";
import { refreshSessionRequest } from "../api/auth.api";

// --------------------------------------------------
// AUTH SESSION RESTORATION
// --------------------------------------------------

const USER_STORAGE_KEY = "pharmacy_user";

export function AuthProvider({ children }) {
  const started = useRef(false);

  const setUser = useAuthStore((state) => state.setUser);
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const setLoading = useAuthStore((state) => state.setLoading);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  useEffect(() => {
    if (started.current) return;

    started.current = true;

    const restoreSession = async () => {
      try {
        const savedUser = sessionStorage.getItem(USER_STORAGE_KEY);

        // No previously authenticated user.
        if (!savedUser) return;

        const parsedUser = JSON.parse(savedUser);

        // Refresh using the HTTP-only refresh-token cookie.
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

  return children;
}

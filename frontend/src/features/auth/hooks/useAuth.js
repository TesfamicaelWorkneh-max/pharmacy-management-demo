
"use client";

import { useCallback } from "react";

import { useAuthStore } from "@/stores/auth.store";
import {
  loginRequest,
  logoutRequest,
} from "../api/auth.api";

// --------------------------------------------------
// AUTHENTICATION HOOK
// --------------------------------------------------

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const loading = useAuthStore((state) => state.loading);

  const setUser = useAuthStore((state) => state.setUser);
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const updateUser = useAuthStore((state) => state.updateUser);

  // --------------------------------------------------
  // LOGIN
  // --------------------------------------------------

  const login = useCallback(
    async (username, password) => {
      const result = await loginRequest(username, password);

      const authenticatedUser = result.data.user;

      setUser(authenticatedUser);
      setAccessToken(result.data.accessToken);

      return authenticatedUser;
    },
    [setUser, setAccessToken]
  );

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  const logout = useCallback(async () => {
    try {
      if (accessToken) {
        await logoutRequest(accessToken);
      }
    } finally {
      clearAuth();
    }
  }, [accessToken, clearAuth]);

  return {
    user,
    accessToken,
    loading,
    login,
    logout,
    clearAuth,
    updateUser,
  };
}

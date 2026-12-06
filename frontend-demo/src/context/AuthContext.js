"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { apiRequest } from "@/services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const started = useRef(false);

  const saveUser = useCallback((nextUser) => {
    setUser(nextUser);

    if (nextUser) {
      sessionStorage.setItem(
        "pharmacy_user",
        JSON.stringify(nextUser)
      );
    } else {
      sessionStorage.removeItem("pharmacy_user");
    }
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    setAccessToken(null);
    sessionStorage.removeItem("pharmacy_user");
  }, []);

  // Restore the session after a page reload in this tab.
  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const restoreSession = async () => {
      try {
        const savedUser = sessionStorage.getItem("pharmacy_user");

        if (!savedUser) {
          setLoading(false);
          return;
        }

        const parsedUser = JSON.parse(savedUser);

        const result = await apiRequest("/api/auth/refresh", {
          method: "POST",
        });

        setUser(parsedUser);
        setAccessToken(result.data.accessToken);
      } catch {
        clearAuth();
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, [clearAuth]);

  const login = async (username, password) => {
    const result = await apiRequest("/api/auth/login", {
      method: "POST",
      body: { username, password },
    });

    saveUser(result.data.user);
    setAccessToken(result.data.accessToken);

    return result.data.user;
  };

  const logout = async () => {
    try {
      if (accessToken) {
        await apiRequest("/api/auth/logout", {
          method: "POST",
          token: accessToken,
        });
      }
    } finally {
      clearAuth();
    }
  };

  const updateUser = (updatedUser) => {
    saveUser({
      ...user,
      ...updatedUser,
    });
  };

  const value = {
    user,
    accessToken,
    loading,
    login,
    logout,
    clearAuth,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
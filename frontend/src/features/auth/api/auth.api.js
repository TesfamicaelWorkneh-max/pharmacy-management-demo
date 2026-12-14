
import { apiRequest } from "@/services/api";

// --------------------------------------------------
// AUTHENTICATION API
// --------------------------------------------------

export const loginRequest = async (username, password) => {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: { username, password },
    token: null,
  });
};

export const logoutRequest = async (accessToken) => {
  return apiRequest("/api/auth/logout", {
    method: "POST",
    token: accessToken,
  });
};

export const refreshSessionRequest = async () => {
  return apiRequest("/api/auth/refresh", {
    method: "POST",
    token: null,
  });
};

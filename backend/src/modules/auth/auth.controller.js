import * as authService from "./auth.service.js";
import { refreshCookieOptions } from "../../config/cookieOptions.js";
export const login = async (req, res) => {
  const { username, password } = req.body;
  const result = await authService.loginUser(username, password);
  res.cookie(
    "refreshToken",
    result.refreshToken,
    refreshCookieOptions
  );
  return res.status(200).json({
    status: "success",
    message: "Login successful",
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
};

export const refresh = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  const result = await authService.refreshUserSession(refreshToken);

  res.cookie(
    "refreshToken",
    result.refreshToken,
    refreshCookieOptions
  );

  return res.status(200).json({
    status: "success",
    message: "Token refreshed successfully",
    data: {
      accessToken: result.accessToken,
    },
  });
};

export const logout = async (req, res) => {
  await authService.logoutUser(req.user.sessionId);

  res.clearCookie("refreshToken", {
    httpOnly: refreshCookieOptions.httpOnly,
    secure: refreshCookieOptions.secure,
    sameSite: refreshCookieOptions.sameSite,
    path: refreshCookieOptions.path,
  });

  return res.status(200).json({
    status: "success",
    message: "Logout successful",
  });
};

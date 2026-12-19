import * as authRepository from "./auth.repository.js";
import bcrypt from "bcrypt";
import { prisma } from "../../config/database.js";
import { createHash } from "../../utils/createHash.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../../utils/generateToken.js";

import AppError from "../../utils/appError.js";

const REFRESH_TOKEN_LIFETIME = 7 * 24 * 60 * 60 * 1000;


export const loginUser = async (username, password) => {
  const user = await authRepository.findUserByUsername(username);

  if (!user || !user.isActive) {
    throw new AppError("Invalid username or password", 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    throw new AppError("Invalid username or password", 401);
  }

  const refreshToken = generateRefreshToken();
  const refreshTokenHash = createHash(refreshToken);

  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_LIFETIME
  );

  const result = await prisma.$transaction(async (tx) => {
    const session = await authRepository.createSession(
      {
        userId: user.id,
        refreshTokenHash,
        expiresAt,
      },
      tx
    );

    const accessToken = generateAccessToken(user, session.id);

    return {
      accessToken,
      refreshToken,
    };
  });

  return {
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      profileImageUrl: user.profileImageUrl,
      profileImageFileId: user.profileImageFileId,
    },
    ...result,
  };
};


export const refreshUserSession = async (refreshToken) => {
  if (!refreshToken) {
    throw new AppError("Refresh token is required", 401);
  }

  const oldHash = createHash(refreshToken);

  const session =
    await authRepository.findSessionByRefreshTokenHash(oldHash);

  if (!session || session.revokedAt) {
    throw new AppError("Invalid refresh token", 401);
  }

  if (session.expiresAt <= new Date()) {
    throw new AppError("Session has expired", 401);
  }

  if (!session.user.isActive) {
    throw new AppError("Account is inactive", 403);
  }

  const newRefreshToken = generateRefreshToken();
  const newHash = createHash(newRefreshToken);

  const newExpiresAt = new Date(
    Date.now() + REFRESH_TOKEN_LIFETIME
  );

  // Prepare the access token before changing the database.
  const newAccessToken = generateAccessToken(
    session.user,
    session.id
  );
  const updated = await authRepository.rotateRefreshToken({
    sessionId: session.id,
    oldHash,
    newHash,
    expiresAt: newExpiresAt,
  });

  if (updated.count !== 1) {
    throw new AppError(
      "Refresh token is no longer valid. Please log in again.",
      401
    );
  }
  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};
export const logoutUser = async (sessionId) => {
  const result = await authRepository.revokeSession(sessionId);

  if (result.count === 0) {
    throw new AppError("Session is already revoked or unavailable", 401);
  }

  return true;
};

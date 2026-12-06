import { prisma } from "../../config/database.js";

// Find an employee by normalized username.
export const findUserByUsername = async (username, db = prisma) => {
  return db.user.findUnique({
    where: { username },
  });
};

// Create a session. Accepts either Prisma or a transaction client.
export const createSession = async (
  { userId, refreshTokenHash, expiresAt },
  db = prisma,
) => {
  return db.session.create({
    data: {
      userId,
      refreshTokenHash,
      expiresAt,
    },
  });
};

// Find a session using the access token's session ID.

export const findSessionById = async (sessionId, db = prisma) => {
  return db.session.findUnique({
    where: { id: sessionId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          role: true,
          isActive: true,
        },
      },
    },
  });
};

// Find a session using the hashed refresh token.

export const findSessionByRefreshTokenHash = async (
  refreshTokenHash,
  db = prisma,
) => {
  return db.session.findUnique({
    where: { refreshTokenHash },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          role: true,
          isActive: true,
        },
      },
    },
  });
};

// Revoke a session only if it is not already revoked.
export const revokeSession = async (sessionId, db = prisma) => {
  return db.session.updateMany({
    where: {
      id: sessionId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

// Atomically replace the current refresh-token hash.
// Only one concurrent request using the old token can succeed.
export const rotateRefreshToken = async (
  { sessionId, oldHash, newHash, expiresAt },
  db = prisma,
) => {
  return db.session.updateMany({
    where: {
      id: sessionId,
      refreshTokenHash: oldHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: {
      refreshTokenHash: newHash,
      expiresAt,
    },
  });
};

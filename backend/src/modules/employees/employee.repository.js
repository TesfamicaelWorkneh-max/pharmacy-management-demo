
import { prisma } from "../../config/database.js";

// Create an employee account.
export const createEmployee = async (employeeData, db = prisma) => {
  return db.user.create({
    data: employeeData,
    select: {
      id: true,
      username: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
};

// Retrieve all employee accounts.
export const findAllEmployees = async (db = prisma) => {
  return db.user.findMany({
    where: {
      role: {
        in: ["CASHIER", "SELLER"],
      },
    },
    select: {
      id: true,
      username: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

// Find an employee by ID.
export const findEmployeeById = async (employeeId, db = prisma) => {
  return db.user.findFirst({
    where: {
      id: employeeId,
      role: {
        in: ["CASHIER", "SELLER"],
      },
    },
    select: {
      id: true,
      username: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
};

// Deactivate an active employee.
export const deactivateEmployee = async (employeeId, db = prisma) => {
  return db.user.updateMany({
    where: {
      id: employeeId,
      role: {
        in: ["CASHIER", "SELLER"],
      },
      isActive: true,
    },
    data: {
      isActive: false,
    },
  });
};

// Revoke all active sessions belonging to an employee.
export const revokeEmployeeSessions = async (employeeId, db = prisma) => {
  return db.session.updateMany({
    where: {
      userId: employeeId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

export const findUserCredentialsById = async (userId, db = prisma) => {
  return db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      passwordHash: true,
      isActive: true,
    },
  });
};

// Update password only if the stored hash has not changed.
export const updatePassword = async (
  { userId, oldPasswordHash, newPasswordHash },
  db = prisma
) => {
  return db.user.updateMany({
    where: {
      id: userId,
      passwordHash: oldPasswordHash,
      isActive: true,
    },
    data: {
      passwordHash: newPasswordHash,
    },
  });
};

// Revoke every active session belonging to the user.
export const revokeAllUserSessions = async (userId, db = prisma) => {
  return db.session.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};


export const updateUsername = async (
  userId,
  username,
  db = prisma
) => {
  return db.user.updateMany({
    where: {
      id: userId,
      isActive: true,
    },
    data: {
      username,
    },
  });
};

export const updateEmployeeUsername = async (
  employeeId,
  username,
  db = prisma
) => {
  return db.user.updateMany({
    where: {
      id: employeeId,
      role: {
        in: ["CASHIER", "SELLER"],
      },
      isActive: true,
    },
    data: {
      username,
    },
  });
};

export const findEmployeeCredentialsById = async (
  employeeId,
  db = prisma
) => {
  return db.user.findFirst({
    where: {
      id: employeeId,
      role: {
        in: ["CASHIER", "SELLER"],
      },
    },
    select: {
      id: true,
      username: true,
      role: true,
      passwordHash: true,
    },
  });
};

export const resetEmployeePassword = async (
  { employeeId, oldPasswordHash, newPasswordHash },
  db = prisma
) => {
  return db.user.updateMany({
    where: {
      id: employeeId,
      role: {
        in: ["CASHIER", "SELLER"],
      },
      passwordHash: oldPasswordHash,
    },
    data: {
      passwordHash: newPasswordHash,
    },
  });
};

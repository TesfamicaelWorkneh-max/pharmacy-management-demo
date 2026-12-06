
import bcrypt from "bcrypt";
import { prisma } from "../../config/database.js";
import * as employeeRepository from "./employee.repository.js";
import AppError from "../../utils/appError.js";

const SALT_ROUNDS = 12;

const EMPLOYEE_ROLES = ["CASHIER", "SELLER"];

// Create a new employee account.
export const createEmployee = async ({ username, password, role }) => {

  if (!EMPLOYEE_ROLES.includes(role)) {
    throw new AppError("Invalid employee role", 400);
  }

  // Hash the password before storing it.
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const employee = await employeeRepository.createEmployee({
      username,
      passwordHash,
      role,
    });

    return employee;
  } catch (error) {
    // Handle the database unique-username constraint.
    if (error.code === "P2002") {
      throw new AppError("Username already exists", 409);
    }

    throw error;
  }
};

// Retrieve all employee accounts.
export const getAllEmployees = async () => {
  return employeeRepository.findAllEmployees();
};

// Deactivate an employee and revoke all their sessions.
export const deactivateEmployee = async (employeeId) => {
  return prisma.$transaction(async (tx) => {
    // First, verify that the employee exists.
    const employee = await employeeRepository.findEmployeeById(
      employeeId,
      tx
    );

    if (!employee) {
      throw new AppError("Employee not found", 404);
    }

    if (!employee.isActive) {
      throw new AppError("Employee is already inactive", 409);
    }

    // Deactivate the employee.
    const deactivation = await employeeRepository.deactivateEmployee(
      employeeId,
      tx
    );

    if (deactivation.count !== 1) {
      throw new AppError(
        "Employee could not be deactivated. Please try again.",
        409
      );
    }

    // Revoke every active session belonging to this employee.
    const revocation = await employeeRepository.revokeEmployeeSessions(
      employeeId,
      tx
    );

    return {
      employee: {
        id: employee.id,
        username: employee.username,
        role: employee.role,
        isActive: false,
      },
      revokedSessions: revocation.count,
    };
  });
};

export const changeOwnPassword = async (
  userId,
  { currentPassword, newPassword }
) => {
  // Retrieve the user's current password hash.
  const user = await employeeRepository.findUserCredentialsById(userId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!user.isActive) {
    throw new AppError("Account is inactive", 403);
  }

  // Verify the current password.
  const isPasswordCorrect = await bcrypt.compare(
    currentPassword,
    user.passwordHash
  );

  if (!isPasswordCorrect) {
    throw new AppError("Current password is incorrect", 401);
  }

  // Hash the new password.
  const newPasswordHash = await bcrypt.hash(
    newPassword,
    SALT_ROUNDS
  );

  // Update password and revoke sessions atomically.
  return prisma.$transaction(async (tx) => {
    const updated = await employeeRepository.updatePassword(
      {
        userId,
        oldPasswordHash: user.passwordHash,
        newPasswordHash,
      },
      tx
    );

    if (updated.count !== 1) {
      throw new AppError(
        "Password could not be changed. Please try again.",
        409
      );
    }

    const revoked = await employeeRepository.revokeAllUserSessions(
      userId,
      tx
    );

    return {
      message: "Password changed successfully. Please log in again.",
      revokedSessions: revoked.count,
    };
  });
};

const handleUsernameUpdateError = (error) => {
  if (error.code === "P2002") {
    throw new AppError("Username already exists", 409);
  }

  throw error;
};

// Employee updates their own username.
export const updateOwnUsername = async (userId, username) => {
  try {
    const result = await employeeRepository.updateUsername(
      userId,
      username
    );

    if (result.count !== 1) {
      throw new AppError("Account not found or inactive", 404);
    }

    return {
      username,
    };
  } catch (error) {
    handleUsernameUpdateError(error);
  }
};

// Manager updates a cashier's or seller's username.
export const updateEmployeeUsername = async (employeeId, username) => {
  try {
    const employee = await employeeRepository.findEmployeeById(
      employeeId
    );

    if (!employee) {
      throw new AppError("Employee not found", 404);
    }

    if (!employee.isActive) {
      throw new AppError("Employee account is inactive", 409);
    }

    const result = await employeeRepository.updateEmployeeUsername(
      employeeId,
      username
    );

    if (result.count !== 1) {
      throw new AppError(
        "Employee username could not be updated. Please try again.",
        409
      );
    }

    return {
      id: employee.id,
      username,
      role: employee.role,
    };
  } catch (error) {
    handleUsernameUpdateError(error);
  }
};

export const resetEmployeePassword = async (
  employeeId,
  newPassword
) => {
  // Find the employee, including inactive accounts.
  const employee =
    await employeeRepository.findEmployeeCredentialsById(
      employeeId
    );

  if (!employee) {
    throw new AppError("Employee not found", 404);
  }

  // Hash the new password.
  const newPasswordHash = await bcrypt.hash(
    newPassword,
    SALT_ROUNDS
  );

  // Update the password and revoke sessions atomically.
  return prisma.$transaction(async (tx) => {
    const updated = await employeeRepository.resetEmployeePassword(
      {
        employeeId,
        oldPasswordHash: employee.passwordHash,
        newPasswordHash,
      },
      tx
    );

    if (updated.count !== 1) {
      throw new AppError(
        "Password reset failed. Please try again.",
        409
      );
    }

    const revoked =
      await employeeRepository.revokeAllUserSessions(
        employeeId,
        tx
      );

    return {
      employee: {
        id: employee.id,
        username: employee.username,
        role: employee.role,
      },
      revokedSessions: revoked.count,
    };
  });
};

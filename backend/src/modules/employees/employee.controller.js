
import * as employeeService from "./employee.service.js";

// Create an employee account.
export const createEmployee = async (req, res, next) => {
  try {
    const employee = await employeeService.createEmployee(req.body);

    res.status(201).json({
      status: "success",
      message: "Employee account created successfully",
      data: {
        employee,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get all employee accounts.
export const getAllEmployees = async (req, res, next) => {
  try {
    const employees = await employeeService.getAllEmployees();

    res.status(200).json({
      status: "success",
      results: employees.length,
      data: {
        employees,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Deactivate an employee account.
export const deactivateEmployee = async (req, res, next) => {
  try {
    const result = await employeeService.deactivateEmployee(
      req.params.id
    );

    res.status(200).json({
      status: "success",
      message: "Employee deactivated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const changeOwnPassword = async (req, res, next) => {
  try {
    const result = await employeeService.changeOwnPassword(
      req.user.id,
      req.body
    );

    res.status(200).json({
      status: "success",
      message: result.message,
      data: {
        revokedSessions: result.revokedSessions,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateOwnUsername = async (req, res, next) => {
  try {
    const result = await employeeService.updateOwnUsername(
      req.user.id,
      req.body.username
    );

    res.status(200).json({
      status: "success",
      message: "Username updated successfully",
      data: {
        employee: result,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateEmployeeUsername = async (req, res, next) => {
  try {
    const result = await employeeService.updateEmployeeUsername(
      req.params.id,
      req.body.username
    );

    res.status(200).json({
      status: "success",
      message: "Employee username updated successfully",
      data: {
        employee: result,
      },
    });
  } catch (error) {
    next(error);
  }
};


export const resetEmployeePassword = async (req, res, next) => {
  try {
    const result = await employeeService.resetEmployeePassword(
      req.params.id,
      req.body.newPassword
    );

    res.status(200).json({
      status: "success",
      message: "Employee password reset successfully. They must log in again.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


import { apiRequest } from "@/services/api";

export const getEmployees = async () => {
  const result = await apiRequest("/api/employees");
  return result.data.employees;
};

export const createEmployee = async (data) => {
  const result = await apiRequest("/api/employees", {
    method: "POST",
    body: data,
  });

  return result.data.employee;
};

export const updateEmployeeUsername = async (id, username) => {
  const result = await apiRequest(`/api/employees/${id}/username`, {
    method: "PATCH",
    body: { username },
  });

  return result.data.employee;
};

export const resetEmployeePassword = async (id, newPassword) => {
  return apiRequest(`/api/employees/${id}/password`, {
    method: "PATCH",
    body: { newPassword },
  });
};

export const deactivateEmployee = async (id) => {
  return apiRequest(`/api/employees/${id}/deactivate`, {
    method: "PATCH",
  });
};


export const updateMyUsername = async (username) => {
  const result = await apiRequest("/api/employees/me/username", {
    method: "PATCH",
    body: { username },
  });

  return result.data.employee;
};

export const changeMyPassword = async (passwordData) => {
  return apiRequest("/api/employees/me/password", {
    method: "PATCH",
    body: passwordData,
  });
};
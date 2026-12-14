
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import * as employeeApi from "../api/employees.api";

export const employeeKeys = {
  all: ["employees"],
};

export function useEmployees() {
  return useQuery({
    queryKey: employeeKeys.all,
    queryFn: employeeApi.getEmployees,
  });
}

export function useEmployeeMutations() {
  const queryClient = useQueryClient();

  const invalidateEmployees = () =>
    queryClient.invalidateQueries({
      queryKey: employeeKeys.all,
    });

  const create = useMutation({
    mutationFn: employeeApi.createEmployee,
    onSuccess: invalidateEmployees,
  });

  const updateUsername = useMutation({
    mutationFn: ({ id, username }) =>
      employeeApi.updateEmployeeUsername(id, username),
    onSuccess: invalidateEmployees,
  });

  const resetPassword = useMutation({
    mutationFn: ({ id, newPassword }) =>
      employeeApi.resetEmployeePassword(id, newPassword),
  });

  const deactivate = useMutation({
    mutationFn: employeeApi.deactivateEmployee,
    onSuccess: invalidateEmployees,
  });

  return {
    create,
    updateUsername,
    resetPassword,
    deactivate,
  };
}
export function useAccountMutations() {
  const updateUsername = useMutation({
    mutationFn: employeeApi.updateMyUsername,
  });

  const changePassword = useMutation({
    mutationFn: employeeApi.changeMyPassword,
  });

  return {
    updateUsername,
    changePassword,
  };
}
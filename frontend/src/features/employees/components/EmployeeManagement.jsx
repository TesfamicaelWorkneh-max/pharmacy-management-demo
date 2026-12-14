
"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

import EmployeeHeader from "./EmployeeHeader";
import EmployeeStats from "./EmployeeStats";
import EmployeeTable from "./EmployeeTable";
import EmployeeModal from "./EmployeeModal";
import EmployeeForm from "./EmployeeForm";
import EmployeeActions from "./EmployeeActions";

import ConfirmDialog from "@/components/ui/ConfirmDialog";

import {
  useEmployees,
  useEmployeeMutations,
} from "../hooks/useEmployees";

import { getEmployeeStats } from "../utils/employee.utils";

export default function EmployeeManagement() {
  const [activeMode, setActiveMode] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const {
    data: employees = [],
    isLoading,
    isFetching,
    error: queryError,
    refetch,
  } = useEmployees();

  const {
    create,
    updateUsername,
    resetPassword,
    deactivate,
  } = useEmployeeMutations();

  const closeModal = () => {
    setActiveMode(null);
    setSelectedEmployee(null);

    create.reset();
    updateUsername.reset();
    resetPassword.reset();
    deactivate.reset();
  };

  const openModal = (mode, employee = null) => {
    create.reset();
    updateUsername.reset();
    resetPassword.reset();
    deactivate.reset();

    setSelectedEmployee(employee);
    setActiveMode(mode);
  };

  const handleSubmit = async (payload) => {
    try {
      switch (activeMode) {
        case "create": {
          await create.mutateAsync(payload);
          toast.success("Employee account created successfully.");
          break;
        }

        case "edit-username": {
          await updateUsername.mutateAsync({
            id: selectedEmployee.id,
            username: payload.username,
          });

          toast.success("Employee username updated successfully.");
          break;
        }

        case "reset-password": {
          await resetPassword.mutateAsync({
            id: selectedEmployee.id,
            newPassword: payload.newPassword,
          });

          toast.success(
            `Password reset for ${selectedEmployee.username}. They must sign in again.`
          );
          break;
        }

        case "deactivate": {
          await deactivate.mutateAsync(selectedEmployee.id);

          toast.success(
            `${selectedEmployee.username} has been deactivated.`
          );
          break;
        }

        default:
          return;
      }

      closeModal();
    } catch {
      // The relevant mutation error is displayed in the dialog.
    }
  };

  const currentMutation = {
    create,
    "edit-username": updateUsername,
    "reset-password": resetPassword,
    deactivate,
  }[activeMode];

  const modalConfig = {
    create: {
      title: "Create employee account",
      description: "Add a new cashier or seller to the pharmacy.",
    },
    "edit-username": {
      title: "Update employee username",
      description: "Change the username used by this employee to sign in.",
    },
    "reset-password": {
      title: "Reset employee password",
      description: "Set a new password for this employee account.",
    },
  };

  const stats = getEmployeeStats(employees);

  const isFormModalOpen = [
    "create",
    "edit-username",
    "reset-password",
  ].includes(activeMode);

  return (
    <section className="space-y-6">
      <EmployeeHeader onCreate={() => openModal("create")} />

      <EmployeeStats stats={stats} />

      {queryError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/50 dark:bg-red-950/30"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />

            <div>
              <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                Could not load employee accounts
              </p>

              <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                {queryError.message || "Please try again."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
          >
            {isFetching ? "Retrying..." : "Try again"}
          </button>
        </div>
      )}

      <EmployeeTable
        employees={employees}
        isLoading={isLoading}
        isFetching={isFetching}
        onEditUsername={(employee) =>
          openModal("edit-username", employee)
        }
        onResetPassword={(employee) =>
          openModal("reset-password", employee)
        }
        onDeactivate={(employee) =>
          openModal("deactivate", employee)
        }
      />

      {/* Create, edit username and reset password */}
      <EmployeeModal
        open={isFormModalOpen}
        onOpenChange={(open) => {
          if (!open && !currentMutation?.isPending) {
            closeModal();
          }
        }}
        title={modalConfig[activeMode]?.title}
        description={modalConfig[activeMode]?.description}
      >
        {activeMode === "create" && (
          <EmployeeForm
            mode="create"
            onSubmit={handleSubmit}
            onCancel={closeModal}
            isPending={create.isPending}
            error={create.error?.message}
          />
        )}

        {activeMode === "edit-username" && (
          <EmployeeForm
            mode="edit"
            employee={selectedEmployee}
            onSubmit={handleSubmit}
            onCancel={closeModal}
            isPending={updateUsername.isPending}
            error={updateUsername.error?.message}
          />
        )}

        {activeMode === "reset-password" && (
          <EmployeeActions
            mode="reset-password"
            employee={selectedEmployee}
            onSubmit={handleSubmit}
            onCancel={closeModal}
            isPending={resetPassword.isPending}
            error={resetPassword.error?.message}
          />
        )}
      </EmployeeModal>

      {/* Employee deactivation confirmation */}
      <ConfirmDialog
        open={activeMode === "deactivate"}
        onOpenChange={(open) => {
          if (!open && !deactivate.isPending) {
            closeModal();
          }
        }}
        title="Deactivate employee?"
        description="This employee will no longer be able to sign in to the pharmacy system."
        confirmText="Deactivate employee"
        cancelText="Keep employee active"
        onConfirm={handleSubmit}
        isPending={deactivate.isPending}
        variant="danger"
      >
        Are you sure you want to deactivate{" "}
        <strong className="font-semibold text-gray-900 dark:text-white">
          {selectedEmployee?.username}
        </strong>
        ? This action can affect their access to ongoing pharmacy operations.
      </ConfirmDialog>
    </section>
  );
}

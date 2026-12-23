
"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, UserPlus, Save } from "lucide-react";

import Select from "@/components/ui/Select";
import { EMPLOYEE_ROLES } from "../utils/employee.utils";

export default function EmployeeForm({
  mode = "create",
  employee = null,
  onSubmit,
  onCancel,
  isPending = false,
  error = "",
}) {
  const [username, setUsername] = useState(employee?.username ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("CASHIER");

  useEffect(() => {
    setUsername(employee?.username ?? "");
    setPassword("");
    setRole("CASHIER");
  }, [employee, mode]);

  const isCreate = mode === "create";

  const roleOptions = EMPLOYEE_ROLES.map((item) => ({
    value: item.value,
    label: item.label,
  }));

  const selectedRole =
    roleOptions.find((option) => option.value === role) || null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = isCreate
      ? {
          username: username.trim().toLowerCase(),
          password,
          role,
        }
      : {
          username: username.trim().toLowerCase(),
        };

    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* USERNAME */}

      <div>
        <label
          htmlFor="employee-username"
          className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Username
        </label>

        <input
          id="employee-username"
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          minLength={3}
          maxLength={30}
          autoComplete="username"
          required
          placeholder="Enter username"
          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/15 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
        />
      </div>

      {/* CREATE-ONLY FIELDS */}

      {isCreate && (
        <>
          {/* PASSWORD */}

          <div>
            <label
              htmlFor="employee-password"
              className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Temporary password
            </label>

            <input
              id="employee-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/15 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>

          {/* ROLE */}

          <Select
            label="Employee role"
            options={roleOptions}
            value={selectedRole}
            onChange={(option) => setRole(option?.value || "CASHIER")}
            placeholder="Select employee role..."
            isSearchable={false}
            isClearable={false}
          />
        </>
      )}

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* ACTIONS */}

      <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end dark:border-gray-800">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : isCreate ? (
            <UserPlus size={17} />
          ) : (
            <Save size={17} />
          )}

          {isPending
            ? "Saving..."
            : isCreate
              ? "Create account"
              : "Save username"}
        </button>
      </div>
    </form>
  );
}

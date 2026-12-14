
"use client";

import { useEffect, useState } from "react";
import {
  KeyRound,
  LoaderCircle,
  Eye,
  EyeOff,
} from "lucide-react";

function ActionError({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
    >
      {message}
    </div>
  );
}

export default function EmployeeActions({
  mode,
  employee,
  onSubmit,
  onCancel,
  isPending = false,
  error = "",
}) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setPassword("");
    setShowPassword(false);
  }, [employee, mode]);

  if (!employee || mode !== "reset-password") return null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!password.trim()) return;

    await onSubmit({ newPassword: password });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
        <div className="rounded-lg bg-green-100 p-2 text-green-700 dark:bg-green-950 dark:text-green-400">
          <KeyRound size={19} />
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            Reset password for {employee.username}
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            The employee will need to sign in again using the new password.
          </p>
        </div>
      </div>

      <div>
        <label
          htmlFor="employee-new-password"
          className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          New password
        </label>

        <div className="relative">
          <input
            id="employee-new-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
            disabled={isPending}
            placeholder="Enter a new password"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
          />

          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            disabled={isPending}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 disabled:opacity-50 dark:hover:text-white"
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>

        <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
          Use at least 8 characters.
        </p>
      </div>

      <ActionError message={error} />

      <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end dark:border-gray-800">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isPending || !password.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <KeyRound size={17} />
          )}

          {isPending ? "Processing..." : "Reset password"}
        </button>
      </div>
    </form>
  );
}

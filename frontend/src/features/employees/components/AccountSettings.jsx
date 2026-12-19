
"use client";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  UserRound,
  KeyRound,
  X,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAccountMutations } from "../hooks/useEmployees";

import WebsiteImageSettings, {
  ManagerProfileImageSettings,
} from "./WebsiteImageSettings";

// --------------------------------------------------
// REUSABLE ACCOUNT MODAL
// --------------------------------------------------

function AccountModal({
  open,
  onOpenChange,
  title,
  description,
  children,
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />

        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl outline-none dark:border-gray-700 dark:bg-[#192720]">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-white">
                {title}
              </Dialog.Title>

              <Dialog.Description className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {description}
              </Dialog.Description>
            </div>

            <Dialog.Close
              aria-label="Close"
              className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <X size={19} />
            </Dialog.Close>
          </div>

          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// --------------------------------------------------
// ACCOUNT ACTION CARD
// --------------------------------------------------

function AccountCard({
  icon: Icon,
  title,
  description,
  buttonLabel,
  onClick,
}) {
  return (
    <div className="flex flex-col justify-between gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-gray-700 dark:bg-[#192720] sm:flex-row sm:items-center">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ed] text-[#176b48] dark:bg-[#193c2c] dark:text-[#48a879]">
          <Icon size={21} />
        </div>

        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>

          <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClick}
        className="shrink-0 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-[#176b48] hover:bg-[#e8f3ed] hover:text-[#176b48] dark:border-gray-600 dark:text-gray-200 dark:hover:border-[#48a879] dark:hover:bg-[#193c2c] dark:hover:text-[#48a879]"
      >
        {buttonLabel}
      </button>
    </div>
  );
}

// --------------------------------------------------
// FORM FIELD
// --------------------------------------------------

function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  rightElement,
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>

      <div className="relative">
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#176b48] focus:ring-2 focus:ring-[#176b48]/10 dark:border-gray-600 dark:bg-[#101b16] dark:text-white dark:focus:border-[#48a879]"
        />

        {rightElement}
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function AccountSettings() {
  const { user, updateUser, clearAuth } = useAuth();

  const {
    updateUsername,
    changePassword,
  } = useAccountMutations();

  const [activeModal, setActiveModal] = useState(null);

  const [username, setUsername] = useState(user?.username ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Keep username synchronized with authenticated user.
  useEffect(() => {
    setUsername(user?.username ?? "");
  }, [user?.username]);

  const isPending =
    updateUsername.isPending || changePassword.isPending;

  // --------------------------------------------------
  // MODAL MANAGEMENT
  // --------------------------------------------------

  const closeModal = () => {
    if (isPending) return;

    setActiveModal(null);

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);

    updateUsername.reset();
    changePassword.reset();
  };

  // --------------------------------------------------
  // UPDATE USERNAME
  // --------------------------------------------------

  const handleUsernameSubmit = async (event) => {
    event.preventDefault();

    const normalizedUsername = username.trim().toLowerCase();

    if (normalizedUsername.length < 3) {
      toast.error("Username must contain at least 3 characters.");
      return;
    }

    if (normalizedUsername.length > 30) {
      toast.error("Username cannot exceed 30 characters.");
      return;
    }

    if (normalizedUsername === user?.username) {
      toast.error(
        "Your new username is the same as your current username."
      );
      return;
    }

    try {
      const employee = await updateUsername.mutateAsync(
        normalizedUsername
      );

      updateUser(employee);

      setActiveModal(null);
      toast.success("Username updated successfully.");
    } catch (error) {
      toast.error(error.message || "Could not update username.");
    }
  };

  // --------------------------------------------------
  // CHANGE PASSWORD
  // --------------------------------------------------

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      toast.error(
        "Password must contain between 8 and 72 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      toast.error("Your new password must be different.");
      return;
    }

    try {
      await changePassword.mutateAsync({
        currentPassword,
        newPassword,
      });

      toast.success(
        "Password changed successfully. Please sign in again."
      );

      // Backend revokes all active sessions.
      clearAuth();
      window.location.replace("/login");
    } catch (error) {
      toast.error(error.message || "Could not change password.");
    }
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f3ed] text-[#176b48] dark:bg-[#193c2c] dark:text-[#48a879]">
          <ShieldCheck size={22} />
        </div>

        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Account Settings
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your personal account information and security.
          </p>
        </div>
      </div>

      {/* Account Information */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#192720]">
        <div className="mb-5 flex items-center gap-2">
          <UserRound
            size={18}
            className="text-[#176b48] dark:text-[#48a879]"
          />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Account Information
          </h3>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Username
            </p>

            <p className="mt-2 font-medium text-gray-900 dark:text-white">
              {user?.username || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Account Role
            </p>

            <p className="mt-2 font-medium text-gray-900 dark:text-white">
              {user?.role
                ? user.role.charAt(0) +
                  user.role.slice(1).toLowerCase()
                : "—"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Account Status
            </p>

            <div className="mt-2 flex items-center gap-2 text-sm font-medium text-[#176b48] dark:text-[#48a879]">
              <CheckCircle2 size={16} />
              Active
            </div>
          </div>
        </div>
      </div>

      {/* Manager-only image settings */}
      {user?.role === "MANAGER" && (
        <>
          <ManagerProfileImageSettings user={user} />
          <WebsiteImageSettings />
        </>
      )}

      {/* Account Actions */}
      <div className="space-y-4">
        <AccountCard
          icon={UserRound}
          title="Change Username"
          description="Update the username you use to sign in to the pharmacy system."
          buttonLabel="Change username"
          onClick={() => {
            updateUsername.reset();
            setUsername(user?.username ?? "");
            setActiveModal("username");
          }}
        />

        <AccountCard
          icon={KeyRound}
          title="Change Password"
          description="Update your password to keep your account secure."
          buttonLabel="Change password"
          onClick={() => {
            changePassword.reset();
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setActiveModal("password");
          }}
        />
      </div>

      {/* Username Modal */}
      <AccountModal
        open={activeModal === "username"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
        title="Change Username"
        description="Enter the new username you want to use."
      >
        <form onSubmit={handleUsernameSubmit} className="space-y-5">
          <FormField
            label="New Username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Enter new username"
            autoComplete="username"
          />

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeModal}
              disabled={updateUsername.isPending}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={updateUsername.isPending}
              className="flex items-center gap-2 rounded-xl bg-[#176b48] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#104b35] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {updateUsername.isPending && (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              )}

              {updateUsername.isPending
                ? "Updating..."
                : "Save changes"}
            </button>
          </div>
        </form>
      </AccountModal>

      {/* Password Modal */}
      <AccountModal
        open={activeModal === "password"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
        title="Change Password"
        description="Verify your current password and choose a new one."
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <FormField
            label="Current Password"
            value={currentPassword}
            onChange={(event) =>
              setCurrentPassword(event.target.value)
            }
            placeholder="Enter current password"
            type={showCurrentPassword ? "text" : "password"}
            autoComplete="current-password"
            rightElement={
              <button
                type="button"
                onClick={() =>
                  setShowCurrentPassword((value) => !value)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                aria-label="Toggle current password visibility"
              >
                {showCurrentPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            }
          />

          <FormField
            label="New Password"
            value={newPassword}
            onChange={(event) =>
              setNewPassword(event.target.value)
            }
            placeholder="Enter new password"
            type={showNewPassword ? "text" : "password"}
            autoComplete="new-password"
            rightElement={
              <button
                type="button"
                onClick={() =>
                  setShowNewPassword((value) => !value)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                aria-label="Toggle new password visibility"
              >
                {showNewPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            }
          />

          <FormField
            label="Confirm New Password"
            value={confirmPassword}
            onChange={(event) =>
              setConfirmPassword(event.target.value)
            }
            placeholder="Confirm new password"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            rightElement={
              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((value) => !value)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                aria-label="Toggle password confirmation visibility"
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            }
          />

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Your new password must contain at least 8 characters.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeModal}
              disabled={changePassword.isPending}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={changePassword.isPending}
              className="flex items-center gap-2 rounded-xl bg-[#176b48] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#104b35] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {changePassword.isPending && (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              )}

              {changePassword.isPending
                ? "Updating..."
                : "Update password"}
            </button>
          </div>
        </form>
      </AccountModal>
    </section>
  );
}

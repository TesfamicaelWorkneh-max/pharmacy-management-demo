"use client";

import { useState } from "react";
import { KeyRound, UserRound } from "lucide-react";

import { apiRequest } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

export default function AccountSettings() {
  const { user, accessToken, updateUser, clearAuth } = useAuth();

  const [username, setUsername] = useState(user.username);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [usernameMessage, setUsernameMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const updateUsername = async (event) => {
    event.preventDefault();
    setError("");
    setUsernameMessage("");
    setBusy(true);

    try {
      const result = await apiRequest("/api/employees/me/username", {
        method: "PATCH",
        token: accessToken,
        body: { username: username.trim().toLowerCase() },
      });

      updateUser(result.data.employee);
      setUsernameMessage(result.message || "Username updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError("");
    setPasswordMessage("");
    setBusy(true);

    try {
      const result = await apiRequest("/api/employees/me/password", {
        method: "PATCH",
        token: accessToken,
        body: {
          currentPassword,
          newPassword,
        },
      });

      setPasswordMessage(result.message || "Password changed.");
      setCurrentPassword("");
      setNewPassword("");

      // The backend revoked every session, including this one.
      clearAuth();
      window.location.replace("/login");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="content-section">
      <div className="section-heading">
        <span className="eyebrow">PERSONAL ACCOUNT</span>
        <h2>Account settings</h2>
        <p>Manage your login credentials and personal account.</p>
      </div>

      <div className="settings-grid">
        <form className="panel form-stack" onSubmit={updateUsername}>
          <div className="panel-heading">
            <div className="panel-icon">
              <UserRound size={20} />
            </div>
            <div>
              <h3>Update username</h3>
              <p>Change the username you use to sign in.</p>
            </div>
          </div>

          <label className="field-label">
            New username
            <input
              className="standard-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={30}
              required
            />
          </label>

          <button className="primary-button" disabled={busy}>
            {busy ? "Saving..." : "Update username"}
          </button>

          {usernameMessage && (
            <p className="success-message">{usernameMessage}</p>
          )}
        </form>

        <form className="panel form-stack" onSubmit={changePassword}>
          <div className="panel-heading">
            <div className="panel-icon">
              <KeyRound size={20} />
            </div>
            <div>
              <h3>Change password</h3>
              <p>Choose a secure new password.</p>
            </div>
          </div>

          <label className="field-label">
            Current password
            <input
              className="standard-input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
            />
          </label>

          <label className="field-label">
            New password
            <input
              className="standard-input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
            />
          </label>

          <p className="field-hint">
            At least 8 characters. You will need to sign in again
            after changing your password.
          </p>

          <button className="primary-button" disabled={busy}>
            {busy ? "Updating..." : "Change password"}
          </button>

          {passwordMessage && (
            <p className="success-message">{passwordMessage}</p>
          )}
        </form>
      </div>

      {error && <div className="error-message settings-error">{error}</div>}
    </section>
  );
}
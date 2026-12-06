"use client";

import { useCallback, useEffect, useState } from "react";
import {
  UserPlus,
  Users,
  RefreshCw,
  UserRound,
  ShieldCheck,
  KeyRound,
  UserX,
} from "lucide-react";

import { apiRequest } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

export default function EmployeeManagement() {
  const { accessToken } = useAuth();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("CASHIER");

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await apiRequest("/api/employees", {
        token: accessToken,
      });

      setEmployees(result.data.employees);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const createEmployee = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const result = await apiRequest("/api/employees", {
        method: "POST",
        token: accessToken,
        body: {
          username: username.trim().toLowerCase(),
          password,
          role,
        },
      });

      setEmployees((current) => [
        result.data.employee,
        ...current,
      ]);

      setUsername("");
      setPassword("");
      setRole("CASHIER");
      setMessage("Employee account created successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const updateEmployeeUsername = async (employee) => {
    const nextUsername = window.prompt(
      `Enter a new username for ${employee.username}:`,
      employee.username
    );

    if (!nextUsername) return;

    setError("");
    setMessage("");

    try {
      const result = await apiRequest(
        `/api/employees/${employee.id}/username`,
        {
          method: "PATCH",
          token: accessToken,
          body: { username: nextUsername.trim().toLowerCase() },
        }
      );

      setEmployees((current) =>
        current.map((item) =>
          item.id === employee.id
            ? { ...item, ...result.data.employee }
            : item
        )
      );

      setMessage("Employee username updated successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  const resetEmployeePassword = async (employee) => {
    const newPassword = window.prompt(
      `Enter a new password for ${employee.username} (minimum 8 characters):`
    );

    if (!newPassword) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(
        `/api/employees/${employee.id}/password`,
        {
          method: "PATCH",
          token: accessToken,
          body: { newPassword },
        }
      );

      setMessage(
        `Password reset for ${employee.username}. They must sign in again.`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const deactivateEmployee = async (employee) => {
    const confirmed = window.confirm(
      `Deactivate ${employee.username}? Their active sessions will be revoked.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(
        `/api/employees/${employee.id}/deactivate`,
        {
          method: "PATCH",
          token: accessToken,
        }
      );

      setEmployees((current) =>
        current.map((item) =>
          item.id === employee.id
            ? { ...item, isActive: false }
            : item
        )
      );

      setMessage(`${employee.username} has been deactivated.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="content-section">
      <div className="section-heading">
        <span className="eyebrow">TEAM ADMINISTRATION</span>
        <h2>Employee management</h2>
        <p>Create and manage cashier and seller accounts.</p>
      </div>

      <div className="employee-summary">
        <div className="summary-icon">
          <Users size={23} />
        </div>
        <div>
          <strong>{employees.length}</strong>
          <span>Total employee accounts</span>
        </div>
        <div className="summary-divider" />
        <div>
          <strong>{employees.filter((e) => e.isActive).length}</strong>
          <span>Active accounts</span>
        </div>
      </div>

      <div className="panel employee-create-panel">
        <div className="panel-heading">
          <div className="panel-icon">
            <UserPlus size={20} />
          </div>
          <div>
            <h3>Create employee account</h3>
            <p>Add a new cashier or seller to the pharmacy.</p>
          </div>
        </div>

        <form className="employee-create-form" onSubmit={createEmployee}>
          <label className="field-label">
            Username
            <input
              className="standard-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={30}
              required
              placeholder="Enter username"
            />
          </label>

          <label className="field-label">
            Temporary password
            <input
              className="standard-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              placeholder="At least 8 characters"
            />
          </label>

          <label className="field-label">
            Role
            <select
              className="standard-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="CASHIER">Cashier</option>
              <option value="SELLER">Seller</option>
            </select>
          </label>

          <button className="primary-button create-button" disabled={busy}>
            <UserPlus size={17} />
            {busy ? "Creating..." : "Create account"}
          </button>
        </form>
      </div>

      <div className="panel employee-table-panel">
        <div className="table-heading">
          <div>
            <h3>Employee accounts</h3>
            <p>Manage existing cashier and seller accounts.</p>
          </div>

          <button
            className="secondary-button"
            onClick={loadEmployees}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        {loading ? (
          <div className="empty-state">
            <div className="loader" />
            Loading employee accounts...
          </div>
        ) : employees.length === 0 ? (
          <div className="empty-state">
            <Users size={30} />
            No employee accounts found.
          </div>
        ) : (
          <div className="table-scroll">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {employees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <div className="employee-name">
                        <div className="employee-avatar">
                          <UserRound size={17} />
                        </div>
                        <span>{employee.username}</span>
                      </div>
                    </td>

                    <td>
                      <span className="role-pill">
                        {employee.role}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`status-pill ${
                          employee.isActive ? "active" : "inactive"
                        }`}
                      >
                        {employee.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      {new Date(employee.createdAt).toLocaleDateString()}
                    </td>

                    <td>
                      {employee.isActive ? (
                        <div className="action-buttons">
                          <button
                            className="table-action"
                            title="Update username"
                            onClick={() => updateEmployeeUsername(employee)}
                          >
                            <UserRound size={16} />
                          </button>

                          <button
                            className="table-action"
                            title="Reset password"
                            onClick={() => resetEmployeePassword(employee)}
                          >
                            <KeyRound size={16} />
                          </button>

                          <button
                            className="table-action danger-action"
                            title="Deactivate employee"
                            onClick={() => deactivateEmployee(employee)}
                          >
                            <UserX size={16} />
                          </button>
                        </div>
                      ) : (
                        <span className="muted-text">No actions</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
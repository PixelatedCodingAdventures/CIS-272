import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatDate } from "./utils/dates.mjs";

import {
  findEquipment,
  sortLoansByCheckoutDate,
} from "./utils/loanDisplay.mjs";

import { api } from "./api";
import "./Users.css";

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  role: "borrower",
  is_active: true,
};

const ROLES = {
  borrower: "Borrower",
  lab_staff: "Lab Staff",
  department_lead: "Department Lead",
};

// Convert database active status to a boolean
function isActive(value) {
  return value === true || Number(value) === 1;
}

// Account status badge
function StatusBadge({ active }) {
  return (
    <span
      className={`usr-badge ${
        isActive(active) ? "usr-badge-active" : "usr-badge-inactive"
      }`}
    >
      {isActive(active) ? "Active" : "Inactive"}
    </span>
  );
}

// User role badge
function RoleBadge({ role }) {
  return (
    <span className={`usr-badge usr-badge-${role}`}>{ROLES[role] || role}</span>
  );
}

// Shared Add/Edit User form
function UserForm({ initialData, users, onSave, onCancel, saving }) {
  const isEditing = Boolean(initialData?.id);

  const [formData, setFormData] = useState({
    ...EMPTY_FORM,
    ...initialData,
    password: "",
    is_active: isEditing ? isActive(initialData.is_active) : true,
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  // Inline form validation
  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Enter a valid email address.";
    } else if (
      users.some(
        (user) =>
          user.id !== initialData?.id &&
          user.email?.trim().toLowerCase() ===
            formData.email.trim().toLowerCase(),
      )
    ) {
      newErrors.email = "This email is already in use.";
    }

    if (!isEditing && !formData.password.trim()) {
      newErrors.password = "Password is required.";
    }

    if (!Object.hasOwn(ROLES, formData.role)) {
      newErrors.role = "Select a valid role.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (saving || !validate()) return;

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      role: formData.role,
    };

    if (isEditing) {
      payload.is_active = formData.is_active;
    } else {
      payload.password = formData.password;
    }

    onSave(payload);
  };

  return (
    <div className="usr-form-card">
      <h2>{isEditing ? "Edit User" : "Add User"}</h2>

      <p className="usr-muted">
        {isEditing
          ? "Update the user's account information."
          : "Create a new equipment checkout account."}
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="usr-form-grid">
          {/* Name */}
          <div className="usr-field">
            <label htmlFor="usr-name">Full Name *</label>

            <input
              id="usr-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter full name"
              className={errors.name ? "usr-invalid" : ""}
              required
            />

            {errors.name && (
              <span className="usr-field-error">{errors.name}</span>
            )}
          </div>

          {/* Email */}
          <div className="usr-field">
            <label htmlFor="usr-email">Email Address *</label>

            <input
              id="usr-email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter email address"
              className={errors.email ? "usr-invalid" : ""}
              required
            />

            {errors.email && (
              <span className="usr-field-error">{errors.email}</span>
            )}
          </div>

          {/* Password - Add User Only */}
          {!isEditing && (
            <div className="usr-field">
              <label htmlFor="usr-password">Password *</label>

              <input
                id="usr-password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter password"
                autoComplete="new-password"
                className={errors.password ? "usr-invalid" : ""}
                required
              />

              {errors.password && (
                <span className="usr-field-error">{errors.password}</span>
              )}
            </div>
          )}

          {/* Role */}
          <div className="usr-field">
            <label htmlFor="usr-role">Role</label>

            <select
              id="usr-role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              className={errors.role ? "usr-invalid" : ""}
            >
              {Object.entries(ROLES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            {errors.role && (
              <span className="usr-field-error">{errors.role}</span>
            )}
          </div>

          {/* Active Status - Edit User Only */}
          {isEditing && (
            <div className="usr-field">
              <label>Account Status</label>

              <label className="usr-checkbox-label">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                />

                <span>Account is active</span>
              </label>

              <span className="usr-field-hint">
                Inactive accounts should not be allowed to log in.
              </span>
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="usr-form-actions">
          <button
            type="submit"
            className="usr-btn usr-btn-primary"
            disabled={saving}
          >
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Create User"}
          </button>

          <button
            type="button"
            className="usr-btn usr-btn-secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

// Individual user loan history
function UserLoanHistory({ userId }) {
  const [loans, setLoans] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setLoans([]);
      setEquipment([]);

      try {
        const [loansData, equipmentData] = await Promise.all([
          api(`/loans/borrower/history/${userId}`),
          api("/equipment"),
        ]);

        if (!cancelled) {
          setLoans(loansData);
          setEquipment(equipmentData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const sortedLoans = sortLoansByCheckoutDate(loans);

  const activeLoans = loans.filter((loan) => loan.return_date == null).length;

  const returnedLoans = loans.length - activeLoans;

  return (
    <div className="usr-history-card">
      <h2>Loan History</h2>

      <p className="usr-muted">
        Equipment checkout and return records for this user.
      </p>

      {loading && <p>Loading loan history...</p>}

      {error && <div className="usr-alert usr-alert-error">{error}</div>}

      {!loading && !error && (
        <>
          {/* Loan Statistics */}
          <div className="usr-stats-grid">
            <div className="usr-stat-card">
              <span className="usr-stat-label">Total Loans</span>

              <strong>{loans.length}</strong>
            </div>

            <div className="usr-stat-card">
              <span className="usr-stat-label">Active Loans</span>

              <strong className="usr-text-warning">{activeLoans}</strong>
            </div>

            <div className="usr-stat-card">
              <span className="usr-stat-label">Returned</span>

              <strong className="usr-text-success">{returnedLoans}</strong>
            </div>
          </div>

          {loans.length === 0 ? (
            <div className="usr-empty">
              User does not have any loan history.
            </div>
          ) : (
            <div className="usr-table-wrapper">
              <table className="usr-table">
                <thead>
                  <tr>
                    <th>Equipment</th>
                    <th>Asset Tag</th>
                    <th>Checkout Date</th>
                    <th>Due Date</th>
                    <th>Return Date</th>
                    <th>Return Condition</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedLoans.map((loan) => {
                    const item = findEquipment(equipment, loan.equipment_id);

                    const returned = loan.return_date != null;

                    return (
                      <tr key={loan.id}>
                        <td>{item?.name ?? "N/A"}</td>

                        <td>{item?.asset_tag ?? "N/A"}</td>

                        <td>{formatDate(loan.checkout_date)}</td>

                        <td>{formatDate(loan.due_date)}</td>

                        <td>
                          {returned
                            ? formatDate(loan.return_date)
                            : "Not Returned"}
                        </td>

                        <td>
                          {loan.return_condition
                            ? loan.return_condition.replaceAll("_", " ")
                            : "N/A"}
                        </td>

                        <td>
                          <span
                            className={`usr-badge ${
                              returned
                                ? "usr-badge-returned"
                                : "usr-badge-on-loan"
                            }`}
                          >
                            {returned ? "Returned" : "Active"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Individual user details
function UserDetails({ user, onBack, onEdit, onDelete, saving }) {
  return (
    <>
      <button
        className="usr-btn usr-btn-secondary usr-back"
        onClick={onBack}
        disabled={saving}
      >
        ← Back to Users
      </button>

      <div className="usr-detail-card">
        {/* User Header */}
        <div className="usr-detail-header">
          <div className="usr-user-identity">
            <div className="usr-avatar">
              {user.name?.trim().charAt(0).toUpperCase() || "?"}
            </div>

            <div>
              <h2>{user.name}</h2>
              <p>{user.email}</p>
            </div>
          </div>

          <div className="usr-badge-group">
            <RoleBadge role={user.role} />

            <StatusBadge active={user.is_active} />
          </div>
        </div>

        {/* User Information */}
        <div className="usr-detail-grid">
          <div>
            <span className="usr-detail-label">Full Name</span>

            <p>{user.name}</p>
          </div>

          <div>
            <span className="usr-detail-label">Email Address</span>

            <p>{user.email}</p>
          </div>

          <div>
            <span className="usr-detail-label">Account Role</span>

            <p>{ROLES[user.role] || user.role}</p>
          </div>

          <div>
            <span className="usr-detail-label">Account Status</span>

            <p>{isActive(user.is_active) ? "Active" : "Inactive"}</p>
          </div>
        </div>

        {/* User Actions */}
        <div className="usr-form-actions">
          <button
            className="usr-btn usr-btn-primary"
            onClick={() => onEdit(user)}
            disabled={saving}
          >
            Edit User
          </button>

          <button
            className="usr-btn usr-btn-danger"
            onClick={() => onDelete(user)}
            disabled={saving}
          >
            Delete User
          </button>
        </div>
      </div>

      {/* User Loan History */}
      <UserLoanHistory key={user.id} userId={user.id} />
    </>
  );
}

// Main User Management page
export default function Users() {
  const navigate = useNavigate();
  const { userId } = useParams();

  // Authentication
  const [role, setRole] = useState(null);

  // User data
  const [users, setUsers] = useState([]);

  // Search and filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Add/Edit form
  const [formMode, setFormMode] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  // Loading and feedback
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const canManageUsers = role === "department_lead";

  // Load authenticated session and users
  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      setLoading(true);
      setError("");

      try {
        const session = await api("/session");

        const userRole = session.role ?? session.user?.role;

        if (userRole !== "department_lead") {
          throw new Error("You do not have permission to manage users.");
        }

        if (cancelled) return;

        setRole(userRole);

        const data = await api("/users");

        if (!cancelled) {
          setUsers(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPage();

    return () => {
      cancelled = true;
    };
  }, []);

  // Reset form when changing routes
  useEffect(() => {
    setFormMode(null);
    setEditingUser(null);
  }, [userId]);

  // Find the selected user
  const selectedUser = users.find((user) => String(user.id) === userId);

  // User statistics
  const activeUsers = users.filter((user) => isActive(user.is_active)).length;

  const inactiveUsers = users.length - activeUsers;

  // Search and filter users
  const filteredUsers = users.filter((user) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [user.name, user.email].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(query),
    );

    const matchesRole = roleFilter === "all" || user.role === roleFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && isActive(user.is_active)) ||
      (statusFilter === "inactive" && !isActive(user.is_active));

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Open Add User form
  const handleAdd = () => {
    if (!canManageUsers || saving) return;

    setEditingUser(null);
    setFormMode("add");
    setError("");
    setMessage("");
  };

  // Open Edit User form
  const handleEdit = (user) => {
    if (!canManageUsers || saving) return;

    setEditingUser(user);
    setFormMode("edit");
    setError("");
    setMessage("");
  };

  // Close form
  const handleCancel = () => {
    setFormMode(null);
    setEditingUser(null);
    setError("");
  };

  // Shared Add/Edit handler
  const handleSave = async (formData) => {
    if (!canManageUsers || saving) return;

    if (formMode !== "add" && formMode !== "edit") {
      return;
    }

    if (formMode === "edit" && !editingUser) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    let mutationSucceeded = false;

    try {
      if (formMode === "edit") {
        await api(`/users/${editingUser.id}`, {
          method: "PUT",
          body: formData,
        });

        setMessage("User updated successfully!");
      } else {
        await api("/users", {
          method: "POST",
          body: formData,
        });

        setMessage("User created successfully!");
      }

      mutationSucceeded = true;

      setFormMode(null);
      setEditingUser(null);

      // Refresh users
      const data = await api("/users");

      setUsers(data);
    } catch (err) {
      setError(
        mutationSucceeded
          ? "User was saved, but the list could not be refreshed. Please reload the page."
          : err.message,
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete user
  const handleDelete = async (user) => {
    if (!canManageUsers || saving) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${user.name}" (${user.email})?`,
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api(`/users/${user.id}`, {
        method: "DELETE",
      });

      setUsers((prev) => prev.filter((item) => item.id !== user.id));

      setMessage("User deleted successfully!");

      if (userId) {
        navigate("/users");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Open individual user details
  const handleViewDetails = (user) => {
    if (saving) return;

    setError("");
    setMessage("");

    navigate(`/users/${user.id}`);
  };

  // Return to user list
  const handleBack = () => {
    setError("");
    setMessage("");

    navigate("/users");
  };

  // Reset all filters
  const handleClearFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("all");
  };

  // Loading
  if (loading) {
    return (
      <div className="usr-page">
        <p>Loading users...</p>
      </div>
    );
  }

  // Unauthorized
  if (!canManageUsers) {
    return (
      <div className="usr-page">
        <h1>User Management</h1>

        <div className="usr-alert usr-alert-error">
          {error || "You do not have permission to manage users."}
        </div>
      </div>
    );
  }

  return (
    <div className="usr-page">
      {/* Page Header */}
      <div className="usr-page-header">
        <div>
          <h1>User Management</h1>

          <p>Manage user accounts, permissions, and loan history.</p>
        </div>

        {!userId && !formMode && (
          <button
            className="usr-btn usr-btn-primary"
            onClick={handleAdd}
            disabled={saving}
          >
            + Add User
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="usr-alert usr-alert-error" role="alert">
          {error}
        </div>
      )}

      {/* Success Message */}
      {message && (
        <div className="usr-alert usr-alert-success" role="status">
          {message}
        </div>
      )}

      {formMode ? (
        // Add/Edit User Form
        <UserForm
          key={editingUser?.id || "new"}
          initialData={editingUser}
          users={users}
          onSave={handleSave}
          onCancel={handleCancel}
          saving={saving}
        />
      ) : userId ? (
        // Individual User Details
        selectedUser ? (
          <UserDetails
            key={selectedUser.id}
            user={selectedUser}
            onBack={handleBack}
            onEdit={handleEdit}
            onDelete={handleDelete}
            saving={saving}
          />
        ) : (
          <div className="usr-empty">
            <p>User not found or could not be loaded.</p>

            <button className="usr-btn usr-btn-secondary" onClick={handleBack}>
              Back to Users
            </button>
          </div>
        )
      ) : (
        <>
          {/* User Statistics */}
          <div className="usr-stats-grid">
            <div className="usr-stat-card">
              <span className="usr-stat-label">Total Users</span>

              <strong>{users.length}</strong>
            </div>

            <div className="usr-stat-card">
              <span className="usr-stat-label">Active Users</span>

              <strong className="usr-text-success">{activeUsers}</strong>
            </div>

            <div className="usr-stat-card">
              <span className="usr-stat-label">Inactive Users</span>

              <strong className="usr-text-muted">{inactiveUsers}</strong>
            </div>
          </div>

          {/* User List */}
          <div className="usr-list-card">
            {/* Search and Filters */}
            <div className="usr-toolbar">
              {/* Search */}
              <div className="usr-search">
                <label htmlFor="usr-search">Search Users</label>

                <input
                  id="usr-search"
                  type="search"
                  placeholder="Search name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {/* Role Filter */}
              <div className="usr-filter">
                <label htmlFor="usr-role-filter">Role</label>

                <select
                  id="usr-role-filter"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">All Roles</option>

                  {Object.entries(ROLES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Account Status Filter */}
              <div className="usr-filter">
                <label htmlFor="usr-status-filter">Status</label>

                <select
                  id="usr-status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>

                  <option value="active">Active</option>

                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {/* Clear Filters */}
              <button
                className="usr-btn usr-btn-secondary"
                onClick={handleClearFilters}
              >
                Clear Filters
              </button>
            </div>

            {/* Results Count */}
            <p className="usr-results">
              Showing {filteredUsers.length} of {users.length} users
            </p>

            {/* User Table */}
            <div className="usr-table-wrapper">
              <table className="usr-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      {/* User Name */}
                      <td>
                        <div className="usr-table-user">
                          <div className="usr-avatar usr-avatar-small">
                            {user.name?.trim().charAt(0).toUpperCase() || "?"}
                          </div>

                          <button
                            className="usr-name-link"
                            onClick={() => handleViewDetails(user)}
                            disabled={saving}
                          >
                            {user.name}
                          </button>
                        </div>
                      </td>

                      {/* Email */}
                      <td>{user.email}</td>

                      {/* Role */}
                      <td>
                        <RoleBadge role={user.role} />
                      </td>

                      {/* Status */}
                      <td>
                        <StatusBadge active={user.is_active} />
                      </td>

                      {/* Actions */}
                      <td>
                        <div className="usr-table-actions">
                          <button
                            className="usr-btn usr-btn-secondary usr-btn-small"
                            onClick={() => handleViewDetails(user)}
                            disabled={saving}
                          >
                            View
                          </button>

                          <button
                            className="usr-btn usr-btn-secondary usr-btn-small"
                            onClick={() => handleEdit(user)}
                            disabled={saving}
                          >
                            Edit
                          </button>

                          <button
                            className="usr-btn usr-btn-danger usr-btn-small"
                            onClick={() => handleDelete(user)}
                            disabled={saving}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* Empty Results */}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="usr-empty">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatDate, formatDateTime } from "./utils/dates.mjs";
import { api } from "./api";
import "./Equipment.css";

const EMPTY_FORM = {
  name: "",
  asset_tag: "",
  description: "",
  location: "",
  status: "available",
  equipment_condition: "good",
};

const STATUSES = {
  available: "Available",
  checked_out: "Checked Out",
  maintenance: "Maintenance",
  retired: "Retired",
};

const CONDITIONS = {
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
  poor: "Poor",
  damaged: "Damaged",
};

// Equipment status badge
function StatusBadge({ status }) {
  return (
    <span className={`eq-badge eq-badge-${status}`}>
      {STATUSES[status] || status}
    </span>
  );
}

// Shared Add/Edit form
function EquipmentForm({ initialData, equipment, onSave, onCancel, saving }) {
  const [formData, setFormData] = useState({
    ...EMPTY_FORM,
    ...initialData,
  });

  const [errors, setErrors] = useState({});

  const isEditing = Boolean(initialData?.id);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Equipment name is required.";
    } else if (formData.name.length > 150) {
      newErrors.name = "Name cannot exceed 150 characters.";
    }

    if (!formData.asset_tag.trim()) {
      newErrors.asset_tag = "Asset tag is required.";
    } else if (formData.asset_tag.length > 100) {
      newErrors.asset_tag = "Asset tag cannot exceed 100 characters.";
    } else if (
      equipment.some(
        (item) =>
          item.id !== initialData?.id &&
          item.asset_tag?.trim().toLowerCase() ===
            formData.asset_tag.trim().toLowerCase(),
      )
    ) {
      newErrors.asset_tag = "This asset tag already exists.";
    }

    if ((formData.location || "").length > 255) {
      newErrors.location = "Location cannot exceed 255 characters.";
    }

    if (!Object.hasOwn(STATUSES, formData.status)) {
      newErrors.status = "Select a valid status.";
    }

    if (!Object.hasOwn(CONDITIONS, formData.equipment_condition)) {
      newErrors.equipment_condition = "Select a valid condition.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (saving || !validate()) return;

    onSave({
      name: formData.name.trim(),
      asset_tag: formData.asset_tag.trim(),
      description: formData.description?.trim() || "",
      location: formData.location?.trim() || "",
      status: formData.status,
      equipment_condition: formData.equipment_condition,
    });
  };

  return (
    <div className="eq-form-card">
      <h2>{isEditing ? "Edit Equipment" : "Add Equipment"}</h2>

      <form onSubmit={handleSubmit} noValidate>
        <div className="eq-form-grid">
          {/* Equipment Name */}
          <div className="eq-field">
            <label htmlFor="eq-name">Equipment Name *</label>

            <input
              id="eq-name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className={errors.name ? "eq-invalid" : ""}
              required
            />

            {errors.name && (
              <span className="eq-field-error">{errors.name}</span>
            )}
          </div>

          {/* Asset Tag */}
          <div className="eq-field">
            <label htmlFor="eq-asset-tag">Asset Tag *</label>

            <input
              id="eq-asset-tag"
              name="asset_tag"
              value={formData.asset_tag}
              onChange={handleChange}
              className={errors.asset_tag ? "eq-invalid" : ""}
              required
            />

            {errors.asset_tag && (
              <span className="eq-field-error">{errors.asset_tag}</span>
            )}
          </div>

          {/* Location */}
          <div className="eq-field">
            <label htmlFor="eq-location">Location</label>

            <input
              id="eq-location"
              name="location"
              value={formData.location || ""}
              onChange={handleChange}
              placeholder="Optional"
              className={errors.location ? "eq-invalid" : ""}
            />

            {errors.location && (
              <span className="eq-field-error">{errors.location}</span>
            )}
          </div>

          {/* Status */}
          <div className="eq-field">
            <label htmlFor="eq-status">Status</label>

            <select
              id="eq-status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className={errors.status ? "eq-invalid" : ""}
            >
              {Object.entries(STATUSES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            {errors.status && (
              <span className="eq-field-error">{errors.status}</span>
            )}
          </div>

          {/* Equipment Condition */}
          <div className="eq-field">
            <label htmlFor="eq-condition">Equipment Condition</label>

            <select
              id="eq-condition"
              name="equipment_condition"
              value={formData.equipment_condition}
              onChange={handleChange}
              className={errors.equipment_condition ? "eq-invalid" : ""}
            >
              {Object.entries(CONDITIONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            {errors.equipment_condition && (
              <span className="eq-field-error">
                {errors.equipment_condition}
              </span>
            )}
          </div>

          {/* Description */}
          <div className="eq-field eq-full-width">
            <label htmlFor="eq-description">Description</label>

            <textarea
              id="eq-description"
              name="description"
              value={formData.description || ""}
              onChange={handleChange}
              rows={4}
            />
          </div>
        </div>

        {/* Form Actions */}
        <div className="eq-form-actions">
          <button
            type="submit"
            className="eq-btn eq-btn-primary"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Add Equipment"}
          </button>

          <button
            type="button"
            className="eq-btn eq-btn-secondary"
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

// Equipment loan history
// Only rendered for authorized staff members
function EquipmentLoanHistory({ equipmentId }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setHistory([]);

      try {
        const data = await api(`/equipment/${equipmentId}/history`);

        if (!cancelled) {
          setHistory(data);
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
  }, [equipmentId]);

  return (
    <div className="eq-history-card">
      <h2>Loan History</h2>

      <p>Checkout and return records for this equipment.</p>

      {loading && <p>Loading checkout history...</p>}

      {error && <div className="eq-alert eq-alert-error">{error}</div>}

      {!loading && !error && history.length === 0 && (
        <div className="eq-empty">No checkout history found.</div>
      )}

      {!loading && !error && history.length > 0 && (
        <div className="eq-table-wrapper">
          <table className="eq-table">
            <thead>
              <tr>
                <th>Borrower</th>
                <th>Checkout Date</th>
                <th>Due Date</th>
                <th>Return Date</th>
                <th>Return Condition</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {history.map((loan) => (
                <tr key={loan.id}>
                  <td>{loan.borrower_name || "Unknown borrower"}</td>

                  <td>{formatDateTime(loan.checkout_date)}</td>

                  <td>{formatDate(loan.due_date)}</td>

                  <td>{formatDateTime(loan.return_date, "Not Returned")}</td>

                  <td>
                    {CONDITIONS[loan.return_condition] ||
                      loan.return_condition ||
                      "N/A"}
                  </td>

                  <td>
                    <span
                      className={`eq-badge ${
                        loan.return_date === null
                          ? "eq-badge-active"
                          : "eq-badge-returned"
                      }`}
                    >
                      {loan.return_date === null ? "Active" : "Returned"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Individual equipment details
function EquipmentDetails({
  item,
  onBack,
  onEdit,
  onDelete,
  saving,
  canManageEquipment,
  canDeleteEquipment,
  canViewHistory,
}) {
  return (
    <>
      <button
        className="eq-btn eq-btn-secondary eq-back"
        onClick={onBack}
        disabled={saving}
      >
        ← Back to Equipment
      </button>

      {/* Equipment Details */}
      <div className="eq-detail-card">
        <div className="eq-page-header">
          <div>
            <h2>{item.name}</h2>

            <p>Asset Tag: {item.asset_tag}</p>
          </div>

          <StatusBadge status={item.status} />
        </div>

        <div className="eq-detail-grid">
          <div>
            <span className="eq-detail-label">Location</span>

            <p>{item.location || "Not assigned"}</p>
          </div>

          <div>
            <span className="eq-detail-label">Condition</span>

            <p>
              {CONDITIONS[item.equipment_condition] ||
                item.equipment_condition ||
                "N/A"}
            </p>
          </div>

          <div className="eq-full-width">
            <span className="eq-detail-label">Description</span>

            <p>{item.description || "No description provided."}</p>
          </div>
        </div>

        {/* Staff and Department Lead Actions */}
        {(canManageEquipment || canDeleteEquipment) && (
          <div className="eq-form-actions">
            {canManageEquipment && (
              <button
                className="eq-btn eq-btn-primary"
                onClick={() => onEdit(item)}
                disabled={saving}
              >
                Edit Equipment
              </button>
            )}

            {canDeleteEquipment && (
              <button
                className="eq-btn eq-btn-danger"
                onClick={() => onDelete(item)}
                disabled={saving}
              >
                Delete Equipment
              </button>
            )}
          </div>
        )}
      </div>

      {/* Loan History - Staff Only */}
      {canViewHistory && (
        <EquipmentLoanHistory key={item.id} equipmentId={item.id} />
      )}
    </>
  );
}

// Main Equipment page
export default function Equipment() {
  const navigate = useNavigate();
  const { equipmentId } = useParams();

  // Authentication and role
  const [role, setRole] = useState(null);

  // Equipment inventory
  const [equipment, setEquipment] = useState([]);

  // Search and filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");

  // Add/Edit form
  const [formMode, setFormMode] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  // Loading and messages
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Role-based permissions
  const isBorrower = role === "borrower";

  const canViewEquipment =
    role === "borrower" || role === "lab_staff" || role === "department_lead";

  const canManageEquipment = role === "lab_staff" || role === "department_lead";

  const canDeleteEquipment = role === "department_lead";

  const canViewHistory = role === "lab_staff" || role === "department_lead";

  // Load session and equipment inventory
  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      setLoading(true);
      setError("");

      try {
        // Get the authenticated user's role
        const session = await api("/session");

        const userRole = session.role ?? session.user?.role;

        if (!["borrower", "lab_staff", "department_lead"].includes(userRole)) {
          throw new Error("You do not have permission to view equipment.");
        }

        if (cancelled) return;

        setRole(userRole);

        // Load equipment
        const data = await api("/equipment");

        if (!cancelled) {
          setEquipment(data);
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

  // Reset the Add/Edit form when changing detail routes
  useEffect(() => {
    setFormMode(null);
    setEditingItem(null);
  }, [equipmentId]);

  // Find selected equipment
  const selectedEquipment = equipment.find(
    (item) => String(item.id) === equipmentId,
  );

  // Search, status and condition filtering
  const filteredEquipment = equipment.filter((item) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      item.name,
      item.asset_tag,
      item.description,
      item.location,
    ].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(query),
    );

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    const matchesCondition =
      conditionFilter === "all" || item.equipment_condition === conditionFilter;

    return matchesSearch && matchesStatus && matchesCondition;
  });

  // Open Add Equipment form
  const handleAdd = () => {
    if (!canManageEquipment || saving) return;

    setEditingItem(null);
    setFormMode("add");
    setError("");
    setMessage("");
  };

  // Open Edit Equipment form
  const handleEdit = (item) => {
    if (!canManageEquipment || saving) return;

    setEditingItem(item);
    setFormMode("edit");
    setError("");
    setMessage("");
  };

  // Close Add/Edit form
  const handleCancel = () => {
    setFormMode(null);
    setEditingItem(null);
    setError("");
  };

  // Shared Add/Edit save handler
  const handleSave = async (formData) => {
    if (!canManageEquipment || saving) return;

    if (formMode !== "add" && formMode !== "edit") {
      return;
    }

    if (formMode === "edit" && !editingItem) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    let mutationSucceeded = false;

    try {
      if (formMode === "edit") {
        await api(`/equipment/${editingItem.id}`, {
          method: "PUT",
          body: formData,
        });

        setMessage("Equipment updated successfully!");
      } else {
        await api("/equipment", {
          method: "POST",
          body: formData,
        });

        setMessage("Equipment added successfully!");
      }

      mutationSucceeded = true;

      setFormMode(null);
      setEditingItem(null);

      // Reload equipment inventory
      const data = await api("/equipment");

      setEquipment(data);
    } catch (err) {
      setError(
        mutationSucceeded
          ? "Equipment was saved, but the list could not be refreshed. Please reload the page."
          : err.message,
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete equipment
  const handleDelete = async (item) => {
    if (!canDeleteEquipment || saving) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.name}" (${item.asset_tag})?`,
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api(`/equipment/${item.id}`, {
        method: "DELETE",
      });

      setEquipment((prev) =>
        prev.filter((equipmentItem) => equipmentItem.id !== item.id),
      );

      setMessage("Equipment deleted successfully!");

      if (equipmentId) {
        navigate("/equipment");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Open individual equipment details
  const handleViewDetails = (item) => {
    if (saving) return;

    setError("");
    setMessage("");

    navigate(`/equipment/${item.id}`);
  };

  // Return to equipment inventory
  const handleBack = () => {
    setError("");
    setMessage("");

    navigate("/equipment");
  };

  // Reset all search filters
  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setConditionFilter("all");
  };

  // Loading page
  if (loading) {
    return (
      <div className="eq-page">
        <p>Loading equipment...</p>
      </div>
    );
  }

  // Unauthorized user
  if (!canViewEquipment) {
    return (
      <div className="eq-page">
        <h1>Equipment</h1>

        <div className="eq-alert eq-alert-error">
          {error || "You do not have permission to view equipment."}
        </div>
      </div>
    );
  }

  return (
    <div className="eq-page">
      {/* Page Header */}
      <div className="eq-page-header">
        <div>
          <h1>{isBorrower ? "Equipment Inventory" : "Equipment Management"}</h1>

          <p>
            {isBorrower
              ? "Browse equipment and check its availability."
              : "Manage equipment inventory and checkout history."}
          </p>
        </div>

        {/* Add Equipment - Staff Only */}
        {canManageEquipment && !equipmentId && !formMode && (
          <button
            className="eq-btn eq-btn-primary"
            onClick={handleAdd}
            disabled={saving}
          >
            + Add Equipment
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="eq-alert eq-alert-error" role="alert">
          {error}
        </div>
      )}

      {/* Success Message */}
      {message && (
        <div className="eq-alert eq-alert-success" role="status">
          {message}
        </div>
      )}

      {formMode && canManageEquipment ? (
        // Add/Edit Equipment Form
        <EquipmentForm
          key={editingItem?.id || "new"}
          initialData={editingItem}
          equipment={equipment}
          onSave={handleSave}
          onCancel={handleCancel}
          saving={saving}
        />
      ) : equipmentId ? (
        // Individual Equipment Details
        selectedEquipment ? (
          <EquipmentDetails
            key={selectedEquipment.id}
            item={selectedEquipment}
            onBack={handleBack}
            onEdit={handleEdit}
            onDelete={handleDelete}
            saving={saving}
            canManageEquipment={canManageEquipment}
            canDeleteEquipment={canDeleteEquipment}
            canViewHistory={canViewHistory}
          />
        ) : (
          <div className="eq-empty">
            <p>Equipment not found or could not be loaded.</p>

            <button className="eq-btn eq-btn-secondary" onClick={handleBack}>
              Back to Equipment
            </button>
          </div>
        )
      ) : (
        // Equipment Inventory
        <div className="eq-list-card">
          {/* Search and Filters */}
          <div className="eq-toolbar">
            {/* Search */}
            <div className="eq-search">
              <label htmlFor="eq-search">Search Equipment</label>

              <input
                id="eq-search"
                type="search"
                placeholder="Search name, asset tag, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Status Filter */}
            <div className="eq-filter">
              <label htmlFor="eq-filter">Status</label>

              <select
                id="eq-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>

                {Object.entries(STATUSES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Condition Filter */}
            <div className="eq-filter">
              <label htmlFor="eq-condition-filter">Condition</label>

              <select
                id="eq-condition-filter"
                value={conditionFilter}
                onChange={(e) => setConditionFilter(e.target.value)}
              >
                <option value="all">All Conditions</option>

                {Object.entries(CONDITIONS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Clear Filters */}
            <button
              className="eq-btn eq-btn-secondary"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>

          {/* Results Count */}
          <p className="eq-results">
            Showing {filteredEquipment.length} of {equipment.length} equipment
            items
          </p>

          {/* Equipment Table */}
          <div className="eq-table-wrapper">
            <table className="eq-table">
              <thead>
                <tr>
                  <th>Equipment Name</th>
                  <th>Asset Tag</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Condition</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredEquipment.map((item) => (
                  <tr key={item.id}>
                    {/* Equipment Name */}
                    <td>
                      <button
                        className="eq-name-link"
                        onClick={() => handleViewDetails(item)}
                        disabled={saving}
                      >
                        {item.name}
                      </button>
                    </td>

                    {/* Asset Tag */}
                    <td>{item.asset_tag}</td>

                    {/* Location */}
                    <td>{item.location || "Not assigned"}</td>

                    {/* Status */}
                    <td>
                      <StatusBadge status={item.status} />
                    </td>

                    {/* Condition */}
                    <td>
                      {CONDITIONS[item.equipment_condition] ||
                        item.equipment_condition ||
                        "N/A"}
                    </td>

                    {/* Actions */}
                    <td>
                      <div className="eq-table-actions">
                        {/* View - All Roles */}
                        <button
                          className="eq-btn eq-btn-secondary eq-btn-small"
                          onClick={() => handleViewDetails(item)}
                          disabled={saving}
                        >
                          View
                        </button>

                        {/* Edit - Staff Only */}
                        {canManageEquipment && (
                          <button
                            className="eq-btn eq-btn-secondary eq-btn-small"
                            onClick={() => handleEdit(item)}
                            disabled={saving}
                          >
                            Edit
                          </button>
                        )}

                        {/* Delete - Department Lead Only */}
                        {canDeleteEquipment && (
                          <button
                            className="eq-btn eq-btn-danger eq-btn-small"
                            onClick={() => handleDelete(item)}
                            disabled={saving}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {/* Empty Results */}
                {filteredEquipment.length === 0 && (
                  <tr>
                    <td colSpan={6} className="eq-empty">
                      No equipment found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

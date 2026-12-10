// Map database status values to readable labels.
const STATUS_LABELS = {
  available: "Available",
  checked_out: "Checked out",
  maintenance: "Maintenance",
  retired: "Retired",
  active: "Active",
  inactive: "Inactive",
  overdue: "Overdue",
  returned: "Returned",
};

// Display a consistently styled status badge.
export default function StatusBadge({ status }) {
  const normalizedStatus = String(status ?? "").toLowerCase();

  const label = Object.hasOwn(STATUS_LABELS, normalizedStatus)
    ? STATUS_LABELS[normalizedStatus]
    : "Unknown";

  const statusClass =
    label === "Unknown" ? "unknown" : normalizedStatus.replaceAll("_", "-");

  return <span className={`status-badge status-${statusClass}`}>{label}</span>;
}

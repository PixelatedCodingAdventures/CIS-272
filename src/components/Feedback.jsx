// Display success, error, and warning messages.
export function Message({ type = "success", children }) {
  return (
    <div
      className={`message message-${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}

// Display a consistent loading state.
export function LoadingState({ children = "Loading..." }) {
  return (
    <div className="loading-state" role="status">
      <p>{children}</p>
    </div>
  );
}

// Display a consistent message when no records exist.
export function EmptyState({ children = "No records found." }) {
  return (
    <div className="empty-state" role="status">
      <p>{children}</p>
    </div>
  );
}

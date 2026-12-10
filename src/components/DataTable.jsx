import { EmptyState } from "./Feedback";

// Provide consistent table styling and responsive scrolling.
export default function DataTable({
  children,
  isEmpty = false,
  emptyMessage = "No records found.",
}) {
  if (isEmpty) {
    return <EmptyState>{emptyMessage}</EmptyState>;
  }

  return (
    <div className="table-container">
      <table className="data-table">{children}</table>
    </div>
  );
}

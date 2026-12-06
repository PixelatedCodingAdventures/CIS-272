// Format database dates consistently without timezone conversion.
export function formatDate(value, fallback = "N/A") {
  if (!value) return fallback;

  // Extract the calendar date from DATE or DATETIME strings.
  const date = String(value).slice(0, 10);

  // Use UTC to preserve the original calendar date.
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

// Format database timestamps without timezone conversion.
export function formatDateTime(value, fallback = "N/A") {
  if (!value) return fallback;

  // Extract the original time from the database timestamp.
  const time = String(value).slice(11, 19);

  // Reuse the shared date formatter and preserve the recorded time.
  return `${formatDate(value)}, ${time}`;
}

// Convert stored database values into human-readable labels.
export function formatDisplay(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const label = String(value).replaceAll("_", " ").trim();

  if (!label) {
    return "—";
  }

  return label.charAt(0).toUpperCase() + label.slice(1);
}

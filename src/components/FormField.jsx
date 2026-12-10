// Display a consistent form label, required indicator, and validation message.
export default function FormField({
  label,
  id,
  required = false,
  error,
  children,
}) {
  return (
    <div className="form-group">
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="required-indicator" aria-hidden="true">
            {" *"}
          </span>
        )}
      </label>

      {children}

      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// Display a consistent page heading, description, and primary action.
export default function PageHeader({ title, description, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>

        {description && <p className="page-description">{description}</p>}
      </div>

      {children}
    </div>
  );
}

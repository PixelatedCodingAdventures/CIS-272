import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api";
import { LoadingState, Message } from "./components/Feedback";
import FormField from "./components/FormField";
import PageHeader from "./components/PageHeader";

const equipmentLabel = (item) => `${item.name} (${item.asset_tag})`;
const borrowerLabel = (user) => `${user.name} (${user.email})`;

export default function Checkout() {
  const [options, setOptions] = useState(null);
  const [equipment, setEquipment] = useState("");
  const [borrower, setBorrower] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api("/loans/checkout-options")
      .then((data) => {
        if (!cancelled) {
          setOptions(data);
          setDueDate(data.default_due_date);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const selectedEquipment = options.equipment.find(
      (item) => equipmentLabel(item) === equipment,
    );
    const selectedBorrower = options.borrowers.find(
      (user) => borrowerLabel(user) === borrower,
    );
    const nextErrors = {};
    if (!selectedEquipment) {
      nextErrors.equipment = "Select an available item from the list.";
    }
    if (!selectedBorrower) {
      nextErrors.borrower = "Select an active borrower from the list.";
    }
    if (!dueDate || dueDate < options.today) {
      nextErrors.dueDate = "Select a date on or after today.";
    }
    setErrors(nextErrors);
    setError("");
    setSuccess("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await api("/loans/checkout", {
        method: "POST",
        body: {
          equipment_id: selectedEquipment.id,
          borrower_id: selectedBorrower.id,
          due_date: dueDate,
        },
      });
      setSuccess("Equipment checked out successfully.");
      setEquipment("");
      setBorrower("");
      try {
        const updatedOptions = await api("/loans/checkout-options");
        setOptions(updatedOptions);
        setDueDate(updatedOptions.default_due_date);
      } catch (refreshError) {
        setOptions(null);
        setError(
          `Checkout succeeded, but the form could not be refreshed: ${refreshError.message}. Reload the page before another checkout.`,
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-container">
      <PageHeader
        title="New Checkout"
        description="Select available equipment and an active borrower."
      >
        <Link className="btn btn-secondary" to="/loans">
          Back to Loans
        </Link>
      </PageHeader>
      {success && <Message>{success}</Message>}
      {error && <Message type="error">{error}</Message>}
      {!options && !error && (
        <LoadingState>Loading checkout options...</LoadingState>
      )}
      {options && (
        <form className="data-form" onSubmit={handleSubmit} noValidate>
          <FormField
            label="Equipment"
            id="equipment"
            required
            error={errors.equipment}
          >
            <input
              className="form-control"
              id="equipment"
              list="equipment-options"
              placeholder="Search by name or asset tag"
              value={equipment}
              onChange={(event) => setEquipment(event.target.value)}
              aria-invalid={Boolean(errors.equipment)}
              aria-describedby={
                errors.equipment ? "equipment-error" : undefined
              }
              disabled={submitting}
            />
            <datalist id="equipment-options">
              {options.equipment.map((item) => (
                <option key={item.id} value={equipmentLabel(item)} />
              ))}
            </datalist>
          </FormField>
          <FormField
            label="Borrower"
            id="borrower"
            required
            error={errors.borrower}
          >
            <input
              className="form-control"
              id="borrower"
              list="borrower-options"
              placeholder="Search by name or email"
              value={borrower}
              onChange={(event) => setBorrower(event.target.value)}
              aria-invalid={Boolean(errors.borrower)}
              aria-describedby={errors.borrower ? "borrower-error" : undefined}
              disabled={submitting}
            />
            <datalist id="borrower-options">
              {options.borrowers.map((user) => (
                <option key={user.id} value={borrowerLabel(user)} />
              ))}
            </datalist>
          </FormField>
          <FormField
            label="Due date"
            id="due-date"
            required
            error={errors.dueDate}
          >
            <input
              className="form-control"
              id="due-date"
              type="date"
              min={options.today}
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={errors.dueDate ? "due-date-error" : undefined}
              disabled={submitting}
            />
          </FormField>
          <p>Default loan period: 14 days.</p>
          <button
            className="btn btn-primary"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Checking out..." : "Checkout"}
          </button>
        </form>
      )}
    </main>
  );
}

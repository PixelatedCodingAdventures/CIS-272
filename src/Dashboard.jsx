import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api";
import DataTable from "./components/DataTable";
import { LoadingState, Message } from "./components/Feedback";
import PageHeader from "./components/PageHeader";
import StatusBadge from "./components/StatusBadge";
import { summarizeDashboard } from "./utils/dashboard.mjs";
import { formatDate } from "./utils/dates.mjs";
import { formatDisplay } from "./utils/formatDisplay.mjs";

function LoanTable({ loans, emptyMessage, status }) {
  return (
    <DataTable isEmpty={loans.length === 0} emptyMessage={emptyMessage}>
      <thead>
        <tr>
          <th scope="col">Equipment</th>
          <th scope="col">Asset Tag</th>
          <th scope="col">Borrower</th>
          <th scope="col" className="cell-date">
            Due Date
          </th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {loans.map((loan) => (
          <tr key={loan.id}>
            <td>{loan.equipment_name}</td>
            <td>{loan.asset_tag}</td>
            <td>
              {loan.borrower_name}
              <br />
              <a href={`mailto:${loan.borrower_email}`}>
                {loan.borrower_email}
              </a>
            </td>
            <td className="cell-date">{formatDate(loan.due_date)}</td>
            <td>
              <StatusBadge status={status} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

export default function Dashboard({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const [equipment, loans] = await Promise.all([
          api("/equipment"),
          api("/loans/active"),
        ]);
        if (!cancelled) setData(summarizeDashboard(equipment, loans));
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = data && [
    ["Total equipment", data.totalEquipment],
    ["Available", data.available],
    ["Checked out", data.checkedOut],
    ["In maintenance", data.maintenance],
    ["Active loans", data.activeLoans],
    ["Overdue loans", data.overdue.length],
  ];

  return (
    <main className="page-container">
      <PageHeader
        title="Dashboard"
        description="Review equipment and loans that need attention."
      >
        <Link className="btn btn-primary" to="/checkout-equipment">
          New Checkout
        </Link>
      </PageHeader>
      <p>
        Logged in as: {user.name} ({formatDisplay(user.role)})
      </p>

      {error ? (
        <Message type="error">Unable to load the dashboard: {error}</Message>
      ) : !data ? (
        <LoadingState>Loading dashboard...</LoadingState>
      ) : (
        <>
          <section
            className="dashboard-stats"
            aria-label="Equipment and loan summary"
          >
            {counts.map(([label, count]) => (
              <div className="dashboard-stat" key={label}>
                <span>{label}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </section>

          <section
            className="dashboard-section"
            aria-labelledby="overdue-title"
          >
            <h2 id="overdue-title">Overdue loans</h2>
            <LoanTable
              loans={data.overdue}
              emptyMessage="There are no overdue loans."
              status="overdue"
            />
          </section>

          <section className="dashboard-section" aria-labelledby="due-title">
            <h2 id="due-title">Due this week</h2>
            <p>Loans due today through Sunday, based on the database date.</p>
            <LoanTable
              loans={data.dueThisWeek}
              emptyMessage="No loans are due through Sunday."
              status="active"
            />
          </section>
        </>
      )}
    </main>
  );
}

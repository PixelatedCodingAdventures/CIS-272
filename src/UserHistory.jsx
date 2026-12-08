import { useState } from "react";
import { formatDate } from "./utils/dates.mjs";

import { api } from "./api";


const UserHistory = () => {
  const [loans, setLoans] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [message, setMessage] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    borrower_id: 0,
  });

  const formatCondition = (condition) => {
    if (!condition) return "N/A";

    return condition;
  };

  const grabName = (id) => {
    const targetName = equipment.find((equipment) => equipment.id === id);

    return targetName?.name ?? "N/A";
  };

  const grabAssetTag = (id) => {
    const targetAssetTag = equipment.find((equipment) => equipment.id === id);

    return targetAssetTag?.asset_tag ?? "N/A";
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitted(true);
    setEquipment([]);
    setLoans([]);
    setMessage("Loading...");

    try {
      const loansData = await api(
        `/loans/borrower/history/${formData.borrower_id}`,
      );
      const equipmentData = await api("/equipment");

      setLoans(loansData);
      setEquipment(equipmentData);

      if (loansData.length === 0) {
        setMessage("User does not have any loan history.");
      } else {
        setMessage(null);
      }
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  // Sort checkout timestamps from newest to oldest.
  const sortedLoans = [...loans].sort((a, b) => {
    return b.checkout_date.localeCompare(a.checkout_date);
  });

  return (
    <div>
      <h2>User History</h2>

      <form onSubmit={handleSubmit}>
        <div>
          <label>User ID</label> -
          <input
            type="number"
            name="borrower_id"
            value={formData.borrower_id}
            onChange={handleChange}
          />
        </div>
        <button type="submit">Check</button>
      </form>

      {submitted && (
        <div>
          {message ? (
            <p>{message}</p>
          ) : (
            <table
              border="1"
              cellPadding="10"
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginBottom: "30px",
              }}
            >
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Equipment ID</th>
                  <th>Name</th>
                  <th>Asset Tag</th>
                  <th>Checkout Date</th>
                  <th>Due Date</th>
                  <th>Return Date</th>
                  <th>Return Condition</th>
                </tr>
              </thead>
              <tbody>
                {sortedLoans.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.equipment_id}</td>
                    <td>{grabName(item.equipment_id)}</td>
                    <td>{grabAssetTag(item.equipment_id)}</td>
                    <td>{formatDate(item.checkout_date)}</td>
                    <td>{formatDate(item.due_date)}</td>
                    <td>{formatDate(item.return_date)}</td>
                    <td>{formatCondition(item.return_condition)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default UserHistory;
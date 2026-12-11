const pool = require("../db");

exports.checkoutEquipment = async (req, res) => {
  let connection;
  let transactionStarted = false;
  try {
    const { equipment_id, borrower_id, due_date } = req.body;
    // Require a due date before attempting to create a loan.
    // Reject missing or empty values instead of allowing a database error.
    if (typeof due_date !== "string" || due_date.trim() === "") {
      return res.status(400).json({
        error: "A due date is required for equipment checkout.",
      });
    }

    // Verify the expected format before attempting to parse the date.
    // This prevents malformed input from reaching date conversion methods.
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(due_date)) {
      return res.status(400).json({
        error: "Due date must be a valid date in YYYY-MM-DD format.",
      });
    }

    const parsedDate = new Date(`${due_date}T00:00:00Z`);

    // Reject invalid calendar dates, including dates such as February 30.
    // Check parsing succeeded before converting the date back to a string.
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== due_date
    ) {
      return res.status(400).json({
        error: "Due date must be a valid date in YYYY-MM-DD format.",
      });
    }

    // Use the database calendar date to keep checkout validation
    // consistent with overdue calculations and database constraints.
    const [dateRows] = await pool.query("SELECT CURDATE() AS today");
    const today = dateRows[0].today;

    // Reject due dates that precede the checkout calendar date.
    if (due_date < today) {
      return res.status(400).json({
        error: "Due date cannot be earlier than today's date.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    // Check equipment availability and lock the row.
    const [equipmentRows] = await connection.execute(
      "SELECT * FROM equipment WHERE id = ? FOR UPDATE",
      [equipment_id],
    );

    if (equipmentRows.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({
        error: "Equipment not found.",
      });
    }

    if (equipmentRows[0].status !== "available") {
      await connection.rollback();
      transactionStarted = false;
      return res.status(409).json({
        error: "Equipment is not available.",
      });
    }

    // Lock the borrower while verifying eligibility for checkout.
    const [userRows] = await connection.execute(
      "SELECT * FROM users WHERE id = ? FOR UPDATE",
      [borrower_id],
    );

    if (userRows.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({
        error: "Borrower not found.",
      });
    }

    if (userRows[0].role !== "borrower" || !userRows[0].is_active) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(409).json({
        error: "Only active borrowers can receive equipment.",
      });
    }

    // Insert loan record.
    await connection.execute(
      `INSERT INTO loans
         (borrower_id, equipment_id, due_date)
         VALUES (?, ?, ?)`,
      [borrower_id, equipment_id, due_date],
    );

    // Update equipment status.
    await connection.execute("UPDATE equipment SET status = ? WHERE id = ?", [
      "checked_out",
      equipment_id,
    ]);

    await connection.commit();
    transactionStarted = false;

    return res.status(200).json({
      message: "Equipment checked out successfully!",
    });
  } catch (error) {
    console.error(error);

    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError);
      }
    }

    return res.status(500).json({
      error: "An internal server error occurred.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

async function getLoans(res, activeOnly) {
  try {
    const [loans] = await pool.query(
      `SELECT
         l.id,
         l.borrower_id,
         l.equipment_id,
         l.checkout_date,
         l.due_date,
         l.return_date,
         e.name AS equipment_name,
         e.asset_tag,
         u.name AS borrower_name,
         u.email AS borrower_email,
         (l.return_date IS NULL AND l.due_date < CURDATE()) AS is_overdue,
         (l.return_date IS NULL AND l.due_date >= CURDATE() AND
          l.due_date <= DATE_ADD(CURDATE(), INTERVAL (6 - WEEKDAY(CURDATE())) DAY)) AS due_this_week,
         CASE
           WHEN l.return_date IS NOT NULL THEN 'returned'
           WHEN l.due_date < CURDATE() THEN 'overdue'
           ELSE 'active'
         END AS status
       FROM loans AS l
       INNER JOIN equipment AS e ON l.equipment_id = e.id
       INNER JOIN users AS u ON l.borrower_id = u.id
       ${activeOnly ? "WHERE l.return_date IS NULL" : ""}
       ORDER BY l.checkout_date ASC`,
    );

    return res.status(200).json(loans);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "An internal server error occurred.",
    });
  }
}

exports.getActiveLoans = async (req, res) => getLoans(res, true);

exports.getAllLoans = async (req, res) => getLoans(res, false);

exports.getCheckoutOptions = async (req, res) => {
  try {
    const [[equipment], [borrowers], [dates]] = await Promise.all([
      pool.query(
        "SELECT id, name, asset_tag FROM equipment WHERE status = 'available' ORDER BY name, asset_tag",
      ),
      pool.query(
        "SELECT id, name, email FROM users WHERE role = 'borrower' AND is_active = 1 ORDER BY name, email",
      ),
      pool.query(
        "SELECT CURDATE() AS today, DATE_ADD(CURDATE(), INTERVAL 14 DAY) AS default_due_date",
      ),
    ]);

    return res.json({
      equipment,
      borrowers,
      today: dates[0].today,
      default_due_date: dates[0].default_due_date,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: "An internal server error occurred." });
  }
};

exports.returnEquipment = async (req, res) => {
  let connection;
  let transactionStarted = false;
  try {
    // Identify the specific loan selected by staff for check-in.
    const loanId = req.params.id;
    // Normalize the staff-recorded return condition.
    const condition =
      typeof req.body.condition === "string"
        ? req.body.condition.trim().toLowerCase()
        : "";

    // Optional notes describing damage, missing parts, or other issues.
    const conditionNotes = req.body.conditionNotes;
    // Validate the return condition before opening a database transaction.
    // Reject missing or non-string values to prevent toLowerCase() errors.
    if (typeof condition !== "string" || condition.trim() === "") {
      return res.status(400).json({
        error: "A valid return condition is required.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock the selected active loan to prevent concurrent returns.
    const [loanRows] = await connection.execute(
      "SELECT * FROM loans WHERE id = ? AND return_date IS NULL FOR UPDATE",
      [loanId],
    );

    if (loanRows.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({
        error: "No active loans with the id provided.",
      });
    }

    // Retrieve the equipment ID associated with the selected active loan.
    const equipmentId = loanRows[0].equipment_id;

    // Accept existing equipment conditions and the new check-in conditions.
    const validConditions = [
      "excellent",
      "good",
      "fair",
      "poor",
      "damaged",
      "working",
      "missing_parts",
    ];

    if (!validConditions.includes(condition)) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(400).json({
        error: "Invalid return condition.",
      });
    }

    // Condition notes are optional, but must be text when provided.
    if (
      conditionNotes !== undefined &&
      conditionNotes !== null &&
      typeof conditionNotes !== "string"
    ) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(400).json({
        error: "Condition notes must be text.",
      });
    }

    // Preserve the existing equipment condition when the selected
    // return condition is not supported by the equipment table.
    const equipmentCondition = [
      "excellent",
      "good",
      "fair",
      "poor",
      "damaged",
    ].includes(condition)
      ? condition
      : null;

    const equipmentStatus = ["poor", "damaged", "missing_parts"].includes(
      condition,
    )
      ? "maintenance"
      : "available";

    await connection.execute(
      `UPDATE equipment
   SET
     status = ?,
     equipment_condition = COALESCE(?, equipment_condition)
   WHERE id = ?`,
      [equipmentStatus, equipmentCondition, equipmentId],
    );

    // Record the return date, selected condition, and optional notes.
    // The generated active_equipment_id becomes NULL automatically.
    await connection.execute(
      `UPDATE loans
   SET
     return_date = NOW(),
     return_condition = ?,
     return_condition_notes = ?
   WHERE id = ? AND return_date IS NULL`,
      [condition, conditionNotes?.trim() || null, loanId],
    );

    await connection.commit();
    transactionStarted = false;

    return res.status(200).json({
      message: "Equipment returned successfully!",
    });
  } catch (error) {
    console.error(error);

    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError);
      }
    }

    return res.status(500).json({
      error: "An internal server error occurred.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

exports.getOverdueLoans = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
          l.*,
          e.name AS equipment_name,
          DATEDIFF(CURDATE(), l.due_date) AS days_overdue
       FROM loans l
       JOIN equipment e ON l.equipment_id = e.id
       WHERE l.due_date < CURDATE()
         AND l.return_date IS NULL
       ORDER BY days_overdue DESC, l.id ASC`,
    );

    return res.status(200).json(rows);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "An internal server error occurred.",
    });
  }
};

exports.getEquipmentHistory = async (req, res) => {
  try {
    const equipmentID = req.params.id;

    const [equipment] = await pool.execute(
      "SELECT id FROM equipment WHERE id = ?",
      [equipmentID],
    );

    if (equipment.length === 0) {
      return res.status(404).json({
        error: "Equipment not found.",
      });
    }

    const [history] = await pool.execute(
      `SELECT
          l.id,
          l.equipment_id,
          l.borrower_id,
          u.name AS borrower_name,
          l.checkout_date,
          l.due_date,
          l.return_date,
          l.return_condition,
          CASE
            WHEN l.return_date IS NULL THEN 'active'
            ELSE 'returned'
          END AS status
       FROM loans l
       JOIN users u ON l.borrower_id = u.id
       WHERE l.equipment_id = ?
       ORDER BY l.checkout_date DESC, l.id DESC`,
      [equipmentID],
    );

    return res.status(200).json(history);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "An internal server error occurred.",
    });
  }
};

exports.getBorrowerActiveLoans = async (req, res) => {
  try {
    const borrower_id = req.params.borrower_id;
    if (!borrower_id) {
      return res.status(400).json({ error: "A borrower id is required." });
    }
    const [loans] = await pool.execute(
      `SELECT * FROM loans WHERE borrower_id = ? AND active_equipment_id IS NOT NULL`,
      [borrower_id],
    );

    const [user] = await pool.execute("SELECT id FROM users WHERE id = ?", [
      borrower_id,
    ]);

    if (user.length === 0) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.status(200).json(loans);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "An internal server error occurred.",
    });
  }
};

exports.getBorrowerLoanHistory = async (req, res) => {
  try {
    const borrower_id = req.params.borrower_id;

    if (!borrower_id) {
      return res.status(400).json({
        error: "A borrower id is required.",
      });
    }

    const [user] = await pool.execute("SELECT id FROM users WHERE id = ?", [
      borrower_id,
    ]);

    const [loans] = await pool.execute(
      `SELECT * FROM loans WHERE borrower_id = ? ORDER BY checkout_date DESC`,
      [borrower_id],
    );

    if (user.length === 0) {
      return res.status(404).json({
        error: "User not found.",
      });
    }

    return res.status(200).json(loans);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "An internal server error occurred.",
    });
  }
};

// Retrieve active loans belonging to the authenticated borrower.
exports.getMyLoans = async (req, res) => {
  try {
    const borrowerId = req.user.id;

    const [rows] = await pool.execute(
      `SELECT
         e.name AS item_name,
         l.checkout_date,
         l.due_date,
         CASE
           WHEN l.return_date IS NOT NULL THEN 'returned'
           WHEN l.due_date < CURDATE() THEN 'overdue'
           ELSE 'active'
         END AS status
       FROM loans l
       JOIN equipment e ON e.id = l.equipment_id
       WHERE l.borrower_id = ?
         AND l.return_date IS NULL
       ORDER BY l.due_date ASC`,
      [borrowerId],
    );

    if (rows.length === 0) {
      return res.json({
        message: "You currently have no active loans.",
        loans: [],
      });
    }

    res.json({ loans: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch loans" });
  }
};

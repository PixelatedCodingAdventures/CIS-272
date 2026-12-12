const pool = require("../db");
const bcrypt = require("bcrypt");
const { ROLES } = require("../middleware/auth");

async function missingOrForbiddenUser(res, id) {
  const [rows] = await pool.execute("SELECT role FROM users WHERE id = ?", [
    id,
  ]);
  if (rows.length === 0) {
    return res.status(404).json({ error: "User not found" });
  }
  return res
    .status(403)
    .json({ error: "Only department leads can manage staff accounts" });
}

// Retrieve all users from the database.
async function getUsers(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT
          id,
          name,
          email,
          role,
          is_active,
          created_at
       FROM users
       ORDER BY id DESC`,
    );

    res.json(rows);
  } catch (error) {
    console.error("Database error:", error);

    res.status(500).json({
      error: "Failed to retrieve users",
    });
  }
}

// Create a new user with a securely hashed password.
async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        error: "All fields are required",
      });
    }

    if (!Object.values(ROLES).includes(role)) {
      return res.status(400).json({ error: "Invalid user data" });
    }
    if (req.user.role !== ROLES.DEPARTMENT_LEAD && role !== ROLES.BORROWER) {
      return res
        .status(403)
        .json({ error: "Only department leads can manage staff accounts" });
    }

    // Hash the password before storing it.
    const password_hash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute(
      `INSERT INTO users
         (name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`,
      [name, email, password_hash, role],
    );

    res.status(201).json({
      message: "User created successfully",
      userId: result.insertId,
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Email already exists",
      });
    }

    res.status(500).json({
      error: "Internal server error",
    });
  }
}

// Validate and update an existing user's information.
async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { name, email, role, is_active } = req.body;

    const validRoles = ["borrower", "lab_staff", "department_lead"];

    // Validate submitted user information.
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 100 ||
      typeof email !== "string" ||
      !email.trim() ||
      email.length > 255 ||
      !validRoles.includes(role) ||
      ![true, false, 0, 1].includes(is_active)
    ) {
      return res.status(400).json({
        error: "Invalid user data",
      });
    }

    if (req.user.role !== ROLES.DEPARTMENT_LEAD && role !== ROLES.BORROWER) {
      return res
        .status(403)
        .json({ error: "Only department leads can manage staff accounts" });
    }

    const [result] = await pool.execute(
      `UPDATE users
       SET name = ?,
           email = ?,
           role = ?,
           is_active = ?
       WHERE id = ?${req.user.role === ROLES.LAB_STAFF ? " AND role = 'borrower'" : ""}`,
      [name.trim(), email.trim(), role, Number(is_active), id],
    );

    if (result.affectedRows === 0) {
      if (req.user.role === ROLES.LAB_STAFF) {
        return await missingOrForbiddenUser(res, id);
      }
      return res.status(404).json({
        error: "User not found",
      });
    }

    res.json({
      message: "User updated successfully",
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Email already exists",
      });
    }

    res.status(500).json({
      error: "Failed to update user",
    });
  }
}

// Delete an existing user from the database.
async function deleteUser(req, res) {
  try {
    const { id } = req.params;

    if (
      !/^\d+$/.test(id) ||
      !Number.isSafeInteger(Number(id)) ||
      Number(id) <= 0
    ) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    if (Number(id) === req.user.id) {
      return res
        .status(403)
        .json({ error: "You cannot delete your own account" });
    }

    const [result] = await pool.execute(
      `DELETE FROM users WHERE id = ?${req.user.role === ROLES.LAB_STAFF ? " AND role = 'borrower'" : ""}`,
      [id],
    );

    if (result.affectedRows === 0) {
      if (req.user.role === ROLES.LAB_STAFF) {
        return await missingOrForbiddenUser(res, id);
      }
      return res.status(404).json({
        error: "User not found",
      });
    }

    res.json({
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to delete user",
    });
  }
}

// Export controller functions for the users router.
module.exports = {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
};

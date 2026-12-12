const pool = require("../db");

const ROLES = Object.freeze({
  BORROWER: "borrower",
  LAB_STAFF: "lab_staff",
  DEPARTMENT_LEAD: "department_lead",
});

const VALID_ROLES = Object.values(ROLES);

async function authenticate(req, res, next) {
  const session = req.session;
  if (!session || !Number.isInteger(session.userId) || session.userId <= 0) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const [rows] = await pool.execute(
      "SELECT role, is_active FROM users WHERE id = ?",
      [session.userId],
    );
    const user = rows[0];
    if (!user || !user.is_active) {
      return session.destroy((error) => {
        if (error) {
          console.error("Failed to revoke session:", error);
          return res.status(500).json({ error: "Failed to revoke session" });
        }
        res.clearCookie("equipment.sid", { path: "/" });
        return res.status(401).json({ error: "Authentication required" });
      });
    }
    if (!VALID_ROLES.includes(user.role)) {
      return res.status(403).json({ error: "Unrecognized role" });
    }

    req.user = { id: session.userId, role: user.role };
    return next();
  } catch (error) {
    console.error("Failed to authenticate session:", error);
    return res.status(500).json({ error: "Failed to authenticate session" });
  }
}

function requireRole(...allowed) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden: insufficient role" });
    }
    next();
  };
}

module.exports = { ROLES, authenticate, requireRole };

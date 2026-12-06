const express = require("express");
const router = express.Router();

const { ROLES, requireRole } = require("../middleware/auth");

const {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
} = require("../controllers/userControllers");

// Retrieve all users.
router.get("/", requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD), getUsers);

// Create a new user.
router.post(
  "/",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  createUser,
);

// Update an existing user.
router.put(
  "/:id",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  updateUser,
);

// Delete an existing user.
router.delete(
  "/:id",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  deleteUser,
);

module.exports = router;

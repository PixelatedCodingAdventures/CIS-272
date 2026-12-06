const express = require("express");
const router = express.Router();

const { ROLES, requireRole } = require("../middleware/auth");

const {
  getEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} = require("../controllers/equipmentControllers");

const { getEquipmentHistory } = require("../controllers/loanControllers");

// Temporary authentication test endpoint.
router.get("/test", async (req, res) => {
  console.log(req.session.userId);
  res.send("test");
});

// Temporary role authorization test endpoint.
router.get(
  "/test2",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  async (req, res) => {
    console.log(req.session.userId);
    res.send("test2");
  },
);

// Retrieve all equipment.
router.get("/", getEquipment);

// Retrieve loan history for a specific equipment item.
router.get(
  "/:id/history",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  getEquipmentHistory,
);

// Add new equipment.
router.post(
  "/",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  createEquipment,
);

// Update existing equipment.
router.put(
  "/:id",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  updateEquipment,
);

// Delete existing equipment.
router.delete(
  "/:id",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  deleteEquipment,
);

module.exports = router;

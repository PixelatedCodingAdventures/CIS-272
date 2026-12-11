const express = require("express");
const router = express.Router();

const { ROLES, requireRole } = require("../middleware/auth");

const {
  getMyLoans,
  getActiveLoans,
  getAllLoans,
  getCheckoutOptions,
  getOverdueLoans,
  getBorrowerActiveLoans,
  getBorrowerLoanHistory,
  checkoutEquipment,
  returnEquipment,
} = require("../controllers/loanControllers");

// Retrieve the authenticated borrower's active loans.
router.get("/my", requireRole(ROLES.BORROWER), getMyLoans);

router.get(
  "/",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  getAllLoans,
);

router.get(
  "/checkout-options",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  getCheckoutOptions,
);

// Retrieve all active equipment loans.
router.get(
  "/active",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  getActiveLoans,
);

// Retrieve all overdue equipment loans.
router.get(
  "/overdue",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  getOverdueLoans,
);

// Retrieve active loans for a specific borrower.
router.get(
  "/borrower/:borrower_id",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  getBorrowerActiveLoans,
);

// Retrieve loan history for a specific borrower.
router.get(
  "/borrower/history/:borrower_id",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  getBorrowerLoanHistory,
);

// Check out equipment to a borrower.
router.post(
  "/checkout",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  checkoutEquipment,
);

// Check in previously borrowed equipment.
router.patch(
  "/:id/return",
  requireRole(ROLES.LAB_STAFF, ROLES.DEPARTMENT_LEAD),
  returnEquipment,
);

module.exports = router;

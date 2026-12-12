import test from "node:test";
import assert from "node:assert/strict";
import { summarizeDashboard } from "../src/utils/dashboard.mjs";

test("summarizes equipment and separates and sorts loans needing attention", () => {
  const equipment = [
    { status: "available" },
    { status: "checked_out" },
    { status: "maintenance" },
    { status: "retired" },
  ];
  const loans = [
    { id: 1, due_date: "2026-12-09", is_overdue: 1, due_this_week: 0 },
    { id: 2, due_date: "2026-12-13", is_overdue: 0, due_this_week: 1 },
    { id: 3, due_date: "2026-12-10", is_overdue: 0, due_this_week: 1 },
    { id: 4, due_date: "2026-12-14", is_overdue: 0, due_this_week: 0 },
    { id: 5, due_date: "2026-12-08", is_overdue: 1, due_this_week: 0 },
  ];

  const result = summarizeDashboard(equipment, loans);

  assert.deepEqual(
    {
      totalEquipment: result.totalEquipment,
      available: result.available,
      checkedOut: result.checkedOut,
      maintenance: result.maintenance,
      activeLoans: result.activeLoans,
    },
    {
      totalEquipment: 4,
      available: 1,
      checkedOut: 1,
      maintenance: 1,
      activeLoans: 5,
    },
  );
  assert.deepEqual(
    result.overdue.map((loan) => loan.id),
    [5, 1],
  );
  assert.deepEqual(
    result.dueThisWeek.map((loan) => loan.id),
    [3, 2],
  );
  assert.deepEqual(
    loans.map((loan) => loan.id),
    [1, 2, 3, 4, 5],
  );
});

test("summarizes empty equipment and loan lists", () => {
  assert.deepEqual(summarizeDashboard([], []), {
    totalEquipment: 0,
    available: 0,
    checkedOut: 0,
    maintenance: 0,
    activeLoans: 0,
    overdue: [],
    dueThisWeek: [],
  });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  findEquipment,
  sortLoansByCheckoutDate,
} from "../src/utils/loanDisplay.mjs";

test("finds equipment by ID or returns undefined when missing", () => {
  const equipment = [
    { id: 1, name: "Laptop" },
    { id: 2, name: "Camera" },
  ];

  assert.equal(findEquipment(equipment, 2), equipment[1]);
  assert.equal(findEquipment(equipment, 3), undefined);
});

test("sorts checkout dates newest first without changing the original loans", () => {
  const loans = [
    { id: 1, checkout_date: "2026-11-01 09:00:00" },
    { id: 2, checkout_date: "2026-11-05 10:00:00" },
    { id: 3, checkout_date: "2026-11-05 08:00:00" },
  ];

  assert.deepEqual(
    sortLoansByCheckoutDate(loans).map((loan) => loan.id),
    [2, 3, 1],
  );
  assert.deepEqual(
    loans.map((loan) => loan.id),
    [1, 2, 3],
  );
  assert.deepEqual(sortLoansByCheckoutDate([]), []);
});

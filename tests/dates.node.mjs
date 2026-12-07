import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { formatDate, formatDateTime } from "../src/utils/dates.mjs";

describe("Shared date formatting", () => {
  test("formats a calendar due date correctly", () => {
    assert.equal(formatDate("2026-11-05"), "Nov 5, 2026");
  });

  test("preserves the calendar date from a database timestamp", () => {
    assert.equal(formatDate("2026-11-05 23:30:00"), "Nov 5, 2026");
  });

  test("returns the default fallback for missing dates", () => {
    assert.equal(formatDate(null), "N/A");
  });

  test("preserves checkout and return timestamps", () => {
    assert.equal(
      formatDateTime("2026-11-05 14:30:00"),
      "Nov 5, 2026, 14:30:00",
    );
  });

  test("supports a custom fallback for active loans", () => {
    assert.equal(formatDateTime(null, "Not Returned"), "Not Returned");
  });
});

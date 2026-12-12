/**
 * @jest-environment node
 */
const {
  getOverdueLoans,
  getEquipmentHistory,
  returnEquipment,
  checkoutEquipment,
  getActiveLoans,
  getBorrowerActiveLoans,
  getBorrowerLoanHistory,
} = require("../controllers/loanControllers");

const db = require("../db");
const makeMockRes = require("../helpers/makeMockRes");

function getFutureDate(days = 60) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().split("T")[0];
}

jest.mock("../db");

describe("Test for loanControllers.js", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetAllMocks();
    // Mock the database calendar date used during checkout validation.
    db.query.mockImplementation(async (sql) => {
      if (sql === "SELECT CURDATE() AS today") {
        return [[{ today: getFutureDate(0) }], []];
      }
    });
    // Suppress expected server error logs during controller unit tests.
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    jest.clearAllMocks();
    jest.resetAllMocks();
    // Restore the original console.error function after each test.
    jest.restoreAllMocks();
  });

  test("Database failure returns 500 for getOverdueLoans", async () => {
    const req = {};
    let res = makeMockRes();
    await getOverdueLoans(req, res);

    res.json.mock.calls[0][0];

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test("Database failure returns 500 for getEquipmentHistory", async () => {
    const req = {};
    let res = makeMockRes();
    await getEquipmentHistory(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test("Database failure returns 500 for checkoutEquipment", async () => {
    const req = {};
    let res = makeMockRes();
    await checkoutEquipment(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test("Database failure returns 500 for returnEquipment", async () => {
    const req = {};
    let res = makeMockRes();
    await returnEquipment(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  test("Database failure returns 500 for getBorrowerActiveLoans", async () => {
    db.execute.mockRejectedValueOnce(new Error("Database connection failed"));
    const req = { params: { borrower_id: 25 } };
    const res = makeMockRes();
    await getBorrowerActiveLoans(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: "An internal server error occurred.",
    });
    expect(db.execute).toHaveBeenCalledTimes(1);
  });

  test("Database failure returns 500 for getBorrowerLoanHistory", async () => {
    db.execute.mockRejectedValueOnce(new Error("Database connection failed"));
    const req = { params: { borrower_id: 25 } };
    const res = makeMockRes();
    await getBorrowerLoanHistory(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: "An internal server error occurred.",
    });
    expect(db.execute).toHaveBeenCalledTimes(1);
  });
  (test("getOverdueLoans grabs all overdue loans", async () => {
    const mockData = [
      [
        {
          id: 19,
          borrower_id: 579,
          equipment_id: 19,
          checkout_date: "2026-09-20 00:00:00",
          due_date: getFutureDate(60),
          return_date: null,
          return_condition: null,
          active_equipment_id: 19,
        },
        {
          id: 20,
          borrower_id: 975,
          equipment_id: 20,
          checkout_date: "2026-09-30 00:00:00",
          due_date: getFutureDate(60),
          return_date: null,
          return_condition: null,
          active_equipment_id: 20,
        },
      ],
    ];

    const expectedData = [
      {
        id: 19,
        borrower_id: 579,
        equipment_id: 19,
        checkout_date: "2026-09-20 00:00:00",
        due_date: getFutureDate(60),
        return_date: null,
        return_condition: null,
        active_equipment_id: 19,
      },
      {
        id: 20,
        borrower_id: 975,
        equipment_id: 20,
        checkout_date: "2026-09-30 00:00:00",
        due_date: getFutureDate(60),
        return_date: null,
        return_condition: null,
        active_equipment_id: 20,
      },
    ];

    db.query.mockResolvedValue(mockData);
    const req = {};
    let res = makeMockRes();
    await getOverdueLoans(req, res);

    const body = res.json.mock.calls[0][0];

    expect(res.status).toHaveBeenCalledWith(200);
    expect(body).toEqual(expectedData);
  }),
    test("getEquipmentHistory throws 404 when it finds specified equipment id doesnt exist in db", async () => {
      db.execute.mockResolvedValue([[]]);

      const req = {
        params: {
          id: 19,
        },
      };
      let res = makeMockRes();
      await getEquipmentHistory(req, res);

      const body = res.json.mock.calls[0][0];

      expect(res.status).toHaveBeenCalledWith(404);
      expect(body).toEqual({ error: "Equipment not found." });
    }));

  test("getEquipmentHistory returns 200 when equipment has no loan history", async () => {
    db.execute
      .mockResolvedValueOnce([
        [
          {
            id: 19,
            name: "test",
            asset_tag: "testing",
            description: "a test for api calls",
            status: "checked_out",
            equipment_condition: "good",
            created_at: "2026-10-21 00:00:00",
            updated_at: "2026-10-23 00:00:00",
          },
        ],
      ])
      .mockResolvedValueOnce([[]]);

    const req = {
      params: {
        id: 19,
      },
    };
    let res = makeMockRes();
    await getEquipmentHistory(req, res);

    const body = res.json.mock.calls[0][0];

    expect(res.status).toHaveBeenCalledWith(200);

    expect(body).toEqual([]);
  });

  test("getEquipmentHistory grabs all records for a specific id", async () => {
    const expectedData = [
      {
        id: 19,
        borrower_id: 579,
        equipment_id: 19,
        checkout_date: "2026-09-20 00:00:00",
        due_date: getFutureDate(60),
        return_date: null,
        return_condition: null,
        active_equipment_id: 19,
      },
    ];

    db.execute
      .mockResolvedValueOnce([
        [
          {
            id: 19,
            name: "test",
            asset_tag: "testing",
            description: "a test for api calls",
            status: "checked_out",
            equipment_condition: "good",
            created_at: "2026-10-21 00:00:00",
            updated_at: "2026-10-23 00:00:00",
          },
        ],
      ])
      .mockResolvedValueOnce([
        [
          {
            id: 19,
            borrower_id: 579,
            equipment_id: 19,
            checkout_date: "2026-09-20 00:00:00",
            due_date: getFutureDate(60),
            return_date: null,
            return_condition: null,
            active_equipment_id: 19,
          },
        ],
      ]);

    const req = {
      params: {
        id: 19,
      },
    };
    let res = makeMockRes();
    await getEquipmentHistory(req, res);

    const body = res.json.mock.calls[0][0];

    expect(body).toEqual(expectedData);
    expect(db.execute).toHaveBeenCalledTimes(2);
  });

  test("returnEquipment returns 404 for no active loans with specific id", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([[]]),
    });

    await db.getConnection();

    const req = {
      params: {
        // Use a nonexistent loan ID to verify the 404 response.
        id: 999,
      },
      body: {
        condition: "good",
      },
    };

    let res = makeMockRes();
    await returnEquipment(req, res);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(404);
    expect(body).toEqual({ error: "No active loans with the id provided." });
  });
  test("returnEquipment returns 400 for invalid condition", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 612,
            borrower_id: 25,
            equipment_id: 19,
            checkout_date: "2026-10-23 00:00:00",
            due_date: getFutureDate(60),
            return_date: null,
            return_condition: null,
            active_equipment_id: 19,
            created_at: "2026-10-23 00:00:00",
            updated_at: "2026-10-23 00:00:00",
          },
        ],
      ]),
    });

    await db.getConnection();

    const req = {
      params: {
        // Identify the loan using its primary key, not the equipment ID.
        id: 612,
      },
      body: {
        condition: "goo",
      },
    };

    let res = makeMockRes();
    await returnEquipment(req, res);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(400);
    expect(body).toEqual({
      error: "Invalid return condition.",
    });
  });
  test("returnEquipment returns checked out equipment", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 612,
            borrower_id: 25,
            equipment_id: 19,
            checkout_date: "2026-10-23 00:00:00",
            due_date: getFutureDate(60),
            return_date: null,
            return_condition: null,
            active_equipment_id: 19,
            created_at: "2026-10-23 00:00:00",
            updated_at: "2026-10-23 00:00:00",
          },
        ],
      ]),
    });

    await db.getConnection();

    const req = {
      params: {
        // Identify the loan using its primary key, not the equipment ID.
        id: 612,
      },
      body: {
        condition: "good",
      },
    };

    let res = makeMockRes();
    await returnEquipment(req, res);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(200);
    expect(body).toEqual({ message: "Equipment returned successfully!" });

    // Retrieve the mocked database connection used during check-in.
    const connection = await db.getConnection();

    // Working equipment becomes available and keeps its equipment condition.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE equipment"),
      ["available", "good", 19],
    );

    // Verify the loan was completed using its primary key.
    // No condition notes were supplied, so the database receives NULL.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE loans"),
      ["good", null, 612],
    );

    // Verify both updates were committed successfully.
    expect(connection.commit).toHaveBeenCalledTimes(1);

    // Verify the database connection was released.
    expect(connection.release).toHaveBeenCalledTimes(1);
  });

  test("returnEquipment records missing parts and condition notes", async () => {
    // Simulate an active loan for equipment being returned.
    const connection = {
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 613,
            borrower_id: 25,
            equipment_id: 20,
            return_date: null,
          },
        ],
      ]),
    };

    db.getConnection = jest.fn().mockResolvedValue(connection);

    const req = {
      params: { id: 613 },
      body: {
        condition: "missing_parts",
        conditionNotes: "Power adapter is missing.",
      },
    };

    const res = makeMockRes();

    await returnEquipment(req, res);

    // Confirm the check-in succeeded.
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Equipment returned successfully!",
    });

    // Missing parts require repair, while the existing equipment condition
    // remains unchanged because missing_parts is a loan return condition.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE equipment"),
      ["maintenance", null, 20],
    );

    // The loan records the exact return condition and optional notes.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE loans"),
      ["missing_parts", "Power adapter is missing.", 613],
    );

    // Both updates must complete within the transaction.
    expect(connection.commit).toHaveBeenCalledTimes(1);
    expect(connection.rollback).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
  });

  test("returnEquipment accepts working condition without notes", async () => {
    // Simulate an active loan being returned in working condition.
    const connection = {
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 614,
            borrower_id: 25,
            equipment_id: 21,
            return_date: null,
          },
        ],
      ]),
    };

    db.getConnection = jest.fn().mockResolvedValue(connection);

    const req = {
      params: { id: 614 },
      body: {
        condition: "working",
      },
    };

    const res = makeMockRes();

    await returnEquipment(req, res);

    // Verify the check-in succeeded.
    expect(res.status).toHaveBeenCalledWith(200);

    // Working equipment is available, while its existing equipment condition
    // remains unchanged because working is a loan return condition.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE equipment"),
      ["available", null, 21],
    );

    // Verify the loan records "working" with NULL notes.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE loans"),
      ["working", null, 614],
    );

    // Verify the transaction completed successfully.
    expect(connection.commit).toHaveBeenCalledTimes(1);
    expect(connection.rollback).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
  });

  test("returnEquipment records damaged condition and notes", async () => {
    // Simulate an active loan for equipment returned damaged.
    const connection = {
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 615,
            borrower_id: 25,
            equipment_id: 22,
            return_date: null,
          },
        ],
      ]),
    };

    db.getConnection = jest.fn().mockResolvedValue(connection);

    const req = {
      params: { id: 615 },
      body: {
        condition: "damaged",
        conditionNotes: "Screen cracked during checkout.",
      },
    };

    const res = makeMockRes();

    await returnEquipment(req, res);

    // Verify the check-in succeeded.
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Equipment returned successfully!",
    });

    // Damaged equipment remains unavailable for checkout while it is repaired.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE equipment"),
      ["maintenance", "damaged", 22],
    );

    // Verify both the return condition and notes are recorded.
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE loans"),
      ["damaged", "Screen cracked during checkout.", 615],
    );

    // Verify the transaction completed successfully.
    expect(connection.commit).toHaveBeenCalledTimes(1);
    expect(connection.rollback).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
  });

  test("returnEquipment rejects non-text condition notes", async () => {
    // Simulate an active loan before validating condition notes.
    const connection = {
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 616,
            borrower_id: 25,
            equipment_id: 23,
            return_date: null,
          },
        ],
      ]),
    };

    db.getConnection = jest.fn().mockResolvedValue(connection);

    const req = {
      params: { id: 616 },
      body: {
        condition: "damaged",
        conditionNotes: 12345, // Invalid: notes must be text.
      },
    };

    const res = makeMockRes();

    await returnEquipment(req, res);

    // Verify the request is rejected.
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: "Condition notes must be text.",
    });

    // Only the initial loan lookup should execute.
    expect(connection.execute).toHaveBeenCalledTimes(1);
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("SELECT * FROM loans"),
      [616],
    );

    // Verify the transaction is rolled back and the connection released.
    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
  });

  test("checkoutEquipment throws 404 for equipment not found", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([[]]),
    });

    await db.getConnection();

    const req = {
      body: {
        equipment_id: 19,
        borrower_id: 25,
        due_date: getFutureDate(60),
      },
    };

    let res = makeMockRes();
    await checkoutEquipment(req, res);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(404);
    expect(body).toEqual({ error: "Equipment not found." });
  });

  test("checkoutEquipment throws 409 for equipment being checked out", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 19,
            name: "test",
            asset_tag: "testing",
            description: "a test for api calls",
            status: "checked_out",
            equipment_condition: "good",
            created_at: "2026-10-21 00:00:00",
            updated_at: "2026-10-23 00:00:00",
          },
        ],
      ]),
    });

    await db.getConnection();

    const req = {
      body: {
        equipment_id: 19,
        borrower_id: 25,
        // Use a valid future due date to test the equipment availability check.
        due_date: getFutureDate(60),
      },
    };

    let res = makeMockRes();
    await checkoutEquipment(req, res);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(409);
    expect(body).toEqual({ error: "Equipment is not available." });
  });

  test("checkoutEquipment rejects equipment marked for maintenance", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest.fn().mockResolvedValueOnce([
        [
          {
            id: 20,
            name: "Damaged equipment",
            asset_tag: "DAMAGED-001",
            status: "maintenance",
            equipment_condition: "damaged",
          },
        ],
      ]),
    });

    const req = {
      body: {
        equipment_id: 20,
        borrower_id: 25,
        due_date: getFutureDate(60),
      },
    };

    const res = makeMockRes();
    await checkoutEquipment(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: "Equipment is not available.",
    });
  });

  test("checkoutEquipment throws 404 for user not being found", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest
        .fn()
        .mockResolvedValueOnce([
          [
            {
              id: 19,
              name: "test",
              asset_tag: "testing",
              description: "a test for api calls",
              status: "available",
              equipment_condition: "good",
              created_at: "2026-10-21 00:00:00",
              updated_at: "2026-10-23 00:00:00",
            },
          ],
        ])
        .mockResolvedValueOnce([[]]),
    });

    await db.getConnection();

    const req = {
      body: {
        equipment_id: 19,
        borrower_id: 25,
        // Use a valid future due date so the test reaches borrower validation.
        due_date: getFutureDate(60),
      },
    };

    let res = makeMockRes();
    await checkoutEquipment(req, res);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(404);
    expect(body).toEqual({ error: "Borrower not found." });
  });

  test("checkoutEquipment checks out available equipment to existing user", async () => {
    db.getConnection = jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest
        .fn()
        .mockResolvedValueOnce([
          [
            {
              id: 19,
              name: "test",
              asset_tag: "testing",
              description: "a test for api calls",
              status: "available",
              equipment_condition: "good",
              created_at: "2026-10-21 00:00:00",
              updated_at: "2026-10-23 00:00:00",
            },
          ],
        ])
        .mockResolvedValueOnce([
          [
            {
              id: 25,
              name: "John Doe",
              email: "JohnDoe@test.com",
              password_hash: "password",
              role: "borrower",
              is_active: 1,
              created_at: "2026-10-21 00:00:00",
              updated_at: "2026-10-21 00:00:00",
            },
          ],
        ]),
    });

    await db.getConnection();

    const req = {
      body: {
        equipment_id: 19,
        borrower_id: 25,
        // Use a valid future due date to test a successful equipment checkout.
        due_date: getFutureDate(60),
      },
    };

    let res = makeMockRes();
    await checkoutEquipment(req, res);

    const body = res.json.mock.calls[0][0];
    expect(res.status).toHaveBeenCalledWith(200);
    expect(body).toEqual({ message: "Equipment checked out successfully!" });
  });

  test.each([
    ["inactive borrower", { role: "borrower", is_active: 0 }],
    ["staff member", { role: "lab_staff", is_active: 1 }],
  ])("checkoutEquipment rejects an %s", async (description, user) => {
    const connection = {
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
      execute: jest
        .fn()
        .mockResolvedValueOnce([[{ status: "available" }]])
        .mockResolvedValueOnce([[user]]),
    };
    db.getConnection.mockResolvedValue(connection);

    const res = makeMockRes();
    await checkoutEquipment(
      { body: { equipment_id: 1, borrower_id: 2, due_date: getFutureDate() } },
      res,
    );

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: "Only active borrowers can receive equipment.",
    });
    expect(connection.rollback).toHaveBeenCalled();
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.execute).toHaveBeenCalledTimes(2);
  });

  test("getActiveLoans returns active loans with equipment and borrower details", async () => {
    // Simulate an active loan returned by the database.
    const activeLoans = [
      {
        id: 612,
        borrower_id: 25,
        equipment_id: 19,
        checkout_date: "2026-10-23 00:00:00",
        due_date: "2026-11-27",
        equipment_name: "Laptop",
        asset_tag: "LAP-019",
        borrower_name: "John Doe",
      },
    ];

    db.query.mockResolvedValueOnce([activeLoans]);

    const req = {};
    const res = makeMockRes();

    await getActiveLoans(req, res);

    // Verify successful retrieval and the expected loan details.
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(activeLoans);

    // Verify that only loans without a return date are requested.
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE l.return_date IS NULL"),
    );
  });

  test("getActiveLoans returns 500 when the database query fails", async () => {
    // Simulate a database failure during active-loan retrieval.
    db.query.mockRejectedValueOnce(new Error("Database connection failed"));

    const req = {};
    const res = makeMockRes();

    await getActiveLoans(req, res);

    // Verify that database errors do not expose internal details.
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: "An internal server error occurred.",
    });
  });

  test("getBorrowerActiveLoans returns 400 for missing borrower id", async () => {
    const res = makeMockRes();
    await getBorrowerActiveLoans({ params: {} }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: "A borrower id is required.",
    });
    expect(db.execute).not.toHaveBeenCalled();
  });

  test("getBorrowerActiveLoans returns 200 when user has no loans", async () => {
    db.execute
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 25 }], []]);

    const res = makeMockRes();
    await getBorrowerActiveLoans({ params: { borrower_id: 25 } }, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([]);
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      "SELECT id FROM users WHERE id = ?",
      [25],
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      "SELECT * FROM loans WHERE borrower_id = ? AND active_equipment_id IS NOT NULL",
      [25],
    );
  });

  test("getBorrowerActiveLoans returns 404 when user does not exist", async () => {
    db.execute.mockResolvedValueOnce([[], []]).mockResolvedValueOnce([[], []]);

    const res = makeMockRes();
    await getBorrowerActiveLoans({ params: { borrower_id: 25 } }, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "User not found." });
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      "SELECT id FROM users WHERE id = ?",
      [25],
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      "SELECT * FROM loans WHERE borrower_id = ? AND active_equipment_id IS NOT NULL",
      [25],
    );
  });

  test("getBorrowerActiveLoans returns loans for an existing user", async () => {
    const mockData = [
      {
        id: 803,
        borrower_id: 25,
        equipment_id: 19,
        checkout_date: "2026-11-07 15:09:46",
        due_date: "2026-11-08",
        return_date: null,
        return_condition: null,
        active_equipment_id: 19,
        created_at: "2026-11-07 15:09:46",
        updated_at: "2026-11-07 15:09:46",
        return_condition_notes: null,
      },
    ];

    db.execute
      .mockResolvedValueOnce([mockData, []])
      .mockResolvedValueOnce([[{ id: 25 }], []]);

    const res = makeMockRes();
    await getBorrowerActiveLoans({ params: { borrower_id: 25 } }, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockData);
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      "SELECT id FROM users WHERE id = ?",
      [25],
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      "SELECT * FROM loans WHERE borrower_id = ? AND active_equipment_id IS NOT NULL",
      [25],
    );
  });

  test("getBorrowerLoanHistory returns 400 for missing borrower id", async () => {
    const res = makeMockRes();
    await getBorrowerLoanHistory({ params: {} }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: "A borrower id is required.",
    });
    expect(db.execute).not.toHaveBeenCalled();
  });

  test("getBorrowerLoanHistory returns 200 when user has no loans", async () => {
    db.execute
      .mockResolvedValueOnce([[{ id: 25 }], []])
      .mockResolvedValueOnce([[], []]);

    const res = makeMockRes();
    await getBorrowerLoanHistory({ params: { borrower_id: 25 } }, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([]);
    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      "SELECT id FROM users WHERE id = ?",
      [25],
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      "SELECT * FROM loans WHERE borrower_id = ? ORDER BY checkout_date DESC",
      [25],
    );
  });

  test("getBorrowerLoanHistory returns 404 when user does not exist", async () => {
    db.execute.mockResolvedValueOnce([[], []]).mockResolvedValueOnce([[], []]);

    const res = makeMockRes();
    await getBorrowerLoanHistory({ params: { borrower_id: 25 } }, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "User not found." });
    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      "SELECT id FROM users WHERE id = ?",
      [25],
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      "SELECT * FROM loans WHERE borrower_id = ? ORDER BY checkout_date DESC",
      [25],
    );
  });

  test("getBorrowerLoanHistory returns loans for an existing user", async () => {
    const mockData = [
      {
        id: 804,
        borrower_id: 25,
        equipment_id: 392,
        checkout_date: "2026-10-13 18:12:56",
        due_date: "2026-10-23",
        return_date: null,
        return_condition: null,
        active_equipment_id: 392,
        created_at: "2026-11-12 19:12:56",
        updated_at: "2026-11-12 19:12:56",
        return_condition_notes: null,
      },
    ];

    db.execute
      .mockResolvedValueOnce([[{ id: 25 }], []])
      .mockResolvedValueOnce([mockData, []]);

    const res = makeMockRes();
    await getBorrowerLoanHistory({ params: { borrower_id: 25 } }, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockData);
    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      "SELECT id FROM users WHERE id = ?",
      [25],
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      "SELECT * FROM loans WHERE borrower_id = ? ORDER BY checkout_date DESC",
      [25],
    );
  });
});

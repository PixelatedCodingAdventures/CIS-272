jest.mock("../db", () => ({
  query: jest.fn().mockResolvedValue([[], []]),
  execute: jest.fn(),
  end: jest.fn(),
}));
jest.mock("connect-sqlite3", () => (session) => session.MemoryStore);
jest.mock("bcrypt", () => ({ compare: jest.fn().mockResolvedValue(true) }));

const request = require("supertest");
const app = require("../app");
const pool = require("../db");

let currentUser;
let executeResult = [[], []];

async function as(role, id) {
  const agent = request.agent(app);
  currentUser = {
    id,
    name: "Test User",
    email: "user@example.com",
    password_hash: "hash",
    role,
    is_active: 1,
  };
  pool.execute.mockImplementation(async (sql) => {
    if (sql.includes("FROM users") && sql.includes("WHERE email = ?")) {
      return [[currentUser], []];
    }
    if (sql === "SELECT role, is_active FROM users WHERE id = ?") {
      return [currentUser ? [currentUser] : [], []];
    }
    return executeResult;
  });
  const login = await agent.post("/login").send({
    email: "user@example.com",
    password: "password",
  });
  expect(login.statusCode).toBe(200);
  return agent;
}

describe("Role-based access control", () => {
  beforeEach(() => {
    currentUser = null;
    executeResult = [[], []];
  });

  test("missing credentials return 401", async () => {
    expect((await request(app).get("/loans/my")).statusCode).toBe(401);
    expect((await request(app).get("/users")).statusCode).toBe(401);
    expect((await request(app).get("/loans")).statusCode).toBe(401);
    expect((await request(app).get("/loans/checkout-options")).statusCode).toBe(
      401,
    );
  });

  test("identity headers cannot authenticate a request", async () => {
    const res = await request(app)
      .get("/loans/my")
      .set("X-User-Id", "1")
      .set("X-User-Role", "borrower");
    expect(res.statusCode).toBe(401);
  });

  test("unknown role returns 403", async () => {
    const user = await as("hacker", 1);
    const res = await user.get("/loans/my");
    expect(res.statusCode).toBe(403);
  });

  test("borrower can view own loans, scoped to their id", async () => {
    const borrower = await as("borrower", 7);
    const res = await borrower.get("/loans/my");

    expect(res.statusCode).toBe(200);

    const [sql, params] = pool.execute.mock.calls.at(-1);

    expect(params).toEqual([7]);
    expect(sql).toContain("JOIN equipment e ON e.id = l.equipment_id");
    expect(sql).toContain("e.name AS item_name");
    expect(sql).toContain("l.borrower_id = ?");
    expect(sql).toContain("l.return_date IS NULL");
  });

  test("borrower cannot access staff-only endpoints", async () => {
    const borrower = await as("borrower", 1);

    expect((await borrower.get("/users")).statusCode).toBe(403);
    expect((await borrower.get("/loans/active")).statusCode).toBe(403);
    expect((await borrower.get("/loans/overdue")).statusCode).toBe(403);
    expect((await borrower.get("/loans")).statusCode).toBe(403);
    expect((await borrower.get("/loans/checkout-options")).statusCode).toBe(
      403,
    );
    expect((await borrower.get("/loans/borrower/2")).statusCode).toBe(403);
    expect((await borrower.get("/loans/borrower/history/2")).statusCode).toBe(
      403,
    );
  });

  test("revokes inactive and deleted sessions and applies role changes immediately", async () => {
    const staff = await as("lab_staff", 2);
    expect((await staff.get("/users")).statusCode).toBe(200);

    currentUser.role = "borrower";
    expect((await staff.get("/users")).statusCode).toBe(403);
    currentUser.is_active = 0;
    expect((await staff.get("/loans/my")).statusCode).toBe(401);
    currentUser.is_active = 1;
    expect((await staff.get("/loans/my")).statusCode).toBe(401);

    const deletedStaff = await as("lab_staff", 3);
    currentUser = null;
    expect((await deletedStaff.get("/loans/my")).statusCode).toBe(401);
  });

  test("fails closed when the session account cannot be checked", async () => {
    const staff = await as("lab_staff", 2);
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      pool.execute.mockRejectedValueOnce(new Error("Database unavailable"));
      const response = await staff.get("/users");
      expect(response.statusCode).toBe(500);
      expect(response.body.error).toBe("Failed to authenticate session");
    } finally {
      log.mockRestore();
    }
  });

  test("session check revokes a deleted or inactive account session", async () => {
    const staff = await as("lab_staff", 2);
    pool.execute.mockResolvedValueOnce([[], []]);
    expect((await staff.get("/session")).body).toEqual({
      loggedIn: false,
      user: null,
    });
    expect((await staff.get("/users")).statusCode).toBe(401);
  });

  test("lab staff can access staff-only endpoints", async () => {
    const staff = await as("lab_staff", 2);
    expect((await staff.get("/users")).statusCode).toBe(200);
    expect((await staff.get("/loans/active")).statusCode).toBe(200);
    expect((await staff.get("/loans/overdue")).statusCode).toBe(200);
  });

  test("lab staff cannot use borrower loan endpoint", async () => {
    const staff = await as("lab_staff", 2);
    expect((await staff.get("/loans/my")).statusCode).toBe(403);
  });

  test("department lead can access staff-only endpoints", async () => {
    const lead = await as("department_lead", 3);
    expect((await lead.get("/users")).statusCode).toBe(200);
    expect((await lead.get("/loans/active")).statusCode).toBe(200);
    expect((await lead.get("/loans/overdue")).statusCode).toBe(200);
  });

  test.each(["lab_staff", "department_lead"])(
    "%s can access loan management and checkout options",
    async (role) => {
      const staff = await as(role, 2);

      expect((await staff.get("/loans")).statusCode).toBe(200);

      pool.query
        .mockResolvedValueOnce([[{ id: 1, name: "Camera" }], []])
        .mockResolvedValueOnce([[{ id: 2, name: "Borrower" }], []])
        .mockResolvedValueOnce([
          [{ today: "2026-01-01", default_due_date: "2026-01-15" }],
          [],
        ]);
      const options = await staff.get("/loans/checkout-options");

      expect(options.statusCode).toBe(200);
      expect(options.body).toEqual({
        equipment: [{ id: 1, name: "Camera" }],
        borrowers: [{ id: 2, name: "Borrower" }],
        today: "2026-01-01",
        default_due_date: "2026-01-15",
      });
    },
  );
});

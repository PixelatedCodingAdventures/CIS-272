const request = require("supertest");
const app = require("../app");
const pool = require("../db");

describe("Skeleton application", () => {
  test("GET / returns the application response", async () => {
    const response = await request(app).get("/");

    expect(response.statusCode).toBe(200);
    expect(response.text).toBe("Equipment Checkout API");
  });

  test("GET /health reports app and database are up", async () => {
    const response = await request(app).get("/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.app).toBe("up");
    expect(response.body.database).toBe("up");
  });

  afterAll(async () => {
    await pool.end();
  });

  test("Application refuses to start without SESSION_SECRET", () => {
    const originalSecret = process.env.SESSION_SECRET;

    try {
      delete process.env.SESSION_SECRET;

      jest.isolateModules(() => {
        expect(() => require("../app")).toThrow(
          "SESSION_SECRET environment variable must be set",
        );
      });
    } finally {
      process.env.SESSION_SECRET = originalSecret;
    }
  });

  test("Application database pool rejects multiple SQL statements", async () => {
    await expect(pool.query("SELECT 1; SELECT 2")).rejects.toMatchObject({
      code: "ER_PARSE_ERROR",
    });
  });
});

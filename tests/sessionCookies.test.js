jest.mock("../db", () => ({
  query: jest.fn(),
  execute: jest.fn().mockResolvedValue([
    [
      {
        id: 1,
        name: "Test User",
        email: "user@example.com",
        password_hash: "hash",
        role: "borrower",
        is_active: 1,
      },
    ],
    [],
  ]),
  end: jest.fn(),
}));

jest.mock("connect-sqlite3", () => (session) => session.MemoryStore);
jest.mock("bcrypt", () => ({
  compare: jest.fn().mockResolvedValue(true),
}));

const request = require("supertest");

const originalValue = process.env.SECURE_COOKIES;

function createApp(secureCookies) {
  process.env.SECURE_COOKIES = String(secureCookies);

  let app;

  jest.isolateModules(() => {
    app = require("../app");
  });

  return app;
}

afterEach(() => {
  if (originalValue === undefined) {
    delete process.env.SECURE_COOKIES;
  } else {
    process.env.SECURE_COOKIES = originalValue;
  }
});

describe("Session cookie security", () => {
  const credentials = {
    email: "user@example.com",
    password: "password",
  };

  test("Local HTTP login issues a non-secure session cookie", async () => {
    const app = createApp(false);

    const response = await request(app).post("/login").send(credentials);

    expect(response.statusCode).toBe(200);

    const cookie = response.headers["set-cookie"][0];

    expect(cookie).toContain("equipment.sid=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).not.toMatch(/;\s*Secure\b/i);
  });

  test("HTTPS login issues a secure session cookie", async () => {
    const app = createApp(true);

    const response = await request(app)
      .post("/login")
      .set("X-Forwarded-Proto", "https")
      .send(credentials);

    expect(response.statusCode).toBe(200);

    const cookie = response.headers["set-cookie"][0];

    expect(cookie).toContain("equipment.sid=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toMatch(/;\s*Secure\b/i);
  });

  test("HTTP requests do not receive secure session cookies", async () => {
    const app = createApp(true);

    const response = await request(app).post("/login").send(credentials);

    expect(response.statusCode).toBe(200);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });
});

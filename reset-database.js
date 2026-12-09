require("dotenv").config();

const pool = require("./db");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);

async function resetDatabase() {
  let connection;

  try {
    // Require database reset to be explicitly enabled
    if (process.env.ALLOW_DATABASE_RESET !== "true") {
      throw new Error("Database reset is disabled.");
    }

    // Prevent resetting the production database
    if (process.env.NODE_ENV === "production") {
      throw new Error("Cannot reset the production database.");
    }

    // Require command-line confirmation
    if (process.argv[2] !== "RESET") {
      throw new Error("Usage: node reset-database.js RESET");
    }

    console.log("Starting database reset...");

    connection = await pool.getConnection();

    // Get all tables from equipment_checkout
    const [tables] = await connection.query(`
      SELECT TABLE_NAME
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = 'equipment_checkout'
      AND TABLE_TYPE = 'BASE TABLE'
    `);

    // Disable foreign key checks
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");

    try {
      // Delete every table
      for (const table of tables) {
        const tableName = table.TABLE_NAME;

        await connection.query("DROP TABLE IF EXISTS ??.??", [
          "equipment_checkout",
          tableName,
        ]);

        console.log(`Deleted table: ${tableName}`);
      }
    } finally {
      // Re-enable foreign key checks
      await connection.query("SET FOREIGN_KEY_CHECKS = 1");
    }

    connection.release();
    connection = null;

    // Execute migrate.js
    console.log("Running migrations...");

    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      [path.join(__dirname, "migrate.js")],
      {
        cwd: __dirname,
        env: process.env,
      },
    );

    console.log(stdout);

    if (stderr) {
      console.error(stderr);
    }

    console.log("Database successfully reset and migrations run.");
    console.log("Run seed.js to seed. (npm run seed) ");
  } catch (error) {
    console.error("Database reset failed:", error.message);

    process.exitCode = 1;
  } finally {
    if (connection) {
      connection.release();
    }

    await pool.end();
  }
}

resetDatabase();

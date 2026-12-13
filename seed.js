require("dotenv").config();

const fs = require("fs");
const path = require("path");
const pool = require("./db");

async function seedDatabase() {
  let connection;

  try {
    // Prevent seeding in production
    if (process.env.NODE_ENV === "production") {
      throw new Error("Cannot seed the production database.");
    }

    connection = await pool.getConnection();

    const seedFolder = path.join(__dirname, "seed");

    // Get all SQL files in alphabetical order
    const files = fs
      .readdirSync(seedFolder)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    console.log("Starting database seeding...");

    await connection.beginTransaction();

    for (const file of files) {
      const filePath = path.join(seedFolder, file);

      const sql = fs.readFileSync(filePath, "utf8");

      if (!sql.trim()) {
        continue;
      }

      console.log(`Executing seed file: ${file}`);

      const statements = sql
        .split(";")
        .map((statement) => statement.trim())
        .filter(Boolean);

      for (const statement of statements) {
        await connection.query(statement);
      }

      console.log(`Completed: ${file}`);
    }

    await connection.commit();

    console.log("Database successfully seeded.");
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Database seeding failed:", error.message);

    process.exitCode = 1;
  } finally {
    if (connection) {
      connection.release();
    }

    await pool.end();
  }
}

seedDatabase();

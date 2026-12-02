
import { pool } from "../config/db.js";

async function testDatabaseConnection() {
  try {
    const result = await pool.query(
      "SELECT current_database() AS database_name, NOW() AS server_time"
    );

    console.log("Successfully connected to Neon PostgreSQL!");
    console.log("Database:", result.rows[0].database_name);
    console.log("Server time:", result.rows[0].server_time);
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testDatabaseConnection();

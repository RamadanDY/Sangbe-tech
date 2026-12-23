import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { pool } from "./db.js";

// Applies sql/schema.sql. Safe to run many times, so the API runs it at startup and the database
// always matches the code.
const here = dirname(fileURLToPath(import.meta.url));

export async function migrate() {
  const sql = readFileSync(join(here, "..", "sql", "schema.sql"), "utf8");
  await pool.query(sql);
}

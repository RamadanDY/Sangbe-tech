import { migrate } from "../migrate.js";
import { pool } from "../db.js";

await migrate();
console.log("Database schema is up to date.");
await pool.end();

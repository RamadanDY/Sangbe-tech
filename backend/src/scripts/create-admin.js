import { pool } from "../db.js";
import { hashPassword } from "../auth.js";

// Usage: npm run admin:create -- <username> <password>
const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 10) {
  console.error("Usage: npm run admin:create -- <username> <password (at least 10 characters)>");
  process.exit(1);
}

const hash = await hashPassword(password);
await pool.query(
  `INSERT INTO admins (username, password_hash) VALUES ($1, $2)
   ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
  [username.trim().toLowerCase(), hash],
);
console.log(`Admin "${username.trim().toLowerCase()}" is saved. Sign in at /admin/login.`);
await pool.end();

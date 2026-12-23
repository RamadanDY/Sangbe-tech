import { randomBytes, scrypt, createHash, timingSafeEqual } from "node:crypto";
import { pool } from "./db.js";

const SESSION_HOURS = 12;

function scryptAsync(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

// Stored as "scrypt$<salt hex>$<hash hex>".
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const key = await scryptAsync(password, Buffer.from(saltHex, "hex"));
  const expected = Buffer.from(hashHex, "hex");
  return key.length === expected.length && timingSafeEqual(key, expected);
}

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_.-]{2,39}$/

const sha256 = (text) => createHash("sha256").update(text).digest("hex");

export async function createSession(username) {
  const token = randomBytes(32).toString("hex");
  await pool.query(
    "INSERT INTO admin_sessions (token_hash, username, expires_at) VALUES ($1, $2, now() + make_interval(hours => $3))",
    [sha256(token), username, SESSION_HOURS],
  );
  return token;
}

export async function deleteSession(token) {
  await pool.query("DELETE FROM admin_sessions WHERE token_hash = $1", [sha256(token)]);
}

// Express middleware: requires a valid "Authorization: Bearer <token>" header.
export async function requireAdmin(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return res.status(401).json({ error: "Sign in to continue." });
  const { rows } = await pool.query(
    "SELECT username FROM admin_sessions WHERE token_hash = $1 AND expires_at > now()",
    [sha256(token)],
  );
  if (rows.length === 0) return res.status(401).json({ error: "Your session has ended. Sign in again." });
  req.admin = { username: rows[0].username, token };
  next();
}

// ---------- customer accounts ----------

const CUSTOMER_SESSION_HOURS = 24 * 30;

export async function createCustomerSession(customerId) {
  const token = randomBytes(32).toString("hex");
  await pool.query(
    "INSERT INTO customer_sessions (token_hash, customer_id, expires_at) VALUES ($1, $2, now() + make_interval(hours => $3))",
    [sha256(token), customerId, CUSTOMER_SESSION_HOURS],
  );
  return token;
}

export async function deleteCustomerSession(token) {
  await pool.query("DELETE FROM customer_sessions WHERE token_hash = $1", [sha256(token)]);
}

export function bearerToken(req) {
  const header = req.get("authorization") || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

// Finds the signed-in customer for a token, or null.
export async function customerFromToken(token) {
  if (!token) return null;
  const { rows } = await pool.query(
    `SELECT c.id, c.name, c.email, c.phone FROM customer_sessions s JOIN customers c ON c.id = s.customer_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  return rows[0] ?? null;
}

// Express middleware: requires a signed-in customer.
export async function requireCustomer(req, res, next) {
  const token = bearerToken(req);
  const customer = await customerFromToken(token);
  if (!customer) return res.status(401).json({ error: "Sign in to see your account." });
  req.customer = { ...customer, token };
  next();
}

// Verification links last 24 hours. Only a hash is stored, like session tokens.
export async function createVerificationToken(customerId) {
  const token = randomBytes(32).toString("hex");
  await pool.query("DELETE FROM email_verifications WHERE customer_id = $1", [customerId]);
  await pool.query(
    "INSERT INTO email_verifications (token_hash, customer_id, expires_at) VALUES ($1, $2, now() + interval '24 hours')",
    [sha256(token), customerId],
  );
  return token;
}

export function sha256Of(text) {
  return sha256(text);
}

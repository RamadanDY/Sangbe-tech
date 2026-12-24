import express from "express";
import helmet from "helmet";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { checkDatabase, databaseProblem, pool, withTransaction } from "./db.js";
import { sendVerificationEmail, sendPasswordResetEmail } from "./mailer.js";
import { migrate } from "./migrate.js";
import {
  bearerToken,
  createCustomerSession,
  createSession,
  createVerificationToken,
  customerFromToken,
  deleteCustomerSession,
  deleteSession,
  hashPassword,
  requireAdmin,
  requireCustomer,
  sha256Of,
  USERNAME_PATTERN,
  verifyPassword,
} from "./auth.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
const port = Number(process.env.PORT) || 3000;

const CATEGORIES = ["gaming", "accessories", "audio"];
const ORDER_STATUSES = ["Pending", "Confirmed", "Ready", "Completed", "Cancelled"];
const FULFILMENT = ["pickup", "delivery"];
const PAYMENT = ["mobile-money", "cash", "paystack"];

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || "";

// Verify a Paystack transaction by its reference. Returns the amount in pesewa and status.
async function verifyPaystack(reference) {
  if (!PAYSTACK_SECRET_KEY) throw new HttpError(503, "Paystack is not configured yet.");
  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
  });
  if (!res.ok) throw new HttpError(502, "Could not verify payment. Please try again.");
  const json = await res.json();
  if (!json.status || !json.data) throw new HttpError(400, "Payment could not be verified.");
  return {
    status: json.data.status,
    amount: json.data.amount,
    currency: json.data.currency,
    reference: json.data.reference,
    email: json.data.customer?.email,
  };
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const fail = (status, message) => {
  throw new HttpError(status, message);
};

// Security headers.
app.use(helmet({ contentSecurityPolicy: false }));

// Trust one proxy layer (nginx, Cloudflare) so req.ip is the real client.
app.set("trust proxy", 1);

app.use(express.json({ limit: "4mb" }));

// ---------- helpers ----------

function toProduct(row) {
  return {
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    brand: row.brand,
    category: row.category,
    price: row.price,
    stock: row.stock,
    alertAt: row.alert_at,
    image: row.image,
    gallery: row.gallery,
    summary: row.summary,
    specs: row.specs,
    included: row.included,
  };
}

function toOrder(row, lines) {
  return {
    id: row.id,
    status: row.status,
    createdAt: row.created_at,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      fulfilment: row.fulfilment,
      address: row.address,
      payment: row.payment,
      zone: row.delivery_zone,
    },
    deliveryFee: row.delivery_fee,
    paymentStatus: row.payment_status,
    paymentReference: row.payment_reference,
    lines,
    total: row.total,
  };
}

const cleanText = (v, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isInt = (v, min, max = Number.MAX_SAFE_INTEGER) => Number.isInteger(v) && v >= min && v <= max;

// Turns a product body into validated column values. `partial` allows updating only some fields.
function parseProductBody(body, partial = false) {
  const out = {};
  const has = (k) => Object.prototype.hasOwnProperty.call(body, k);
  const text = (k, col, required) => {
    if (!has(k)) return required && !partial ? fail(400, `${k} is required.`) : null;
    const v = cleanText(body[k], k === "summary" ? 2000 : 200);
    if (required && !v) fail(400, `${k} cannot be empty.`);
    out[col] = v;
  };
  text("name", "name", true);
  text("shortName", "short_name", false);
  text("brand", "brand", false);
  text("image", "image", true);
  text("summary", "summary", false);
  if (has("name") && !out.short_name && !partial) out.short_name = out.name;
  if (has("category")) {
    if (!CATEGORIES.includes(body.category)) fail(400, "Choose a valid category.");
    out.category = body.category;
  }
  if (has("price")) {
    if (!isInt(body.price, 1, 10_000_000)) fail(400, "Price must be a whole number of cedis.");
    out.price = body.price;
  }
  if (has("stock")) {
    if (!isInt(body.stock, 0, 1_000_000)) fail(400, "Stock must be a whole number, 0 or more.");
    out.stock = body.stock;
  }
  if (has("alertAt")) {
    if (!isInt(body.alertAt, 0, 1_000_000)) fail(400, "Low stock alert must be a whole number, 0 or more.");
    out.alert_at = body.alertAt;
  }
  if (has("gallery")) {
    if (!Array.isArray(body.gallery)) fail(400, "Gallery must be a list.");
    out.gallery = JSON.stringify(body.gallery.slice(0, 10));
  }
  if (has("specs")) {
    if (!Array.isArray(body.specs)) fail(400, "Specs must be a list.");
    out.specs = JSON.stringify(body.specs.slice(0, 50).map(([k, v]) => [cleanText(k, 80), cleanText(v, 200)]));
  }
  if (has("included")) {
    if (!Array.isArray(body.included)) fail(400, "What's in the box must be a list.");
    out.included = JSON.stringify(body.included.slice(0, 30).map((i) => cleanText(i, 200)).filter(Boolean));
  }
  return out;
}

const orderId = () => `SB-${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString("hex").toUpperCase()}`;

// ---------- public API ----------

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.get("/api/products", async (_req, res) => {
  const { rows } = await pool.query("SELECT * FROM products ORDER BY created_at, slug");
  res.json({ products: rows.map(toProduct) });
});

app.get("/api/delivery-zones", async (_req, res) => {
  const { rows } = await pool.query("SELECT name, fee FROM delivery_zones ORDER BY sort_order, name");
  res.json({ zones: rows });
});

app.get("/api/products/:slug", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM products WHERE slug = $1", [req.params.slug]);
  if (rows.length === 0) fail(404, "Product not found.");
  res.json({ product: toProduct(rows[0]) });
});

// Places an order. Prices and stock are checked here, not trusted from the browser.
app.post("/api/orders", requireCustomer, async (req, res) => {
  const body = req.body ?? {};
  const c = body.customer ?? {};
  const customer = {
    name: cleanText(c.name, 120),
    phone: cleanText(c.phone, 30),
    fulfilment: c.fulfilment,
    address: cleanText(c.address, 300),
    payment: c.payment,
  };
  if (!customer.name) fail(400, "Enter your full name.");
  if (customer.phone.replace(/\D/g, "").length < 9) fail(400, "Enter a phone number with at least 9 digits.");
  if (!FULFILMENT.includes(customer.fulfilment)) fail(400, "Choose pickup or delivery.");
  if (customer.fulfilment === "delivery" && !customer.address) fail(400, "Enter a delivery address.");
  let zone = null;
  if (customer.fulfilment === "delivery") {
    const chosen = cleanText(c.zone, 80);
    const { rows: [found] } = await pool.query("SELECT name, fee FROM delivery_zones WHERE name = $1", [chosen]);
    if (!found) fail(400, "Choose your delivery area from the list.");
    zone = found;
  }
  if (!PAYMENT.includes(customer.payment)) fail(400, "Choose a payment method.");
  if (!Array.isArray(body.lines) || body.lines.length === 0) fail(400, "Your cart is empty.");

  // Merge duplicate lines and validate quantities.
  const wanted = new Map();
  for (const l of body.lines) {
    if (typeof l?.slug !== "string" || !isInt(l.qty, 1, 50)) fail(400, "Each item needs a product and a quantity from 1 to 50.");
    wanted.set(l.slug, (wanted.get(l.slug) ?? 0) + l.qty);
  }

  const signedIn = req.customer;

  // For Paystack, verify the transaction reference before taking stock.
  let paystack = null;
  if (customer.payment === "paystack") {
    const reference = cleanText(body.paystackReference, 120);
    if (!reference) fail(400, "Payment reference is missing.");
    paystack = await verifyPaystack(reference);
    if (paystack.status !== "success") fail(400, "This payment did not go through. Please try again.");
    // Make sure this reference has not been used for another order.
    const { rows: used } = await pool.query("SELECT id FROM orders WHERE payment_reference = $1", [reference]);
    if (used.length) fail(409, "This payment has already been used.");
  }

  const order = await withTransaction(async (client) => {
    const slugs = [...wanted.keys()];
    // Lock the product rows so two checkouts can't both take the last item.
    const { rows: products } = await client.query("SELECT * FROM products WHERE slug = ANY($1) FOR UPDATE", [slugs]);
    const bySlug = new Map(products.map((p) => [p.slug, p]));

    let total = 0;
    const lines = [];
    for (const [slug, qty] of wanted) {
      const p = bySlug.get(slug);
      if (!p) fail(400, "One of the items is no longer sold. Please review your cart.");
      if (qty > p.stock) {
        fail(409, p.stock === 0 ? `${p.short_name} is out of stock.` : `Only ${p.stock} of ${p.short_name} left.`);
      }
      total += p.price * qty;
      lines.push({ slug, name: p.short_name, price: p.price, qty });
    }

    // A delivery fee is added when the area has one. Areas without a fee are confirmed on WhatsApp.
    const fee = zone?.fee ?? null;
    total += fee ?? 0;

    // For Paystack, check the amount paid matches the cart total (both in pesewa).
    if (paystack) {
      const totalPesewa = total * 100;
      if (paystack.currency !== "GHS") fail(400, "The payment currency does not match (expected GHS).");
      if (paystack.amount < totalPesewa) fail(400, `Payment is short. Expected GH₵ ${total}.`);
    }

    const id = orderId();
    const paymentStatus = paystack ? "paid" : "unpaid";
    const paymentReference = paystack?.reference ?? null;
    const { rows: [row] } = await client.query(
      `INSERT INTO orders (id, customer_name, customer_phone, fulfilment, address, payment, total, customer_id, delivery_zone, delivery_fee, payment_status, payment_reference)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [id, customer.name, customer.phone, customer.fulfilment, customer.address, customer.payment, total, signedIn?.id ?? null, zone?.name ?? null, fee, paymentStatus, paymentReference],
    );
    for (const l of lines) {
      await client.query(
        "INSERT INTO order_lines (order_id, product_slug, name, price, qty) VALUES ($1, $2, $3, $4, $5)",
        [id, l.slug, l.name, l.price, l.qty],
      );
      await client.query("UPDATE products SET stock = stock - $2, updated_at = now() WHERE slug = $1", [l.slug, l.qty]);
    }
    return toOrder(row, lines);
  });

  res.status(201).json({ order });
});

// ---------- admin API ----------

// Sign-in limit: after 5 wrong passwords for the same username from the same address, block that pair for 15 minutes.
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

function attemptKey(req, username) {
  return `${req.ip}|${username}`;
}

async function assertNotLocked(key) {
  const { rows } = await pool.query(
    "SELECT CEIL(EXTRACT(EPOCH FROM (locked_until - now())) / 60) AS minutes FROM login_attempts WHERE attempt_key = $1 AND locked_until > now()",
    [key],
  );
  if (rows.length) fail(429, `Too many wrong passwords. Try again in ${rows[0].minutes} minute(s).`);
}

async function recordFailure(key) {
  await pool.query(
    `INSERT INTO login_attempts (attempt_key, failures) VALUES ($1, 1)
     ON CONFLICT (attempt_key) DO UPDATE SET
       failures = CASE WHEN login_attempts.failures + 1 >= $2 THEN 0 ELSE login_attempts.failures + 1 END,
       locked_until = CASE WHEN login_attempts.failures + 1 >= $2 THEN now() + make_interval(mins => $3) ELSE login_attempts.locked_until END`,
    [key, MAX_FAILURES, LOCK_MINUTES],
  );
}

app.post("/api/admin/login", async (req, res) => {
  const username = cleanText(req.body?.username, 60).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const key = attemptKey(req, username);
  await assertNotLocked(key);

  const { rows } = await pool.query("SELECT password_hash FROM admins WHERE username = $1", [username]);
  // Same message for a wrong username and a wrong password.
  const ok = rows.length > 0 && password && (await verifyPassword(password, rows[0].password_hash));
  if (!ok) {
    await recordFailure(key);
    fail(401, "Username or password is not right.");
  }
  await pool.query("DELETE FROM login_attempts WHERE attempt_key = $1", [key]);
  const token = await createSession(username);
  res.json({ token, username });
});

app.post("/api/admin/logout", requireAdmin, async (req, res) => {
  await deleteSession(req.admin.token);
  res.status(204).end();
});

app.get("/api/admin/me", requireAdmin, (req, res) => res.json({ username: req.admin.username }));

app.get("/api/admin/products", requireAdmin, async (_req, res) => {
  const { rows } = await pool.query("SELECT * FROM products ORDER BY created_at, slug");
  res.json({ products: rows.map(toProduct) });
});

app.post("/api/admin/products", requireAdmin, async (req, res) => {
  const values = parseProductBody(req.body ?? {});
  const slug = cleanText(req.body?.slug, 80).toLowerCase() || slugFrom(values.name);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(400, "The web address (slug) may only use letters, numbers and dashes.");
  const v = {
    shortName: values.short_name ?? values.name,
    brand: "Sangbe Tech",
    category: "gaming",
    price: 0,
    stock: 0,
    alert_at: 3,
    gallery: "[]",
    summary: "",
    specs: "[]",
    included: "[]",
    ...values,
  };
  if (!values.price) fail(400, "Price must be a whole number of cedis.");
  try {
    const { rows } = await pool.query(
      `INSERT INTO products (slug, name, short_name, brand, category, price, stock, alert_at, image, gallery, summary, specs, included)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
      [slug, v.name, v.shortName, v.brand, v.category, v.price, v.stock, v.alert_at, v.image, v.gallery, v.summary, v.specs, v.included],
    );
    res.status(201).json({ product: toProduct(rows[0]) });
  } catch (err) {
    if (err.code === "23505") fail(409, "A product with this web address already exists.");
    throw err;
  }
});

app.put("/api/admin/products/:slug", requireAdmin, async (req, res) => {
  const values = parseProductBody(req.body ?? {}, true);
  const columns = Object.keys(values);
  if (columns.length === 0) fail(400, "Nothing to update.");
  const sets = columns.map((c, i) => `${c} = $${i + 2}`);
  const params = [req.params.slug, ...columns.map((c) => values[c])];
  const { rows } = await pool.query(
    `UPDATE products SET ${sets.join(", ")}, updated_at = now() WHERE slug = $1 RETURNING *`,
    params,
  );
  if (rows.length === 0) fail(404, "Product not found.");
  res.json({ product: toProduct(rows[0]) });
});

app.delete("/api/admin/products/:slug", requireAdmin, async (req, res) => {
  const { rowCount } = await pool.query("DELETE FROM products WHERE slug = $1", [req.params.slug]);
  if (rowCount === 0) fail(404, "Product not found.");
  res.status(204).end();
});

app.get("/api/admin/orders", requireAdmin, async (_req, res) => {
  const { rows: orderRows } = await pool.query("SELECT * FROM orders ORDER BY created_at DESC LIMIT 500");
  const ids = orderRows.map((o) => o.id);
  const { rows: lineRows } = ids.length
    ? await pool.query("SELECT * FROM order_lines WHERE order_id = ANY($1) ORDER BY id", [ids])
    : { rows: [] };
  const linesByOrder = new Map();
  for (const l of lineRows) {
    if (!linesByOrder.has(l.order_id)) linesByOrder.set(l.order_id, []);
    linesByOrder.get(l.order_id).push({ slug: l.product_slug, name: l.name, price: l.price, qty: l.qty });
  }
  res.json({ orders: orderRows.map((o) => toOrder(o, linesByOrder.get(o.id) ?? [])) });
});

app.patch("/api/admin/orders/:id", requireAdmin, async (req, res) => {
  const status = req.body?.status;
  if (!ORDER_STATUSES.includes(status)) fail(400, "Choose a valid order status.");
  const order = await withTransaction(async (client) => {
    const { rows: [row] } = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [req.params.id]);
    if (!row) fail(404, "Order not found.");
    const oldStatus = row.status;
    if (oldStatus === status) return toOrder(row, []);
    await client.query("UPDATE orders SET status = $1 WHERE id = $2", [status, row.id]);
    row.status = status;
    const { rows: lineRows } = await client.query(
      "SELECT product_slug AS slug, name, price, qty FROM order_lines WHERE order_id = $1", [row.id]);
    // Restore stock when cancelling a non-cancelled order.
    if (status === "Cancelled" && oldStatus !== "Cancelled") {
      for (const l of lineRows) {
        await client.query("UPDATE products SET stock = stock + $2, updated_at = now() WHERE slug = $1", [l.slug, l.qty]);
      }
    }
    // Deduct stock again if un-cancelling (rare, but keeps it consistent).
    if (oldStatus === "Cancelled" && status !== "Cancelled") {
      for (const l of lineRows) {
        const { rows: [prod] } = await client.query("SELECT stock FROM products WHERE slug = $1 FOR UPDATE", [l.slug]);
        if (!prod || prod.stock < l.qty) fail(409, `Not enough stock to restore this order (${l.slug}).`);
        await client.query("UPDATE products SET stock = stock - $2, updated_at = now() WHERE slug = $1", [l.slug, l.qty]);
      }
    }
    return toOrder(row, lineRows);
  });
  res.json({ order });
});

// ---------- walk-in sales (finance) ----------

// Day, week and month start at midnight in Ghana time.
const GHANA_START = (unit) => `date_trunc('${unit}', now() AT TIME ZONE 'Africa/Accra') AT TIME ZONE 'Africa/Accra'`;

function toSale(row, lines) {
  return {
    id: Number(row.id),
    customerName: row.customer_name,
    payment: row.payment,
    total: row.total,
    amountReceived: row.amount_received,
    note: row.note,
    createdAt: row.created_at,
    lines,
  };
}

async function salesWithLines(where = "", params = []) {
  const { rows: saleRows } = await pool.query(`SELECT * FROM sales ${where} ORDER BY created_at DESC, id DESC LIMIT 300`, params);
  const ids = saleRows.map((s) => s.id);
  const { rows: lineRows } = ids.length
    ? await pool.query("SELECT * FROM sale_lines WHERE sale_id = ANY($1) ORDER BY id", [ids])
    : { rows: [] };
  const linesBySale = new Map();
  for (const l of lineRows) {
    const key = String(l.sale_id);
    if (!linesBySale.has(key)) linesBySale.set(key, []);
    linesBySale.get(key).push({ slug: l.product_slug, name: l.name, price: l.price, qty: l.qty });
  }
  return saleRows.map((s) => toSale(s, linesBySale.get(String(s.id)) ?? []));
}

app.get("/api/admin/sales", requireAdmin, async (_req, res) => {
  // Money collected: walk-in sales, plus online orders that have been marked Completed.
  const { rows: [t] } = await pool.query(`
    WITH collected AS (
      SELECT created_at, total, 'walk-in' AS source FROM sales
      UNION ALL
      SELECT created_at, total, 'online' AS source FROM orders WHERE status = 'Completed'
    )
    SELECT
      COALESCE(SUM(total) FILTER (WHERE created_at >= ${GHANA_START("day")}), 0) AS today,
      COALESCE(SUM(total) FILTER (WHERE created_at >= ${GHANA_START("week")}), 0) AS week,
      COALESCE(SUM(total) FILTER (WHERE created_at >= ${GHANA_START("month")}), 0) AS month,
      COALESCE(SUM(total), 0) AS all_time,
      COALESCE(SUM(total) FILTER (WHERE source = 'walk-in'), 0) AS walk_in,
      COALESCE(SUM(total) FILTER (WHERE source = 'online'), 0) AS online,
      COUNT(*) AS count
    FROM collected`);
  res.json({
    sales: await salesWithLines(),
    summary: {
      today: Number(t.today),
      week: Number(t.week),
      month: Number(t.month),
      allTime: Number(t.all_time),
      walkIn: Number(t.walk_in),
      online: Number(t.online),
      count: Number(t.count),
    },
  });
});

app.post("/api/admin/sales", requireAdmin, async (req, res) => {
  const body = req.body ?? {};
  const customerName = cleanText(body.customerName, 120);
  const note = cleanText(body.note, 300);
  if (!PAYMENT.includes(body.payment)) fail(400, "Choose cash or mobile money.");
  if (!Array.isArray(body.lines) || body.lines.length === 0) fail(400, "Add at least one product to the sale.");
  const isCash = body.payment === "cash";
  const amountReceived = isCash && body.amountReceived != null && body.amountReceived !== "" ? Number(body.amountReceived) : null;
  if (isCash && !isInt(amountReceived, 0)) fail(400, "Enter the amount the customer paid in cash.");

  const wanted = new Map();
  for (const l of body.lines) {
    if (typeof l?.slug !== "string" || !isInt(l.qty, 1, 500)) fail(400, "Each item needs a product and a quantity from 1 to 500.");
    wanted.set(l.slug, (wanted.get(l.slug) ?? 0) + l.qty);
  }

  const sale = await withTransaction(async (client) => {
    const { rows: products } = await client.query("SELECT * FROM products WHERE slug = ANY($1) FOR UPDATE", [[...wanted.keys()]]);
    const bySlug = new Map(products.map((p) => [p.slug, p]));

    let total = 0;
    const lines = [];
    for (const [slug, qty] of wanted) {
      const p = bySlug.get(slug);
      if (!p) fail(400, "One of the products is no longer sold. Please pick it again.");
      if (qty > p.stock) {
        fail(409, p.stock === 0 ? `${p.short_name} is out of stock.` : `Only ${p.stock} of ${p.short_name} left.`);
      }
      total += p.price * qty;
      lines.push({ slug, name: p.short_name, price: p.price, qty });
    }

    if (isCash && amountReceived < total) fail(400, `The cash given is less than the total of GH₵ ${total}.`);
    const { rows: [row] } = await client.query(
      "INSERT INTO sales (customer_name, payment, total, note, amount_received) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [customerName, body.payment, total, note, amountReceived],
    );
    for (const l of lines) {
      await client.query(
        "INSERT INTO sale_lines (sale_id, product_slug, name, price, qty) VALUES ($1, $2, $3, $4, $5)",
        [row.id, l.slug, l.name, l.price, l.qty],
      );
      await client.query("UPDATE products SET stock = stock - $2, updated_at = now() WHERE slug = $1", [l.slug, l.qty]);
    }
    return toSale(row, lines);
  });
  res.status(201).json({ sale });
});

// Deleting a sale (for a mistake) puts its items back in stock.
app.delete("/api/admin/sales/:id", requireAdmin, async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) fail(404, "Sale not found.");
  await withTransaction(async (client) => {
    const { rows: [sale] } = await client.query("SELECT id FROM sales WHERE id = $1 FOR UPDATE", [req.params.id]);
    if (!sale) fail(404, "Sale not found.");
    const { rows: lines } = await client.query("SELECT product_slug, qty FROM sale_lines WHERE sale_id = $1", [sale.id]);
    for (const l of lines) {
      await client.query("UPDATE products SET stock = stock + $2, updated_at = now() WHERE slug = $1", [l.product_slug, l.qty]);
    }
    await client.query("DELETE FROM sales WHERE id = $1", [sale.id]);
  });
  res.status(204).end();
});

// ---------- sales report (day, week or month, Ghana time) ----------

const REPORT_PERIODS = ["day", "week", "month"];
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Accra", year: "numeric", month: "2-digit", day: "2-digit" });

app.get("/api/admin/reports/sales", requireAdmin, async (req, res) => {
  const period = REPORT_PERIODS.includes(req.query.period) ? req.query.period : "day";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date ?? "") ? req.query.date : null;

  // Work out the start and end of the chosen day, week or month in Ghana time.
  const { rows: [range] } = await pool.query(
    `SELECT (s AT TIME ZONE 'Africa/Accra') AS from_ts,
            ((s + CASE $1 WHEN 'day' THEN interval '1 day' WHEN 'week' THEN interval '1 week' ELSE interval '1 month' END) AT TIME ZONE 'Africa/Accra') AS to_ts
     FROM (SELECT date_trunc($1, COALESCE($2::date, (now() AT TIME ZONE 'Africa/Accra')::date)::timestamp) AS s) x`,
    [period, date],
  );
  const from = range.from_ts;
  const to = range.to_ts;

  const { rows: saleRows } = await pool.query("SELECT * FROM sales WHERE created_at >= $1 AND created_at < $2 ORDER BY created_at DESC", [from, to]);
  const { rows: saleLines } = saleRows.length
    ? await pool.query("SELECT * FROM sale_lines WHERE sale_id = ANY($1) ORDER BY id", [saleRows.map((s) => s.id)])
    : { rows: [] };
  const { rows: orderRows } = await pool.query(
    "SELECT * FROM orders WHERE created_at >= $1 AND created_at < $2 AND status = 'Completed' ORDER BY created_at DESC",
    [from, to],
  );
  const { rows: orderLines } = orderRows.length
    ? await pool.query("SELECT * FROM order_lines WHERE order_id = ANY($1) ORDER BY id", [orderRows.map((o) => o.id)])
    : { rows: [] };

  const saleItems = new Map();
  for (const l of saleLines) {
    const key = String(l.sale_id);
    if (!saleItems.has(key)) saleItems.set(key, []);
    saleItems.get(key).push({ name: l.name, qty: l.qty, price: l.price });
  }
  const orderItems = new Map();
  for (const l of orderLines) {
    if (!orderItems.has(l.order_id)) orderItems.set(l.order_id, []);
    orderItems.get(l.order_id).push({ name: l.name, qty: l.qty, price: l.price });
  }

  const entries = [
    ...saleRows.map((s) => ({
      source: "walk-in",
      id: String(s.id),
      createdAt: s.created_at,
      customerName: s.customer_name || "Walk-in",
      payment: s.payment,
      total: s.total,
      items: saleItems.get(String(s.id)) ?? [],
    })),
    ...orderRows.map((o) => ({
      source: "online",
      id: o.id,
      createdAt: o.created_at,
      customerName: o.customer_name,
      payment: o.payment,
      total: o.total,
      items: orderItems.get(o.id) ?? [],
    })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const byDay = new Map();
  let walkIn = 0;
  let online = 0;
  for (const e of entries) {
    if (e.source === "walk-in") walkIn += e.total;
    else online += e.total;
    const day = dayKey.format(new Date(e.createdAt));
    const row = byDay.get(day) ?? { day, total: 0, count: 0 };
    row.total += e.total;
    row.count += 1;
    byDay.set(day, row);
  }

  res.json({
    period,
    from: from.toISOString(),
    to: to.toISOString(),
    totals: { total: walkIn + online, walkIn, online, count: entries.length },
    byDay: [...byDay.values()].sort((a, b) => (a.day < b.day ? 1 : -1)),
    sales: entries,
  });
});

function slugFrom(text = "") {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

// ---------- admin accounts ----------

app.get("/api/admin/users", requireAdmin, async (_req, res) => {
  const { rows } = await pool.query("SELECT username, created_at FROM admins ORDER BY created_at, username");
  res.json({ users: rows.map((r) => ({ username: r.username, createdAt: r.created_at })) });
});

app.post("/api/admin/users", requireAdmin, async (req, res) => {
  const username = cleanText(req.body?.username, 40).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!USERNAME_PATTERN.test(username)) fail(400, "Username: 3 to 40 letters, numbers, dots, dashes or underscores, starting with a letter or number.");
  if (password.length < 10) fail(400, "Password must be at least 10 characters.");
  try {
    await pool.query("INSERT INTO admins (username, password_hash) VALUES ($1, $2)", [username, await hashPassword(password)]);
  } catch (err) {
    if (err.code === "23505") fail(409, "That username is already taken.");
    throw err;
  }
  res.status(201).json({ user: { username } });
});

app.put("/api/admin/users/:username/password", requireAdmin, async (req, res) => {
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (password.length < 10) fail(400, "Password must be at least 10 characters.");
  const username = req.params.username.toLowerCase();
  const { rowCount } = await pool.query("UPDATE admins SET password_hash = $2 WHERE username = $1", [username, await hashPassword(password)]);
  if (rowCount === 0) fail(404, "Admin not found.");
  // Changing a password signs that account out everywhere.
  await pool.query("DELETE FROM admin_sessions WHERE username = $1", [username]);
  res.status(204).end();
});

app.delete("/api/admin/users/:username", requireAdmin, async (req, res) => {
  const username = req.params.username.toLowerCase();
  if (username === req.admin.username) fail(400, "You cannot remove the account you are signed in with.");
  const { rows: [{ count }] } = await pool.query("SELECT COUNT(*)::int AS count FROM admins");
  if (count <= 1) fail(400, "Keep at least one admin account.");
  const { rowCount } = await pool.query("DELETE FROM admins WHERE username = $1", [username]);
  if (rowCount === 0) fail(404, "Admin not found.");
  res.status(204).end();
});

// ---------- customer order lookup ----------

// Lets a customer check an order with its number and the phone number used at checkout.
app.get("/api/orders/lookup", async (req, res) => {
  const id = cleanText(req.query.id, 40).toUpperCase();
  const digits = cleanText(req.query.phone, 30).replace(/\D/g, "");
  if (!id || digits.length < 9) fail(400, "Enter your order number and the phone number you ordered with.");
  const { rows } = await pool.query("SELECT * FROM orders WHERE id = $1", [id]);
  // Compare the last nine digits, so 054..., +233 54... and 54... all match.
  const match = rows.find((r) => r.customer_phone.replace(/\D/g, "").slice(-9) === digits.slice(-9));
  if (!match) fail(404, "No order matches those details. Check the order number and phone number.");
  const { rows: lineRows } = await pool.query(
    "SELECT product_slug AS slug, name, price, qty FROM order_lines WHERE order_id = $1 ORDER BY id",
    [match.id],
  );
  res.json({
    order: {
      id: match.id,
      status: match.status,
      createdAt: match.created_at,
      fulfilment: match.fulfilment,
      lines: lineRows,
      total: match.total,
    },
  });
});

// ---------- customer accounts ----------

// Ghana numbers: 0XX XXX XXXX, or +233 XX XXX XXXX. Stored as 10 digits starting with 0.
function normalizePhone(raw) {
  let digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("233")) digits = `0${digits.slice(3)}`;
  return /^0\d{9}$/.test(digits) ? digits : null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const APP_URL = process.env.APP_URL || "http://localhost:5173";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const RESEND_SECONDS = 60;

// Returns false if the email could not be sent. The account still exists, and the customer can ask again.
async function sendLink(customer) {
  const token = await createVerificationToken(customer.id);
  const link = `${APP_URL}/verify-email?token=${token}`;
  try {
    return (await sendVerificationEmail({ to: customer.email, name: customer.name || "there", link })).sent;
  } catch (err) {
    console.error("Could not send confirmation email:", err.message);
    return false;
  }
}

app.post("/api/auth/register", async (req, res) => {
  const name = cleanText(req.body?.name, 80);
  const email = cleanText(req.body?.email, 254).toLowerCase();
  const phone = normalizePhone(req.body?.phone);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (name.length < 2) fail(400, "Enter your full name.");
  if (!EMAIL_PATTERN.test(email)) fail(400, "Enter a valid email address.");
  if (!phone) fail(400, "Enter a valid Ghana phone number, for example 0548834111.");
  if (password.length < 10) fail(400, "Password must be at least 10 characters.");
  if (password.length > 200) fail(400, "Password is too long.");

  let row;
  try {
    ({ rows: [row] } = await pool.query(
      "INSERT INTO customers (name, email, phone, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, name, email, phone",
      [name, email, phone, await hashPassword(password)],
    ));
  } catch (err) {
    if (err.code === "23505") fail(409, "An account already exists with that email or phone number. Sign in instead.");
    throw err;
  }
  const emailSent = await sendLink(row);
  res.status(201).json({ needsVerification: true, email: row.email, emailSent });
});

app.post("/api/auth/verify", async (req, res) => {
  const token = cleanText(req.body?.token, 200);
  if (!/^[a-f0-9]{64}$/.test(token)) fail(400, "This link is invalid or has expired.");
  const { rows } = await pool.query(
    "SELECT customer_id FROM email_verifications WHERE token_hash = $1 AND expires_at > now()",
    [sha256Of(token)],
  );
  if (rows.length === 0) fail(400, "This link is invalid or has expired. Ask for a new one.");
  const { rows: [customer] } = await pool.query(
    "UPDATE customers SET email_verified_at = now() WHERE id = $1 RETURNING email",
    [rows[0].customer_id],
  );
  await pool.query("DELETE FROM email_verifications WHERE customer_id = $1", [rows[0].customer_id]);
  res.json({ ok: true, email: customer.email });
});

// Always gives the same answer, so people cannot tell which emails have accounts.
app.post("/api/auth/resend", async (req, res) => {
  const email = cleanText(req.body?.email, 254).toLowerCase();
  const { rows } = await pool.query(
    `SELECT c.id, c.name, c.email,
            (SELECT max(created_at) FROM email_verifications v WHERE v.customer_id = c.id) AS last_sent
     FROM customers c WHERE c.email = $1 AND c.email_verified_at IS NULL`,
    [email],
  );
  const recent = rows[0]?.last_sent && Date.now() - new Date(rows[0].last_sent).getTime() < RESEND_SECONDS * 1000;
  let sent = true;
  if (rows.length && !recent) sent = await sendLink(rows[0]);
  if (!sent) return res.status(503).json({ error: "We could not send the email just now. Please try again in a few minutes." });
  res.json({ ok: true, message: "If that email has an account waiting for confirmation, we have sent a new link." });
});

app.post("/api/auth/login", async (req, res) => {
  const raw = cleanText(req.body?.identifier, 254);
  const identifier = raw.includes("@") ? raw.toLowerCase() : normalizePhone(raw) ?? raw;
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const key = `customer|${attemptKey(req, identifier)}`;
  await assertNotLocked(key);

  const column = identifier.includes("@") ? "email" : "phone";
  const { rows } = await pool.query(
    `SELECT id, name, email, phone, password_hash, email_verified_at FROM customers WHERE ${column} = $1`,
    [identifier],
  );
  const ok = rows.length > 0 && password && (await verifyPassword(password, rows[0].password_hash));
  if (!ok) {
    await recordFailure(key);
    fail(401, "Email/phone or password is not right.");
  }
  await pool.query("DELETE FROM login_attempts WHERE attempt_key = $1", [key]);
  if (!rows[0].email_verified_at) {
    fail(403, `Confirm your email first. We sent a link to ${rows[0].email}. You can ask for a new one on the sign-in page.`);
  }
  const token = await createCustomerSession(rows[0].id);
  res.json({ token, customer: { name: rows[0].name, email: rows[0].email, phone: rows[0].phone } });
});

app.post("/api/auth/logout", requireCustomer, async (req, res) => {
  await deleteCustomerSession(req.customer.token);
  res.status(204).end();
});


// ---------- Google sign-in ----------

app.post("/api/auth/google", async (req, res) => {
  if (!GOOGLE_CLIENT_ID) fail(503, "Google sign-in is not configured yet.");
  const credential = typeof req.body?.credential === "string" ? req.body.credential : "";
  if (!credential) fail(400, "Missing Google credential.");

  // Verify the ID token with Google.
  const gRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
  if (!gRes.ok) fail(401, "Google sign-in failed. Please try again.");
  const payload = await gRes.json();

  // Check the token was issued for our app.
  if (payload.aud !== GOOGLE_CLIENT_ID) fail(401, "Google sign-in failed. Please try again.");
  if (payload.email_verified !== "true") fail(401, "Your Google email is not verified.");

  const email = payload.email.toLowerCase();
  const name = payload.name || email.split("@")[0];
  const googleId = payload.sub;

  // Try to find an existing customer by google_id, then by email.
  let { rows: [customer] } = await pool.query("SELECT * FROM customers WHERE google_id = $1", [googleId]);
  if (!customer) {
    const { rows: [byEmail] } = await pool.query("SELECT * FROM customers WHERE email = $1", [email]);
    if (byEmail) {
      // Link the Google account to the existing email account.
      await pool.query("UPDATE customers SET google_id = $1, email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $2", [googleId, byEmail.id]);
      customer = byEmail;
    }
  }

  if (!customer) {
    // Create a new account. No password needed — they sign in with Google.
    // Phone is empty; they can add it at checkout.
    const { rows: [newCustomer] } = await pool.query(
      "INSERT INTO customers (name, email, phone, password_hash, google_id, email_verified_at) VALUES ($1, $2, $3, $4, $5, now()) RETURNING *",
      [name, email, "", "", googleId],
    );
    customer = newCustomer;
  }

  const token = await createCustomerSession(customer.id);
  res.json({ token, customer: { name: customer.name, email: customer.email, phone: customer.phone } });
});

// ---------- password reset ----------

app.post("/api/auth/forgot-password", async (req, res) => {
  const email = cleanText(req.body?.email, 200).toLowerCase();
  // Always return a generic message so attackers can't enumerate accounts.
  const generic = { ok: true, message: "If that email has an account, we have sent a password-reset link." };
  if (!EMAIL_PATTERN.test(email)) return res.json(generic);
  const { rows: [customer] } = await pool.query("SELECT id, name, email FROM customers WHERE email = $1", [email]);
  if (!customer) return res.json(generic);
  // Create a one-hour token.
  const token = randomBytes(32).toString("hex");
  await pool.query("DELETE FROM password_resets WHERE customer_id = $1", [customer.id]);
  await pool.query(
    "INSERT INTO password_resets (token_hash, customer_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')",
    [sha256Of(token), customer.id],
  );
  const link = `${APP_URL}/reset-password?token=${token}`;
  try {
    const { sent } = await sendPasswordResetEmail({ to: customer.email, name: customer.name, link });
    if (!sent) console.log(`[dev] Password reset link for ${customer.email}: ${link}`);
  } catch (err) {
    console.error("Failed to send password reset email:", err.message);
  }
  res.json(generic);
});

app.post("/api/auth/reset-password", async (req, res) => {
  const token = cleanText(req.body?.token, 200);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!token || !/^[a-f0-9]{64}$/.test(token)) fail(400, "This reset link is invalid or has expired.");
  if (password.length < 10) fail(400, "Password must be at least 10 characters.");
  const hash = sha256Of(token);
  const { rows } = await pool.query(
    "SELECT pr.customer_id, pr.used_at FROM password_resets pr WHERE pr.token_hash = $1 AND pr.expires_at > now()",
    [hash],
  );
  if (rows.length === 0) fail(400, "This reset link is invalid or has expired. Ask for a new one.");
  if (rows[0].used_at) fail(400, "This reset link has already been used. Ask for a new one.");
  const passwordHash = await hashPassword(password);
  await pool.query("UPDATE customers SET password_hash = $1 WHERE id = $2", [passwordHash, rows[0].customer_id]);
  await pool.query("UPDATE password_resets SET used_at = now() WHERE token_hash = $1", [hash]);
  // Invalidate all existing sessions so the new password takes effect everywhere.
  await pool.query("DELETE FROM customer_sessions WHERE customer_id = $1", [rows[0].customer_id]);
  res.json({ ok: true, message: "Your password has been changed. You can sign in now." });
});

app.get("/api/auth/me", requireCustomer, (req, res) => {
  res.json({ customer: { name: req.customer.name, email: req.customer.email, phone: req.customer.phone } });
});

app.get("/api/account/orders", requireCustomer, async (req, res) => {
  const { rows: orderRows } = await pool.query("SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC", [req.customer.id]);
  const ids = orderRows.map((o) => o.id);
  const { rows: lineRows } = ids.length
    ? await pool.query("SELECT order_id, product_slug AS slug, name, price, qty FROM order_lines WHERE order_id = ANY($1) ORDER BY id", [ids])
    : { rows: [] };
  res.json({
    orders: orderRows.map((o) => ({
      id: o.id,
      status: o.status,
      createdAt: o.created_at,
      fulfilment: o.fulfilment,
      total: o.total,
      lines: lineRows.filter((l) => l.order_id === o.id).map(({ order_id, ...l }) => l),
    })),
  });
});

// ---------- product images ----------

const IMAGE_MAX_BYTES = 3 * 1024 * 1024;
const IMAGE_TYPES = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" };

// Checks the file's first bytes, so a renamed file of another type is refused.
function looksLikeImage(buf, type) {
  if (type === "jpeg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (type === "png") return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === "webp") return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}

app.post("/api/admin/images", requireAdmin, async (req, res) => {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\r\n]+)$/.exec(req.body?.dataUrl ?? "");
  if (!match) fail(400, "Choose a JPG, PNG or WebP image.");
  const contentType = match[1];
  const buf = Buffer.from(match[2], "base64");
  if (buf.length === 0) fail(400, "The image is empty.");
  if (buf.length > IMAGE_MAX_BYTES) fail(400, "The image is larger than 3 MB. Please choose a smaller one.");
  if (!looksLikeImage(buf, IMAGE_TYPES[contentType])) fail(400, "That file is not a valid JPG, PNG or WebP image.");
  const { rows } = await pool.query("INSERT INTO product_images (content_type, data) VALUES ($1, $2) RETURNING id", [contentType, buf]);
  res.status(201).json({ url: `/api/images/${rows[0].id}` });
});

app.get("/api/images/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) fail(404, "Image not found.");
  const { rows } = await pool.query("SELECT content_type, data FROM product_images WHERE id = $1", [id]);
  if (rows.length === 0) fail(404, "Image not found.");
  res.set("content-type", rows[0].content_type);
  res.set("cache-control", "public, max-age=31536000, immutable");
  res.send(rows[0].data);
});

// ---------- delivery areas ----------

function parseFee(value) {
  if (value === null || value === "" || value === undefined) return null;
  if (!isInt(Number(value), 0, 100_000)) fail(400, "The fee must be a whole number of cedis, 0 or more.");
  return Number(value);
}

app.post("/api/admin/delivery-zones", requireAdmin, async (req, res) => {
  const name = cleanText(req.body?.name, 80);
  if (name.length < 2) fail(400, "Enter the area name.");
  const fee = parseFee(req.body?.fee);
  try {
    const { rows: [row] } = await pool.query(
      `INSERT INTO delivery_zones (name, fee, sort_order)
       VALUES ($1, $2, COALESCE((SELECT MAX(sort_order) FROM delivery_zones), 0) + 1) RETURNING name, fee`,
      [name, fee],
    );
    res.status(201).json({ zone: row });
  } catch (err) {
    if (err.code === "23505") fail(409, "That area is already in the list.");
    throw err;
  }
});

app.put("/api/admin/delivery-zones/:name", requireAdmin, async (req, res) => {
  const fee = parseFee(req.body?.fee);
  const { rows } = await pool.query("UPDATE delivery_zones SET fee = $2 WHERE name = $1 RETURNING name, fee", [req.params.name, fee]);
  if (rows.length === 0) fail(404, "Area not found.");
  res.json({ zone: rows[0] });
});

app.delete("/api/admin/delivery-zones/:name", requireAdmin, async (req, res) => {
  // Past orders keep the area name they were placed with.
  const { rowCount } = await pool.query("DELETE FROM delivery_zones WHERE name = $1", [req.params.name]);
  if (rowCount === 0) fail(404, "Area not found.");
  res.status(204).end();
});

// ---------- serve the frontend build ----------

const publicDir = join(__dirname, "..", "public");
if (existsSync(publicDir)) {
  app.use(express.static(publicDir));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(join(publicDir, "index.html"));
  });
}

// ---------- errors ----------

app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "The request was not valid JSON." });
  const problem = databaseProblem(err);
  if (problem) {
    console.error(`Database problem (${err.code}): ${problem}`);
    return res.status(503).json({ error: problem });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

export { app };

// When running standalone (not in a serverless environment like Vercel).
if (!process.env.VERCEL) {
  setInterval(async () => {
    try {
      await pool.query("DELETE FROM admin_sessions WHERE expires_at < now()");
      await pool.query("DELETE FROM customer_sessions WHERE expires_at < now()");
      await pool.query("DELETE FROM email_verifications WHERE expires_at < now()");
      await pool.query("DELETE FROM password_resets WHERE expires_at < now()");
    } catch (err) {
      console.error("Session cleanup failed:", err.message);
    }
  }, 60 * 60 * 1000).unref();

  try {
    await migrate();
    console.log("Database schema is up to date.");
  } catch (err) {
    console.error(`Could not update the database schema: ${databaseProblem(err) ?? err.message}`);
  }

  app.listen(port, () => {
    console.log(`Sangbe Tech API running on http://localhost:${port}`);
    checkDatabase();
  });
}

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { pool } from "../db.js";

// Adds the starting catalogue. Existing products are left alone, so admin edits are never overwritten.
const here = dirname(fileURLToPath(import.meta.url));
const products = JSON.parse(readFileSync(join(here, "..", "data", "seed-products.json"), "utf8"));

for (const p of products) {
  await pool.query(
    `INSERT INTO products (slug, name, short_name, brand, category, price, stock, alert_at, image, gallery, summary, specs, included)
     VALUES ($1, $2, $3, $4, $5, $6, 10, 3, $7, $8, $9, $10, $11)
     ON CONFLICT (slug) DO NOTHING`,
    [p.slug, p.name, p.shortName, p.brand, p.category, p.price, p.image,
      JSON.stringify(p.gallery ?? []), p.summary ?? "", JSON.stringify(p.specs ?? []), JSON.stringify(p.included ?? [])],
  );
}
const zones = JSON.parse(readFileSync(join(here, "..", "data", "delivery-zones.json"), "utf8"));
for (const z of zones) {
  await pool.query(
    // Fills in fees that are still empty. A fee already set in the database is kept.
    `INSERT INTO delivery_zones (name, fee, sort_order) VALUES ($1, $2, $3)
     ON CONFLICT (name) DO UPDATE SET fee = COALESCE(delivery_zones.fee, EXCLUDED.fee), sort_order = EXCLUDED.sort_order`,
    [z.name, z.fee, z.sortOrder],
  );
}
console.log(`Seed complete: ${products.length} starting products and ${zones.length} delivery areas checked.`);
await pool.end();

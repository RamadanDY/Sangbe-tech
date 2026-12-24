-- Sangbe Tech schema. Safe to run more than once.

CREATE TABLE IF NOT EXISTS products (
  slug        TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  short_name  TEXT NOT NULL,
  brand       TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('gaming', 'accessories', 'audio')),
  price       INTEGER NOT NULL CHECK (price > 0),          -- whole cedis (GH₵)
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  alert_at    INTEGER NOT NULL DEFAULT 3 CHECK (alert_at >= 0),
  image       TEXT NOT NULL,
  gallery     JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary     TEXT NOT NULL DEFAULT '',
  specs       JSONB NOT NULL DEFAULT '[]'::jsonb,           -- [["Storage","1TB"], ...]
  included    JSONB NOT NULL DEFAULT '[]'::jsonb,           -- ["Controller", ...]
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id             TEXT PRIMARY KEY,
  status         TEXT NOT NULL DEFAULT 'Pending'
                 CHECK (status IN ('Pending', 'Confirmed', 'Ready', 'Completed', 'Cancelled')),
  customer_name  TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  fulfilment     TEXT NOT NULL CHECK (fulfilment IN ('pickup', 'delivery')),
  address        TEXT NOT NULL DEFAULT '',
  payment        TEXT NOT NULL CHECK (payment IN ('mobile-money', 'cash')),
  total          INTEGER NOT NULL CHECK (total >= 0),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Lines keep their own name and price, so old orders stay correct if a product changes or is deleted.
CREATE TABLE IF NOT EXISTS order_lines (
  id            BIGSERIAL PRIMARY KEY,
  order_id      TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_slug  TEXT NOT NULL,
  name          TEXT NOT NULL,
  price         INTEGER NOT NULL,
  qty           INTEGER NOT NULL CHECK (qty > 0)
);

CREATE INDEX IF NOT EXISTS order_lines_order_idx ON order_lines(order_id);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS admins (
  username      TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash  TEXT PRIMARY KEY,
  username    TEXT NOT NULL REFERENCES admins(username) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL
);

-- Failed sign-in attempts, per IP address and username. Used to slow down password guessing.
CREATE TABLE IF NOT EXISTS login_attempts (
  attempt_key   TEXT PRIMARY KEY,
  failures      INTEGER NOT NULL DEFAULT 0,
  locked_until  TIMESTAMPTZ
);

-- Customer accounts: phone, email and password. Phones are stored as 10 digits starting with 0.
CREATE TABLE IF NOT EXISTS customers (
  id             BIGSERIAL PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE,
  phone          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash   TEXT PRIMARY KEY,
  customer_id  BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at   TIMESTAMPTZ NOT NULL
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS orders_customer_idx ON orders(customer_id);

-- Customers: name, and the time their email was verified (NULL until they click the link).
ALTER TABLE customers ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS email_verifications (
  token_hash   TEXT PRIMARY KEY,
  customer_id  BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at   TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Product photos uploaded from the admin. Stored in the database so no separate file folder is needed.
CREATE TABLE IF NOT EXISTS product_images (
  id            BIGSERIAL PRIMARY KEY,
  content_type  TEXT NOT NULL,
  data          BYTEA NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Delivery areas and their fees in cedis. A NULL fee means the price is not set yet.
CREATE TABLE IF NOT EXISTS delivery_zones (
  name        TEXT PRIMARY KEY,
  fee         INTEGER CHECK (fee IS NULL OR fee >= 0),
  sort_order  INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_zone TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee INTEGER;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_reference TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'unpaid';
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_check;
ALTER TABLE orders ADD CONSTRAINT orders_payment_check CHECK (payment IN ('mobile-money', 'cash', 'paystack'));

-- The area called "Lapaz" in the first list is "Fadama / Lapaz" in the fee list.
UPDATE delivery_zones SET name = 'Fadama / Lapaz' WHERE name = 'Lapaz' AND NOT EXISTS (SELECT 1 FROM delivery_zones WHERE name = 'Fadama / Lapaz');

-- Walk-in sales recorded by staff in the finance page. Stock is reduced when a sale is recorded.
CREATE TABLE IF NOT EXISTS sales (
  id             BIGSERIAL PRIMARY KEY,
  customer_name  TEXT NOT NULL DEFAULT '',
  payment        TEXT NOT NULL CHECK (payment IN ('mobile-money', 'cash')),
  total          INTEGER NOT NULL CHECK (total >= 0),
  note           TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sale_lines (
  id            BIGSERIAL PRIMARY KEY,
  sale_id       BIGINT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_slug  TEXT NOT NULL,
  name          TEXT NOT NULL,
  price         INTEGER NOT NULL,
  qty           INTEGER NOT NULL CHECK (qty > 0)
);

CREATE INDEX IF NOT EXISTS sale_lines_sale_idx ON sale_lines(sale_id);
CREATE INDEX IF NOT EXISTS sales_created_idx ON sales(created_at DESC);

-- Cash given by the customer, so the change can be shown later.
ALTER TABLE sales ADD COLUMN IF NOT EXISTS amount_received INTEGER;

-- Password reset tokens. Same pattern as email verification: only a hash is stored.
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash   TEXT PRIMARY KEY,
  customer_id  BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at   TIMESTAMPTZ NOT NULL,
  used_at      TIMESTAMPTZ
);

-- Google sign-in: stores the Google account ID so we can match returning users.
ALTER TABLE customers ADD COLUMN IF NOT EXISTS google_id TEXT UNIQUE;
-- Allow password_hash to be empty for Google-only accounts.
ALTER TABLE customers ALTER COLUMN password_hash SET DEFAULT '';
-- Allow phone to be empty for Google-only accounts.
ALTER TABLE customers ALTER COLUMN phone SET DEFAULT '';
-- Drop the old unique constraint on phone so multiple Google-only accounts (phone='') can exist.
-- Replace it with a partial unique index that only applies to non-empty phones.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customers_phone_key') THEN
    ALTER TABLE customers DROP CONSTRAINT customers_phone_key;
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS customers_phone_unique ON customers (phone) WHERE phone <> '';

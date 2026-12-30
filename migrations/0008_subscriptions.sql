-- The last day a company can add visitors. Empty means access was never given, and 9999-12-31 means no end date.
ALTER TABLE companies ADD COLUMN paid_until TEXT NOT NULL DEFAULT '';
-- Companies that were already here keep working. The owner can change this.
UPDATE companies SET paid_until = '9999-12-31' WHERE is_sample = 0;

CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  days INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
-- Kept after a company leaves, because they are the seller's own sales records.
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  person TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  price INTEGER NOT NULL,
  days INTEGER NOT NULL,
  ref TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'waiting',
  created_at INTEGER NOT NULL,
  settled_at INTEGER
);
CREATE INDEX IF NOT EXISTS payments_company ON payments(company_id, created_at);
CREATE INDEX IF NOT EXISTS payments_state ON payments(state);
-- How the seller is paid and reached. One row.
CREATE TABLE IF NOT EXISTS seller (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT '',
  upi TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  refunds TEXT NOT NULL DEFAULT '',
  trial_days INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO seller (id) VALUES (1);
-- One-time code that makes an account the owner of the whole service.
DELETE FROM admin_codes;
INSERT INTO admin_codes (code_hash) VALUES ('5000b7f1810088be122dfe6ce5db20e5a0ce47e2f0c45b92ccee6ada57754c92');

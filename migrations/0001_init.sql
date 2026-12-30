-- Stallcard schema. Keep every later migration additive: there is one live database.
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  person TEXT NOT NULL DEFAULT '',
  person_role TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  show_phone INTEGER NOT NULL DEFAULT 1,
  email TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  colour TEXT NOT NULL DEFAULT 'green',
  line TEXT NOT NULL DEFAULT '',
  about TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  since TEXT NOT NULL DEFAULT '',
  capacity TEXT NOT NULL DEFAULT '',
  certs TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  logo_key TEXT,
  team_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  is_owner INTEGER NOT NULL DEFAULT 0,
  is_admin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS accounts_company ON accounts(company_id);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account_id);

CREATE TABLE IF NOT EXISTS attempts (
  k TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reset_codes (
  code_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

-- One-time codes that turn a signed-in account into an organiser.
CREATE TABLE IF NOT EXISTS admin_codes (
  code_hash TEXT PRIMARY KEY,
  used_by TEXT,
  used_at INTEGER
);

CREATE TABLE IF NOT EXISTS company_tags (
  company_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('offer','need')),
  tag TEXT NOT NULL,
  PRIMARY KEY (company_id, kind, tag)
);
CREATE INDEX IF NOT EXISTS tags_tag ON company_tags(kind, tag);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  photo_key TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS items_company ON items(company_id, sort);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  venue TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  starts_on TEXT NOT NULL DEFAULT '',
  ends_on TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS company_events (
  company_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  hall TEXT NOT NULL DEFAULT '',
  stall TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  PRIMARY KEY (company_id, event_id)
);
CREATE INDEX IF NOT EXISTS ce_event ON company_events(event_id);

CREATE TABLE IF NOT EXISTS connections (
  id TEXT PRIMARY KEY,
  pair TEXT NOT NULL UNIQUE,
  from_id TEXT NOT NULL,
  to_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  hello TEXT NOT NULL DEFAULT '',
  closed_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS conn_from ON connections(from_id);
CREATE INDEX IF NOT EXISTS conn_to ON connections(to_id);

CREATE TABLE IF NOT EXISTS conn_notes (
  conn_id TEXT NOT NULL,
  company_id TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  last_read INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (conn_id, company_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conn_id TEXT NOT NULL,
  company_id TEXT NOT NULL,
  sender TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  deal_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS msg_conn ON messages(conn_id, id);

CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL,
  conn_id TEXT NOT NULL,
  seller_id TEXT NOT NULL,
  buyer_id TEXT NOT NULL,
  item TEXT NOT NULL,
  qty REAL NOT NULL,
  unit TEXT NOT NULL,
  price REAL NOT NULL,
  delivery TEXT NOT NULL DEFAULT '',
  payment TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  waiting_on TEXT NOT NULL,
  round INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS deals_conn ON deals(conn_id);
CREATE INDEX IF NOT EXISTS deals_seller ON deals(seller_id);
CREATE INDEX IF NOT EXISTS deals_buyer ON deals(buyer_id);

CREATE TABLE IF NOT EXISTS deal_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deal_id TEXT NOT NULL,
  company_id TEXT NOT NULL,
  person TEXT NOT NULL,
  action TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS deal_log_deal ON deal_log(deal_id);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  firm TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  need TEXT NOT NULL DEFAULT '',
  heat TEXT NOT NULL DEFAULT 'new',
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS leads_company ON leads(company_id, created_at);

CREATE TABLE IF NOT EXISTS visits (
  company_id TEXT NOT NULL,
  day TEXT NOT NULL,
  src TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (company_id, day, src)
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS demo_requests (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  org TEXT NOT NULL DEFAULT '',
  show_name TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at INTEGER NOT NULL
);

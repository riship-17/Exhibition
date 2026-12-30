-- The app becomes a private portal for one exhibitor's own team. Older tables stay as they are and are no longer used.
ALTER TABLE companies ADD COLUMN show_name TEXT NOT NULL DEFAULT '';
ALTER TABLE companies ADD COLUMN reasons TEXT NOT NULL DEFAULT '["Wants to buy","Wants a price quote","Dealership","Wants to sell to us","Export enquiry","Wants a sample","General visit"]';
ALTER TABLE companies ADD COLUMN products TEXT NOT NULL DEFAULT '[]';
ALTER TABLE companies ADD COLUMN wa_text TEXT NOT NULL DEFAULT 'Hello {name}, thank you for visiting {company} at the exhibition. This is {me}. Please save my number. I will send you the details we discussed.';

CREATE TABLE IF NOT EXISTS visitors (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  firm TEXT NOT NULL DEFAULT '',
  phones TEXT NOT NULL DEFAULT '[]',
  email TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  heat TEXT NOT NULL DEFAULT 'warm',
  follow_on TEXT NOT NULL DEFAULT '',
  front_key TEXT,
  back_key TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS visitors_company ON visitors(company_id, updated_at);

-- One row per number, so the same person is recognised whichever of their numbers is on the card.
CREATE TABLE IF NOT EXISTS visitor_phones (
  company_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  PRIMARY KEY (company_id, phone)
);
CREATE INDEX IF NOT EXISTS visitor_phones_visitor ON visitor_phones(visitor_id);

CREATE TABLE IF NOT EXISTS meetings (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  people TEXT NOT NULL DEFAULT '[]',
  reasons TEXT NOT NULL DEFAULT '[]',
  products TEXT NOT NULL DEFAULT '[]',
  note TEXT NOT NULL DEFAULT '',
  show_name TEXT NOT NULL DEFAULT '',
  saved_by TEXT NOT NULL DEFAULT '',
  met_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS meetings_company ON meetings(company_id, met_at);
CREATE INDEX IF NOT EXISTS meetings_visitor ON meetings(visitor_id);

CREATE TABLE IF NOT EXISTS recovery_codes (
  account_id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Carry over people who already left their details at a real stall.
INSERT OR IGNORE INTO visitors (id, company_id, name, firm, phones, city, created_at, updated_at)
  SELECT l.id, l.company_id, l.name, l.firm, json_array(l.phone), l.city, l.created_at, l.created_at
  FROM leads l JOIN companies c ON c.id = l.company_id AND c.is_sample = 0;
INSERT OR IGNORE INTO visitor_phones (company_id, phone, visitor_id)
  SELECT l.company_id, l.phone, l.id FROM leads l JOIN companies c ON c.id = l.company_id AND c.is_sample = 0;
INSERT OR IGNORE INTO meetings (id, company_id, visitor_id, note, met_at)
  SELECT l.id, l.company_id, l.id, trim(l.need || ' ' || l.note), l.created_at
  FROM leads l JOIN companies c ON c.id = l.company_id AND c.is_sample = 0;

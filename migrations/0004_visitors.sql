-- People who come to the show without a stall, and a record of who visited whom.
ALTER TABLE companies ADD COLUMN kind TEXT NOT NULL DEFAULT 'stall';
ALTER TABLE companies ADD COLUMN card_key TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN from_id TEXT;
ALTER TABLE leads ADD COLUMN visits INTEGER NOT NULL DEFAULT 1;
ALTER TABLE leads ADD COLUMN last_at INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS leads_pair ON leads(company_id, from_id) WHERE from_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS leads_from ON leads(from_id);
CREATE INDEX IF NOT EXISTS companies_kind ON companies(kind, status);

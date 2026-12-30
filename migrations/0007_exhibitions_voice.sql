-- One company account can hold many exhibitions. Each meeting belongs to one of them.
CREATE TABLE IF NOT EXISTS exhibitions (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  name TEXT NOT NULL,
  place TEXT NOT NULL DEFAULT '',
  stall TEXT NOT NULL DEFAULT '',
  starts_on TEXT NOT NULL DEFAULT '',
  ends_on TEXT NOT NULL DEFAULT '',
  logo_key TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS exhibitions_company ON exhibitions(company_id);
ALTER TABLE meetings ADD COLUMN exhibition_id TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS meetings_exhibition ON meetings(exhibition_id);
-- The exhibition open on each signed-in phone.
ALTER TABLE sessions ADD COLUMN exhibition_id TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS voice_notes (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  meeting_id TEXT NOT NULL,
  key TEXT NOT NULL,
  secs INTEGER NOT NULL DEFAULT 0,
  person TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS voice_notes_company ON voice_notes(company_id);
CREATE INDEX IF NOT EXISTS voice_notes_meeting ON voice_notes(meeting_id);

-- Visitors saved before this belong to a first exhibition, which the company can rename.
INSERT OR IGNORE INTO exhibitions (id, company_id, name, created_at)
  SELECT 'ex' || c.id, c.id, CASE WHEN c.show_name = '' THEN 'First exhibition' ELSE c.show_name END, c.created_at
  FROM companies c WHERE c.is_sample = 0 AND (c.show_name <> '' OR EXISTS (SELECT 1 FROM meetings m WHERE m.company_id = c.id));
UPDATE meetings SET exhibition_id = 'ex' || company_id WHERE exhibition_id = '' AND EXISTS (SELECT 1 FROM exhibitions x WHERE x.id = 'ex' || meetings.company_id);

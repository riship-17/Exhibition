-- Invented visitors for the sample hall, flagged is_sample = 1.
INSERT OR IGNORE INTO companies (id, slug, name, person, colour, line, city, team_code, kind, show_phone, is_sample, created_at, updated_at) VALUES ('sample00000013','chhat-builders','Chhat Builders','Sample visitor','orange','Housing projects in Nashik and Pune.','Nashik','off-' || lower(hex(randomblob(16))),'visitor',0,1,CAST(strftime('%s','now') AS INTEGER) * 1000,CAST(strftime('%s','now') AS INTEGER) * 1000);
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000013','offer','Builders & contractors');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000013','need','Manhole & chamber covers');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000013','need','Drain gratings');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000013','need','Pipes & fittings');
INSERT OR IGNORE INTO company_events (company_id, event_id, created_at) VALUES ('sample00000013','eventsample0001',CAST(strftime('%s','now') AS INTEGER) * 1000);
INSERT OR IGNORE INTO companies (id, slug, name, person, colour, line, city, team_code, kind, show_phone, is_sample, created_at, updated_at) VALUES ('sample00000014','gharelu-hardware','Gharelu Hardware','Sample visitor','red','Hardware shops looking for new brands.','Indore','off-' || lower(hex(randomblob(16))),'visitor',0,1,CAST(strftime('%s','now') AS INTEGER) * 1000,CAST(strftime('%s','now') AS INTEGER) * 1000);
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000014','offer','Retail & hardware shops');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000014','need','Toilet seats & cisterns');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000014','need','Bathroom fittings');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000014','need','Household ware');
INSERT OR IGNORE INTO company_events (company_id, event_id, created_at) VALUES ('sample00000014','eventsample0001',CAST(strftime('%s','now') AS INTEGER) * 1000);
INSERT OR IGNORE INTO companies (id, slug, name, person, colour, line, city, team_code, kind, show_phone, is_sample, created_at, updated_at) VALUES ('sample00000015','samudra-exports','Samudra Exports','Sample visitor','teal','Buys crates and packaging for export.','Kochi','off-' || lower(hex(randomblob(16))),'visitor',0,1,CAST(strftime('%s','now') AS INTEGER) * 1000,CAST(strftime('%s','now') AS INTEGER) * 1000);
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000015','offer','Transport & export');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000015','need','Crates & pallets');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000015','need','Food packaging');
INSERT OR IGNORE INTO company_tags (company_id, kind, tag) VALUES ('sample00000015','need','Films & bags');
INSERT OR IGNORE INTO company_events (company_id, event_id, created_at) VALUES ('sample00000015','eventsample0001',CAST(strftime('%s','now') AS INTEGER) * 1000);

// Applies new files in migrations/ to Turso, once each. Runs during the Vercel build.
import { readdirSync, readFileSync } from "node:fs";
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
if (!url) {
  console.log("No TURSO_DATABASE_URL yet, so the database was not touched. Connect Turso to this project and deploy again.");
  process.exit(0);
}
const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
await db.execute("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
const done = new Set((await db.execute("SELECT name FROM _migrations")).rows.map((r) => String(r[0])));
for (const name of readdirSync("migrations").filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(name)) continue;
  const parts = readFileSync(`migrations/${name}`, "utf8").replace(/^--.*$/gm, "").split(/;\s*$/m).map((s) => s.trim()).filter(Boolean);
  await db.batch([...parts, { sql: "INSERT INTO _migrations (name) VALUES (?)", args: [name] }], "write");
  console.log(`Applied ${name}`);
}

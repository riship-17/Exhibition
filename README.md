# Stallcard

A private visitor book for an exhibition stall. Photograph a visiting card, the details fill in, and the team sees who met whom and why. React 19 and TanStack Start on Vercel, Turso (SQLite) for data, private Vercel Blob for card photos and voice notes.

- `src/routes` pages and API routes. Everything under `/app` needs a sign-in and only ever shows one company's data.
- `src/lib/api` server functions: `account` (sign-up, team, settings) and `visitors` (saving, editing, follow-up).
- `src/routes/owner.tsx` the seller's page: who has access and until when, plans, UPI details, payments to confirm. `src/lib/plan.ts` holds the access rule.
- `src/ocr` the card reader. It runs on the phone in a worker: `read.ts` finds and reads the lines, `fields.ts` decides what is a name, number, email and so on. Models are in `public/ocr`.
- `src/ui/voice.tsx` recording and playing voice notes. `src/routes/voice.$.ts` serves them to the owning company only.
- `src/lib/api/exhibitions.functions.ts` a company account holds many exhibitions; each signed-in phone has one open at a time.
- `src/ui/local.ts` entries waiting on the phone when there is no signal. `public/sw.js` keeps the app opening offline.
- `src/lib/core.server.ts` database helpers, passwords, sessions, rate limits.
- `src/lib/platform*.server.ts` the host-specific part. `vite.config.ts` picks the Vercel one.
- `migrations` run once each on the live database. Only ever add to them.

## Run it on Vercel

1. Import this repository in Vercel.
2. In the project, open Storage and connect a Turso database and a private Blob store. They add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `BLOB_READ_WRITE_TOKEN`.
3. Deploy again. The build creates the tables, then builds the site.

On a computer: `bun install`, put the same three values in `.env`, then `bun run dev`. Never commit `.env`.

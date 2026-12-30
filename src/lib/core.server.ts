import { deleteCookie, getCookie, getRequest, setCookie } from "@tanstack/react-start/server";
import { dayKey } from "./format";
import { access } from "./plan";
import { clientIp, database, files } from "./platform.server";

export class Fail extends Error {}

export const db = database;
export const store = files;

type V = string | number | null;
export const one = <T>(sql: string, ...v: V[]) => db().prepare(sql).bind(...v).first<T>();
export const all = async <T>(sql: string, ...v: V[]) => (await db().prepare(sql).bind(...v).all<T>()).results;
export const run = async (sql: string, ...v: V[]) => (await db().prepare(sql).bind(...v).run()).meta.changes ?? 0;
export const stmt = (sql: string, ...v: V[]) => db().prepare(sql).bind(...v);

// Expected problems come back as { error } so the page can show them beside the form.
export type Out<T> = { ok: true; data: T } | { ok: false; error: string };
export async function act<T>(fn: () => Promise<T>): Promise<Out<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof Fail) return { ok: false, error: e.message };
    console.error("action failed", e instanceof Error ? e.message : "unknown");
    return { ok: false, error: "That didn't go through. Check your connection and try again." };
  }
}

const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
export function newId(n = 14): string {
  let s = "";
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += ALPHA[b % 31];
  return s;
}
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

const ROUNDS = 100_000;
async function derive(pw: string, salt: string, rounds: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: rounds }, key, 256));
}
export async function hashPass(pw: string) {
  const salt = newId(22);
  return `${ROUNDS}.${salt}.${await derive(pw, salt, ROUNDS)}`;
}
export async function checkPass(pw: string, stored: string) {
  const [r, salt, want] = stored.split(".");
  const got = await derive(pw, salt, Number(r));
  let diff = got.length ^ want.length;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ (want.charCodeAt(i) || 0);
  return diff === 0;
}
// Spends the same time when the number has no account, so sign-in can't be used to look numbers up.
export const wastePass = async (pw: string) => void (await derive(pw, "no-such-account-salt", ROUNDS));

export async function limit(key: string, max: number, seconds: number) {
  const t = Date.now();
  const row = await one<{ n: number }>(
    `INSERT INTO attempts (k, n, reset_at) VALUES (?1, 1, ?2)
     ON CONFLICT(k) DO UPDATE SET n = CASE WHEN reset_at < ?3 THEN 1 ELSE n + 1 END,
       reset_at = CASE WHEN reset_at < ?3 THEN ?2 ELSE reset_at END
     RETURNING n`,
    key, t + seconds * 1000, t,
  );
  if ((row?.n ?? 0) > max) throw new Fail("Too many tries. Wait a few minutes, then try again.");
}
// Exhibition halls share one address between thousands of phones, so per-address limits stay loose.
export async function who() {
  return (await sha(`ip:${clientIp()}`)).slice(0, 24);
}

const COOKIE = "stall";
const LIFE = 60 * 60 * 24 * 60;
export async function startSession(accountId: string, exhibition = "") {
  const token = newId(40);
  await run("INSERT INTO sessions (token_hash, account_id, expires_at, exhibition_id) VALUES (?,?,?,?)", await sha(token), accountId, Date.now() + LIFE * 1000, exhibition);
  setCookie(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: LIFE,
    secure: origin().startsWith("https"),
  });
}
export const openOnPhone = async (exhibition: string) => run("UPDATE sessions SET exhibition_id = ? WHERE token_hash = ?", exhibition, await sha(getCookie(COOKIE) ?? ""));
// A meeting saved before there was any exhibition goes into the first one.
export const adopt = (company: string) =>
  run("UPDATE meetings SET exhibition_id = (SELECT id FROM exhibitions WHERE company_id = ?1 ORDER BY created_at LIMIT 1) WHERE company_id = ?1 AND exhibition_id = '' AND EXISTS (SELECT 1 FROM exhibitions WHERE company_id = ?1)", company);
export async function endSession() {
  const t = getCookie(COOKIE);
  if (t) await run("DELETE FROM sessions WHERE token_hash = ?", await sha(t));
  deleteCookie(COOKIE, { path: "/" });
}

export type Me = {
  account_id: string; person: string; account_phone: string; is_owner: number;
  company_id: string; slug: string; company: string; colour: string; logo_key: string | null; is_admin: number; paid_until: string;
  ex_id: string | null; ex_name: string | null; ex_place: string | null; ex_stall: string | null; ex_starts: string | null; ex_ends: string | null; ex_logo: string | null;
};
export async function me(): Promise<Me | null> {
  const t = getCookie(COOKIE);
  if (!t) return null;
  return one<Me>(
    `SELECT a.id account_id, a.name person, a.phone account_phone, a.is_owner, a.is_admin,
            c.id company_id, c.slug, c.name company, c.colour, c.logo_key, c.paid_until,
            x.id ex_id, x.name ex_name, x.place ex_place, x.stall ex_stall, x.starts_on ex_starts, x.ends_on ex_ends, x.logo_key ex_logo
     FROM sessions s JOIN accounts a ON a.id = s.account_id JOIN companies c ON c.id = a.company_id
       LEFT JOIN exhibitions x ON x.id = s.exhibition_id AND x.company_id = c.id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    await sha(t), Date.now(),
  );
}
export async function mustMe() {
  const m = await me();
  if (!m) throw new Fail("Your sign-in has ended. Sign in again to carry on.");
  return m;
}
export async function mustOwner() {
  const m = await mustMe();
  if (!m.is_owner) throw new Fail("Only the person who created the account can do this.");
  return m;
}

export async function mustAdmin() {
  const m = await mustMe();
  if (!m.is_admin) throw new Fail("Only the owner of Stallcard can do this.");
  return m;
}
// The seller's own company never runs out.
export const reach = (m: Me, on = dayKey(Date.now())) => (m.is_admin ? "open" : access(m.paid_until, on));

export function origin() {
  const r = getRequest();
  const u = new URL(r.url);
  const proto = r.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  const local = /^(localhost|127\.)/.test(u.hostname);
  return `${local ? proto : "https"}://${u.host}`;
}

export const list = (s: string | null | undefined): string[] => {
  try { const v = JSON.parse(s || "[]"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
};

export async function wipeCompany(id: string) {
  const f = await all<{ k: string }>(
    `SELECT front_key k FROM visitors WHERE company_id = ?1 AND front_key IS NOT NULL
     UNION SELECT back_key FROM visitors WHERE company_id = ?1 AND back_key IS NOT NULL
     UNION SELECT logo_key FROM companies WHERE id = ?1 AND logo_key IS NOT NULL
     UNION SELECT photo_key FROM items WHERE company_id = ?1`, id);
  f.push(...(await all<{ k: string }>("SELECT logo_key k FROM exhibitions WHERE company_id = ?1 AND logo_key IS NOT NULL UNION SELECT key FROM voice_notes WHERE company_id = ?1", id)));
  const keys = f.map((x) => x.k).filter((k) => !k.startsWith("/"));
  for (let i = 0; i < keys.length; i += 500) await store().delete(keys.slice(i, i + 500));
  const people = "(SELECT id FROM accounts WHERE company_id = ?)";
  await db().batch([
    ...["visitors", "visitor_phones", "meetings", "voice_notes", "exhibitions", "items", "company_tags", "company_events", "leads", "visits", "reports"].map((t) => stmt(`DELETE FROM ${t} WHERE company_id = ?`, id)),
    ...["sessions", "recovery_codes", "reset_codes"].map((t) => stmt(`DELETE FROM ${t} WHERE account_id IN ${people}`, id)),
    stmt("DELETE FROM accounts WHERE company_id = ?", id),
    stmt("DELETE FROM companies WHERE id = ?", id),
  ]);
}

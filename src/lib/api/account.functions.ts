import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { addDays, cleanPhone, dayKey } from "../format";
import { FOREVER } from "../plan";
import { COLOUR_KEYS } from "../colours";
import {
  act, all, checkPass, db, endSession, Fail, hashPass, limit, list, me, mustMe, mustOwner, newId, one, origin, reach,
  run, sha, startSession, stmt, wastePass, who, wipeCompany,
} from "../core.server";

const text = (max: number) => z.string().trim().max(max);
const password = z.string().max(100);
const okPass = (p: string) => { if (p.length < 8) throw new Fail("Use at least 8 characters for the password."); };
const okPhone = (p: string) => {
  const c = cleanPhone(p);
  if (!c) throw new Fail("Check the mobile number. Outside India, start with + and the country code.");
  return c;
};

export const getMe = createServerFn({ method: "GET" }).handler(async () => {
  const m = await me();
  if (!m) return null;
  const c = (await one<{ reasons: string; products: string; wa_text: string }>("SELECT reasons, products, wa_text FROM companies WHERE id = ?", m.company_id))!;
  const people = await all<{ id: string; name: string }>("SELECT id, name FROM accounts WHERE company_id = ? ORDER BY created_at", m.company_id);
  return {
    id: m.account_id, person: m.person, phone: m.account_phone, owner: !!m.is_owner, admin: !!m.is_admin, access: reach(m), until: m.is_admin ? FOREVER : m.paid_until, companyId: m.company_id, company: m.company,
    colour: m.colour, logo: m.logo_key,
    ex: m.ex_id ? { id: m.ex_id, name: m.ex_name!, place: m.ex_place!, stall: m.ex_stall!, starts: m.ex_starts!, ends: m.ex_ends!, logo: m.ex_logo } : null,
    reasons: list(c.reasons), products: list(c.products), waText: c.wa_text, people,
  };
});
const WA_TEXT = "Hello {name}, thank you for visiting {company} at {exhibition}. This is {me}. Please save my number. I will send you the details we discussed.";
export type Portal = NonNullable<Awaited<ReturnType<typeof getMe>>>;

export const register = createServerFn({ method: "POST" })
  .inputValidator(z.object({ company: text(80), person: text(60), phone: text(24), password, colour: z.string() }))
  .handler(({ data }) => act(async () => {
    if (data.company.length < 2) throw new Fail("Enter your company name.");
    if (data.person.length < 2) throw new Fail("Enter your name.");
    const phone = okPhone(data.phone);
    okPass(data.password);
    await limit(`reg:${await who()}`, 100, 3600);
    if (await one("SELECT 1 x FROM accounts WHERE phone = ?", phone)) throw new Fail("This mobile number already has an account. Sign in instead.");
    const cid = newId(), aid = newId(), t = Date.now(), pass = await hashPass(data.password);
    const colour = (COLOUR_KEYS as string[]).includes(data.colour) ? data.colour : "green";
    // Until somebody runs the owner's page there is nobody to give access, so nobody is kept waiting.
    const run_by = await one("SELECT 1 x FROM accounts WHERE is_admin = 1"), trial = (await one<{ n: number }>("SELECT trial_days n FROM seller WHERE id = 1"))?.n ?? 0;
    const until = !run_by ? FOREVER : trial ? addDays(dayKey(t), trial - 1) : "";
    await db().batch([
      stmt("INSERT INTO companies (id, slug, name, person, phone, show_phone, colour, wa_text, team_code, paid_until, created_at, updated_at) VALUES (?,?,?,?,?,0,?,?,?,?,?,?)",
        cid, `p-${cid}`, data.company, data.person, phone, colour, WA_TEXT, newId(12), until, t, t),
      stmt("INSERT INTO accounts (id, company_id, name, phone, pass_hash, is_owner, created_at) VALUES (?,?,?,?,?,1,?)", aid, cid, data.person, phone, pass, t),
    ]);
    await startSession(aid);
    return true;
  }));

export const login = createServerFn({ method: "POST" })
  .inputValidator(z.object({ phone: text(24), password }))
  .handler(({ data }) => act(async () => {
    const phone = okPhone(data.phone);
    await limit(`in:${phone}`, 10, 900);
    await limit(`inip:${await who()}`, 1000, 900);
    const a = await one<{ id: string; pass_hash: string }>("SELECT id, pass_hash FROM accounts WHERE phone = ?", phone);
    if (!a) await wastePass(data.password);
    if (!a || !(await checkPass(data.password, a.pass_hash))) throw new Fail("That number and password don't match.");
    await run("DELETE FROM attempts WHERE k = ?", `in:${phone}`);
    await run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
    await startSession(a.id);
    return true;
  }));

export const logout = createServerFn({ method: "POST" }).handler(() => act(async () => (await endSession(), true)));

export const changePassword = createServerFn({ method: "POST" })
  .inputValidator(z.object({ old: password, next: password }))
  .handler(({ data }) => act(async () => {
    const m = await mustMe();
    await limit(`pw:${m.account_id}`, 10, 900);
    okPass(data.next);
    const a = await one<{ pass_hash: string }>("SELECT pass_hash FROM accounts WHERE id = ?", m.account_id);
    if (!a || !(await checkPass(data.old, a.pass_hash))) throw new Fail("The current password is wrong.");
    await run("UPDATE accounts SET pass_hash = ? WHERE id = ?", await hashPass(data.next), m.account_id);
    await run("DELETE FROM sessions WHERE account_id = ?", m.account_id);
    await startSession(m.account_id, m.ex_id ?? "");
    return true;
  }));

export const newRecovery = createServerFn({ method: "POST" }).handler(() => act(async () => {
  const m = await mustMe();
  const code = [newId(4), newId(4), newId(4), newId(4)].join("-");
  await run("INSERT INTO recovery_codes (account_id, code_hash, created_at) VALUES (?,?,?) ON CONFLICT(account_id) DO UPDATE SET code_hash = excluded.code_hash, created_at = excluded.created_at",
    m.account_id, await sha(code), Date.now());
  return { code };
}));

export const makeResetLink = createServerFn({ method: "POST" }).inputValidator(z.object({ id: z.string().max(40) })).handler(({ data }) => act(async () => {
  const m = await mustOwner();
  const a = await one<{ name: string }>("SELECT name FROM accounts WHERE id = ? AND company_id = ? AND is_owner = 0", data.id, m.company_id);
  if (!a) throw new Fail("This person is no longer in your team.");
  const code = newId(32);
  await run("DELETE FROM reset_codes WHERE account_id = ?", data.id);
  await run("INSERT INTO reset_codes (code_hash, account_id, expires_at) VALUES (?,?,?)", await sha(code), data.id, Date.now() + 86_400_000);
  return { link: `${origin()}/reset#${code}`, name: a.name };
}));

// Works with a link from the owner, or with a mobile number and the recovery code saved earlier.
export const resetPassword = createServerFn({ method: "POST" })
  .inputValidator(z.object({ code: z.string().trim().max(64), phone: text(24), password }))
  .handler(({ data }) => act(async () => {
    okPass(data.password);
    await limit(`rs:${await who()}`, 40, 900);
    let id: string | undefined;
    if (data.phone) {
      const phone = okPhone(data.phone);
      await limit(`rc:${phone}`, 8, 3600);
      id = (await one<{ account_id: string }>("DELETE FROM recovery_codes WHERE code_hash = ? AND account_id = (SELECT id FROM accounts WHERE phone = ?) RETURNING account_id", await sha(data.code.toLowerCase()), phone))?.account_id;
      if (!id) throw new Fail("That number and recovery code don't match.");
    } else {
      id = (await one<{ account_id: string }>("DELETE FROM reset_codes WHERE code_hash = ? AND expires_at > ? RETURNING account_id", await sha(data.code), Date.now()))?.account_id;
      if (!id) throw new Fail("This link has been used or is more than a day old. Ask for a new one.");
    }
    await run("UPDATE accounts SET pass_hash = ? WHERE id = ?", await hashPass(data.password), id);
    await run("DELETE FROM sessions WHERE account_id = ?", id);
    await startSession(id);
    return true;
  }));

export const getTeam = createServerFn({ method: "GET" }).handler(() => act(async () => {
  const m = await mustMe();
  const c = await one<{ team_code: string }>("SELECT team_code FROM companies WHERE id = ?", m.company_id);
  const people = await all<{ id: string; name: string; phone: string; is_owner: number }>("SELECT id, name, phone, is_owner FROM accounts WHERE company_id = ? ORDER BY created_at", m.company_id);
  return { link: `${origin()}/join/${c!.team_code}`, people };
}));

export const getInvite = createServerFn({ method: "GET" })
  .inputValidator(z.object({ code: z.string().max(40) }))
  .handler(async ({ data }) => one<{ name: string; colour: string }>("SELECT name, colour FROM companies WHERE team_code = ? AND status = 'live' AND is_sample = 0", data.code));

export const joinTeam = createServerFn({ method: "POST" })
  .inputValidator(z.object({ code: z.string().max(40), person: text(60), phone: text(24), password }))
  .handler(({ data }) => act(async () => {
    if (data.person.length < 2) throw new Fail("Enter your name.");
    const phone = okPhone(data.phone);
    okPass(data.password);
    await limit(`join:${await who()}`, 100, 3600);
    const c = await one<{ id: string }>("SELECT id FROM companies WHERE team_code = ? AND status = 'live' AND is_sample = 0", data.code);
    if (!c) throw new Fail("This link no longer works. Ask for a new one.");
    if (await one("SELECT 1 x FROM accounts WHERE phone = ?", phone)) throw new Fail("This mobile number already has an account.");
    const id = newId();
    await run("INSERT INTO accounts (id, company_id, name, phone, pass_hash, created_at) VALUES (?,?,?,?,?,?)", id, c.id, data.person, phone, await hashPass(data.password), Date.now());
    await startSession(id);
    return true;
  }));

export const removePerson = createServerFn({ method: "POST" }).inputValidator(z.object({ id: z.string().max(40) })).handler(({ data }) => act(async () => {
  const m = await mustOwner();
  if (data.id === m.account_id) throw new Fail("You can't remove yourself.");
  if (await run("DELETE FROM accounts WHERE id = ? AND company_id = ?", data.id, m.company_id)) {
    await run("DELETE FROM sessions WHERE account_id = ?", data.id);
    await run("UPDATE companies SET team_code = ? WHERE id = ?", newId(12), m.company_id);
  }
  return true;
}));

const words = z.array(text(40)).max(40);
export const saveSettings = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: text(80), colour: z.string(), reasons: words, products: words, waText: text(600) }))
  .handler(({ data }) => act(async () => {
    const m = await mustMe();
    if (data.name.length < 2) throw new Fail("Enter your company name.");
    const uniq = (a: string[]) => JSON.stringify([...new Map(a.filter(Boolean).map((x) => [x.toLowerCase(), x])).values()]);
    await run("UPDATE companies SET name = ?, colour = ?, reasons = ?, products = ?, wa_text = ?, updated_at = ? WHERE id = ?",
      data.name, (COLOUR_KEYS as string[]).includes(data.colour) ? data.colour : m.colour, uniq(data.reasons), uniq(data.products), data.waText, Date.now(), m.company_id);
    return true;
  }));

export const deleteCompany = createServerFn({ method: "POST" }).inputValidator(z.object({ password })).handler(({ data }) => act(async () => {
  const m = await mustOwner();
  if (m.is_admin) throw new Fail("This account runs the owner's page, so it can't be deleted here.");
  await limit(`pw:${m.account_id}`, 10, 900);
  const a = await one<{ pass_hash: string }>("SELECT pass_hash FROM accounts WHERE id = ?", m.account_id);
  if (!a || !(await checkPass(data.password, a.pass_hash))) throw new Fail("That password is wrong.");
  await endSession();
  await wipeCompany(m.company_id);
  return true;
}));

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { act, all, Fail, limit, me, mustAdmin, mustMe, newId, one, run, sha, type Out } from "../core.server";
import { addDays, cleanPhone, dayKey } from "../format";
import { FOREVER } from "../plan";

const text = (max: number) => z.string().trim().max(max), id = z.string().max(40);
export type Plan = { id: string; name: string; price: number; days: number };
export type Seller = { name: string; upi: string; phone: string; email: string; address: string; refunds: string; trial_days: number };
export type Payment = { id: string; company_id: string; company_name: string; person: string; plan_name: string; price: number; days: number; ref: string; state: "waiting" | "received" | "declined"; created_at: number };
export type Client = { id: string; name: string; person: string; phone: string; until: string; joined: number; people: number; visitors: number; last: number | null };

const plans = () => all<Plan>("SELECT id, name, price, days FROM plans ORDER BY days, price");
const seller = async () => (await one<Seller>("SELECT name, upi, phone, email, address, refunds, trial_days FROM seller WHERE id = 1"))!;
const PAY = "id, company_id, company_name, person, plan_name, price, days, ref, state, created_at";

// Shown on the public pages that customers and payment companies look for.
export const getSeller = createServerFn({ method: "GET" }).handler(async () => {
  const [s, p, m] = await Promise.all([seller(), plans(), me()]);
  return { inside: !!m, ready: !!(s.name && s.phone), name: s.name, phone: s.phone, email: s.email, address: s.address, refunds: s.refunds, plans: p };
});

export const getPlan = createServerFn({ method: "GET" }).handler(() => act(async () => {
  const m = await mustMe();
  const [s, p, paid] = await Promise.all([seller(), plans(), all<Payment>(`SELECT ${PAY} FROM payments WHERE company_id = ? ORDER BY created_at DESC LIMIT 30`, m.company_id)]);
  return { plans: p, name: s.name, upi: s.upi, phone: s.phone, paid };
}));

export const sayPaid = createServerFn({ method: "POST" }).inputValidator(z.object({ plan: id, ref: text(40) })).handler(({ data }) => act(async () => {
  const m = await mustMe();
  await limit(`pay:${m.company_id}`, 20, 86_400);
  const ref = data.ref.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z0-9]{8,35}$/.test(ref)) throw new Fail("Enter the UPI transaction ID from your payment app. It usually has 12 digits.");
  const p = await one<Plan>("SELECT id, name, price, days FROM plans WHERE id = ?", data.plan);
  if (!p) throw new Fail("This plan has changed. Reload the page and choose again.");
  if (await one("SELECT 1 x FROM payments WHERE company_id = ? AND state = 'waiting'", m.company_id)) throw new Fail("Your last payment is still being checked.");
  if (await one("SELECT 1 x FROM payments WHERE ref = ? AND state <> 'declined'", ref)) throw new Fail("This transaction ID has already been used.");
  await run("INSERT INTO payments (id, company_id, company_name, person, plan_name, price, days, ref, created_at) VALUES (?,?,?,?,?,?,?,?,?)", newId(), m.company_id, m.company, m.person, p.name, p.price, p.days, ref, Date.now());
  return true;
}));

export const claimOwner = createServerFn({ method: "POST" }).inputValidator(z.object({ code: z.string().max(64) })).handler(({ data }) => act(async () => {
  const m = await mustMe();
  await limit(`own:${m.account_id}`, 10, 3600);
  const hash = await sha(data.code);
  if (!(await run("UPDATE admin_codes SET used_by = ?, used_at = ? WHERE code_hash = ? AND used_by IS NULL", m.account_id, Date.now(), hash))) throw new Fail("This link doesn't work, or it has already been used.");
  await run("UPDATE accounts SET is_admin = 1 WHERE id = ?", m.account_id);
  return true;
}));

export type Desk = { person: string; phone: string; company: string; clients: Client[]; waiting: Payment[]; settled: Payment[]; plans: Plan[]; seller: Seller };
export const getDesk = createServerFn({ method: "GET" }).handler(async (): Promise<Out<Desk | { person: string; phone: string; company: string; clients: null } | null>> => act(async () => {
  const m = await me();
  if (!m) return null;
  const who = { person: m.person, phone: m.account_phone, company: m.company };
  if (!m.is_admin) return { ...who, clients: null };
  // Counts only. The people a company has met are never sent to this page.
  const [clients, waiting, settled, p, s] = await Promise.all([
    all<Client>(`SELECT c.id, c.name, c.person, c.phone, c.paid_until until, c.created_at joined,
        (SELECT count(*) FROM accounts WHERE company_id = c.id) people, (SELECT count(*) FROM visitors WHERE company_id = c.id) visitors, (SELECT max(met_at) FROM meetings WHERE company_id = c.id) last
      FROM companies c WHERE c.is_sample = 0 AND EXISTS (SELECT 1 FROM accounts WHERE company_id = c.id) ORDER BY c.created_at DESC LIMIT 2000`),
    all<Payment>(`SELECT ${PAY} FROM payments WHERE state = 'waiting' ORDER BY created_at`),
    all<Payment>(`SELECT ${PAY} FROM payments WHERE state <> 'waiting' ORDER BY settled_at DESC LIMIT 100`), plans(), seller(),
  ]);
  return { ...who, clients, waiting, settled, plans: p, seller: s };
}));

export const setAccess = createServerFn({ method: "POST" }).inputValidator(z.object({ id, until: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/) })).handler(({ data }) => act(async () => {
  await mustAdmin();
  if (!(await run("UPDATE companies SET paid_until = ? WHERE id = ? AND is_sample = 0", data.until, data.id))) throw new Fail("This company has deleted its account.");
  return true;
}));

export const settle = createServerFn({ method: "POST" }).inputValidator(z.object({ id, received: z.boolean() })).handler(({ data }) => act(async () => {
  await mustAdmin();
  // Claimed first, so tapping twice can't add the days twice.
  const p = await one<{ company_id: string; days: number }>("UPDATE payments SET state = ?, settled_at = ? WHERE id = ? AND state = 'waiting' RETURNING company_id, days", data.received ? "received" : "declined", Date.now(), data.id);
  if (!p) throw new Fail("This payment was already dealt with.");
  if (!data.received) return true;
  const c = await one<{ paid_until: string }>("SELECT paid_until FROM companies WHERE id = ?", p.company_id), today = dayKey(Date.now());
  // Paying early never loses days: they are added after the current end.
  if (c && c.paid_until !== FOREVER) await run("UPDATE companies SET paid_until = ? WHERE id = ?", c.paid_until >= today ? addDays(c.paid_until, p.days) : addDays(today, p.days - 1), p.company_id);
  return true;
}));

export const savePlan = createServerFn({ method: "POST" }).inputValidator(z.object({ id, name: text(60), price: z.number().int().min(1).max(1_000_000), days: z.number().int().min(1).max(3650) })).handler(({ data: d }) => act(async () => {
  await mustAdmin();
  if (d.name.length < 2) throw new Fail("Enter a name for the plan.");
  if (d.id) await run("UPDATE plans SET name = ?, price = ?, days = ? WHERE id = ?", d.name, d.price, d.days, d.id);
  else await run("INSERT INTO plans (id, name, price, days, created_at) VALUES (?,?,?,?,?)", newId(), d.name, d.price, d.days, Date.now());
  return true;
}));
export const deletePlan = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(({ data }) => act(async () => { await mustAdmin(); await run("DELETE FROM plans WHERE id = ?", data.id); return true; }));

export const saveSeller = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: text(80), upi: text(80), phone: text(24), email: text(120), address: text(300), refunds: text(3000), trial_days: z.number().int().min(0).max(90) }))
  .handler(({ data: d }) => act(async () => {
    await mustAdmin();
    const upi = d.upi.replace(/\s/g, "");
    if (upi && !/^[A-Za-z0-9._-]{2,64}@[A-Za-z][A-Za-z0-9.]{1,40}$/.test(upi)) throw new Fail("Check the UPI ID. It looks like name@bank.");
    if (upi && !d.name) throw new Fail("Enter the name customers will see when they pay.");
    const phone = d.phone ? cleanPhone(d.phone) : "";
    if (phone === null) throw new Fail("Check the mobile number.");
    if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) throw new Fail("Check the email address.");
    await run("UPDATE seller SET name = ?, upi = ?, phone = ?, email = ?, address = ?, refunds = ?, trial_days = ? WHERE id = 1", d.name, upi, phone, d.email, d.address, d.refunds, d.trial_days);
    return true;
  }));

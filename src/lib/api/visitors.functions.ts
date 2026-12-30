import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { cleanPhone, dayKey, safeUrl } from "../format";
import { act, all, db, Fail, limit, list, mustMe, newId, one, reach, run, stmt, store, type Me } from "../core.server";
import { loadVisitors, V, type VRow } from "../visitors.server";
import type { Meeting, Visitor, Voice } from "../visitors.server";

export type { Meeting, Visitor, Voice };

const text = (max: number) => z.string().trim().max(max);
const id = z.string().regex(/^[a-z0-9]{6,40}$/);
const date = z.string().regex(/^\d{4}-\d\d-\d\d$/).or(z.literal(""));
const heat = z.enum(["hot", "warm", "cold"]);
const words = z.array(text(40)).max(40);

const person = {
  name: text(80), role: text(80), firm: text(120), phones: z.array(text(24)).max(5), email: text(120), website: text(160),
  address: text(300), city: text(60), gstin: text(20),
};
// Numbers that can't be tidied are kept as typed, so nothing written at the stall is lost.
const numbers = (p: string[]) => [...new Set(p.filter(Boolean).map((x) => cleanPhone(x) ?? x))];
const site = (u: string) => (u ? safeUrl(u) || u : "");

export const getVisitors = createServerFn({ method: "GET" }).handler(() => act(async () => loadVisitors((await mustMe()).company_id)));

const link = (m: Me, vid: string, phones: string[]) => [
  stmt("DELETE FROM visitor_phones WHERE visitor_id = ? AND company_id = ?", vid, m.company_id),
  ...phones.map((p) => stmt("INSERT INTO visitor_phones (company_id, phone, visitor_id) VALUES (?,?,?) ON CONFLICT DO NOTHING", m.company_id, p, vid)),
];

// The phone makes up the meeting's id, so a save that is sent twice on bad signal is still one entry.
export const saveVisit = createServerFn({ method: "POST" })
  .inputValidator(z.object({ meetingId: id, exhibition: z.string().max(40).default(""), visitorId: z.string().max(40), ...person, heat: heat.or(z.literal("")), follow: date, people: words, reasons: words, products: words, note: text(2000), at: z.number().int() }))
  .handler(({ data: d }) => act(async () => {
    const m = await mustMe();
    await limit(`visit:${m.company_id}`, 600, 3600);
    const phones = numbers(d.phones);
    if (!d.name && !d.firm && !phones.length && !d.email) throw new Fail("Add a name, company, number or email first.");
    const sent = await one<{ visitor_id: string }>("SELECT visitor_id FROM meetings WHERE id = ? AND company_id = ?", d.meetingId, m.company_id);
    if (sent) return { id: sent.visitor_id, again: false };
    const t = Date.now(), at = Math.min(t, Math.max(t - 30 * 86_400_000, d.at));
    // Someone met before the last day still goes in, even if the phone sends it later.
    if (reach(m) !== "open" && !(d.at <= t && reach(m, dayKey(at)) === "open")) throw new Fail(m.paid_until ? "Your subscription has ended. Renew it to add visitors." : "Your account is waiting for access.");
    // The exhibition that was open on the phone when the visitor was met, even if it is sent later.
    const ex = await one<{ id: string }>("SELECT id FROM exhibitions WHERE company_id = ?1 ORDER BY CASE id WHEN ?2 THEN 0 WHEN ?3 THEN 1 ELSE 2 END, created_at DESC LIMIT 1", m.company_id, d.exhibition, m.ex_id ?? "");
    if (!ex) throw new Fail("Add an exhibition first.");
    let old: VRow | null = null;
    if (d.visitorId) old = await one<VRow>(`SELECT ${V} FROM visitors WHERE id = ? AND company_id = ?`, d.visitorId, m.company_id);
    for (const p of phones) if (!old) old = await one<VRow>(`SELECT ${V} FROM visitors WHERE id = (SELECT visitor_id FROM visitor_phones WHERE company_id = ?1 AND phone = ?2) AND company_id = ?1`, m.company_id, p);
    // Colleagues can share a landline, so a different name on the same number is a different person.
    const first = (s: string) => s.toLowerCase().replace(/[^\p{L} ]/gu, "").split(" ").filter((w) => w.length > 2);
    if (old && !d.visitorId && d.name && old.name && !first(d.name).some((w) => first(old!.name).includes(w))) old = null;
    const vid = old?.id ?? newId();
    const meeting = stmt("INSERT INTO meetings (id, company_id, visitor_id, people, reasons, products, note, exhibition_id, saved_by, met_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",
      d.meetingId, m.company_id, vid, JSON.stringify(d.people.length ? d.people : [m.person]), JSON.stringify(d.reasons), JSON.stringify(d.products), d.note, ex.id, m.account_id, at);
    if (old) {
      const all_ = [...new Set([...list(old.phones), ...phones])].slice(0, 6), keep = (a: string, b: string) => a || b;
      await db().batch([
        stmt(`UPDATE visitors SET name=?, role=?, firm=?, phones=?, email=?, website=?, address=?, city=?, gstin=?, heat=?, follow_on=?, updated_at=? WHERE id = ? AND company_id = ?`,
          keep(old.name, d.name), keep(old.role, d.role), keep(old.firm, d.firm), JSON.stringify(all_), keep(old.email, d.email), keep(old.website, site(d.website)), keep(old.address, d.address), keep(old.city, d.city), keep(old.gstin, d.gstin),
          d.heat || old.heat, d.follow || old.follow_on, t, vid, m.company_id),
        ...link(m, vid, all_), meeting,
      ]);
      return { id: vid, again: true };
    }
    await db().batch([
      stmt("INSERT INTO visitors (id, company_id, name, role, firm, phones, email, website, address, city, gstin, heat, follow_on, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        vid, m.company_id, d.name, d.role, d.firm, JSON.stringify(phones), d.email, site(d.website), d.address, d.city, d.gstin, d.heat || "warm", d.follow, t, t),
      ...link(m, vid, phones), meeting,
    ]);
    return { id: vid, again: false };
  }));

export const editVisitor = createServerFn({ method: "POST" }).inputValidator(z.object({ id, ...person })).handler(({ data: d }) => act(async () => {
  const m = await mustMe();
  const phones = numbers(d.phones);
  if (!d.name && !d.firm && !phones.length && !d.email) throw new Fail("Keep a name, company, number or email.");
  if (!(await run("UPDATE visitors SET name=?, role=?, firm=?, phones=?, email=?, website=?, address=?, city=?, gstin=?, updated_at=? WHERE id = ? AND company_id = ?",
    d.name, d.role, d.firm, JSON.stringify(phones), d.email, site(d.website), d.address, d.city, d.gstin, Date.now(), d.id, m.company_id))) throw new Fail("This entry was deleted.");
  await db().batch(link(m, d.id, phones));
  return true;
}));

export const setNext = createServerFn({ method: "POST" }).inputValidator(z.object({ id, heat: heat.optional(), follow: date.optional() })).handler(({ data: d }) => act(async () => {
  const m = await mustMe();
  if (d.heat) await run("UPDATE visitors SET heat = ? WHERE id = ? AND company_id = ?", d.heat, d.id, m.company_id);
  if (d.follow !== undefined) await run("UPDATE visitors SET follow_on = ? WHERE id = ? AND company_id = ?", d.follow, d.id, m.company_id);
  return true;
}));

export const editMeeting = createServerFn({ method: "POST" }).inputValidator(z.object({ id, people: words, reasons: words, products: words, note: text(2000) })).handler(({ data: d }) => act(async () => {
  const m = await mustMe();
  if (!d.people.length) throw new Fail("Pick who met them.");
  await run("UPDATE meetings SET people = ?, reasons = ?, products = ?, note = ? WHERE id = ? AND company_id = ?",
    JSON.stringify(d.people), JSON.stringify(d.reasons), JSON.stringify(d.products), d.note, d.id, m.company_id);
  return true;
}));

export const deleteVisitor = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(({ data }) => act(async () => {
  const m = await mustMe();
  const v = await one<{ front_key: string | null; back_key: string | null }>("DELETE FROM visitors WHERE id = ? AND company_id = ? RETURNING front_key, back_key", data.id, m.company_id);
  if (!v) return true;
  const said = await all<{ key: string }>(`DELETE FROM voice_notes WHERE company_id = ?1 AND meeting_id IN (SELECT id FROM meetings WHERE visitor_id = ?2 AND company_id = ?1) RETURNING key`, m.company_id, data.id);
  await db().batch([
    stmt("DELETE FROM meetings WHERE visitor_id = ? AND company_id = ?", data.id, m.company_id),
    stmt("DELETE FROM visitor_phones WHERE visitor_id = ? AND company_id = ?", data.id, m.company_id),
  ]);
  const k = [v.front_key, v.back_key, ...said.map((x) => x.key)].filter(Boolean) as string[];
  if (k.length) await store().delete(k);
  return true;
}));

export const deleteVoice = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(({ data }) => act(async () => {
  const m = await mustMe();
  const v = await one<{ key: string }>("DELETE FROM voice_notes WHERE id = ? AND company_id = ? RETURNING key", data.id, m.company_id);
  if (v) await store().delete(v.key);
  return true;
}));

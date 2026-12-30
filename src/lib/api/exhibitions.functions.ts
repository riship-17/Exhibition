import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { act, adopt, all, Fail, mustMe, mustOwner, newId, one, openOnPhone, reach, run, store } from "../core.server";

const id = z.string().max(40), text = (max: number) => z.string().trim().max(max);
const date = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/);
export type Exhibition = { id: string; name: string; place: string; stall: string; starts: string; ends: string; logo: string | null; visitors: number };

export const getExhibitions = createServerFn({ method: "GET" }).handler(() => act(async () => {
  const m = await mustMe();
  return all<Exhibition>(`SELECT x.id, x.name, x.place, x.stall, x.starts_on starts, x.ends_on ends, x.logo_key logo,
      (SELECT count(DISTINCT visitor_id) FROM meetings WHERE exhibition_id = x.id) visitors
    FROM exhibitions x WHERE x.company_id = ? ORDER BY CASE WHEN x.starts_on = '' THEN 1 ELSE 0 END, x.starts_on DESC, x.created_at DESC`, m.company_id);
}));

export const saveExhibition = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id, name: text(80), place: text(120), stall: text(40), starts: date, ends: date }))
  .handler(({ data: d }) => act(async () => {
    const m = await mustMe();
    if (!d.id && reach(m) !== "open") throw new Fail(m.paid_until ? "Your subscription has ended. Renew it to add an exhibition." : "Your account is waiting for access.");
    if (d.name.length < 2) throw new Fail("Enter the exhibition's name.");
    const ends = d.ends || d.starts, starts = d.starts || d.ends;
    if (starts > ends) throw new Fail("The last day is before the first day.");
    if (d.id) {
      if (!(await run("UPDATE exhibitions SET name = ?, place = ?, stall = ?, starts_on = ?, ends_on = ? WHERE id = ? AND company_id = ?", d.name, d.place, d.stall, starts, ends, d.id, m.company_id))) throw new Fail("This exhibition was deleted.");
      return { id: d.id };
    }
    if (((await one<{ n: number }>("SELECT count(*) n FROM exhibitions WHERE company_id = ?", m.company_id))?.n ?? 0) >= 300) throw new Fail("Delete an old exhibition first.");
    const x = newId();
    await run("INSERT INTO exhibitions (id, company_id, name, place, stall, starts_on, ends_on, created_at) VALUES (?,?,?,?,?,?,?,?)", x, m.company_id, d.name, d.place, d.stall, starts, ends, Date.now());
    await adopt(m.company_id);
    return { id: x };
  }));

// Each phone has one exhibition open at a time. New visitors on that phone go into it.
export const openExhibition = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(({ data }) => act(async () => {
  const m = await mustMe();
  if (!(await one("SELECT 1 x FROM exhibitions WHERE id = ? AND company_id = ?", data.id, m.company_id))) throw new Fail("This exhibition was deleted.");
  await adopt(m.company_id);
  await openOnPhone(data.id);
  return true;
}));

export const deleteExhibition = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(({ data }) => act(async () => {
  const m = await mustOwner();
  const x = await one<{ logo_key: string | null }>("DELETE FROM exhibitions WHERE id = ?1 AND company_id = ?2 AND NOT EXISTS (SELECT 1 FROM meetings WHERE exhibition_id = ?1) RETURNING logo_key", data.id, m.company_id);
  if (!x) throw new Fail("This exhibition has visitors in it, so it can't be deleted.");
  if (x.logo_key) await store().delete(x.logo_key);
  await run("UPDATE sessions SET exhibition_id = '' WHERE exhibition_id = ?", data.id);
  return true;
}));

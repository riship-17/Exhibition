import { all, list } from "./core.server";

type Details = { name: string; role: string; firm: string; phones: string[]; email: string; website: string; address: string; city: string; gstin: string };
export type Voice = { id: string; key: string; secs: number; person: string };
export type Meeting = { id: string; visitor_id: string; people: string[]; reasons: string[]; products: string[]; note: string; ex: string; show: string; at: number; voice: Voice[] };
export type Visitor = Details & { id: string; heat: string; follow: string; front: string | null; back: string | null; at: number; meetings: Meeting[] };

export type VRow = { id: string; name: string; role: string; firm: string; phones: string; email: string; website: string; address: string; city: string; gstin: string; heat: string; follow_on: string; front_key: string | null; back_key: string | null; updated_at: number };
type MRow = { id: string; visitor_id: string; people: string; reasons: string; products: string; note: string; exhibition_id: string; show: string | null; met_at: number };
export const V = "id, name, role, firm, phones, email, website, address, city, gstin, heat, follow_on, front_key, back_key, updated_at";
const shape = (v: VRow, ms: MRow[], said: Map<string, Voice[]>): Visitor => ({
  id: v.id, name: v.name, role: v.role, firm: v.firm, phones: list(v.phones), email: v.email, website: v.website, address: v.address, city: v.city, gstin: v.gstin,
  heat: v.heat, follow: v.follow_on, front: v.front_key, back: v.back_key, at: ms[0]?.met_at ?? v.updated_at,
  meetings: ms.map((m) => ({ id: m.id, visitor_id: m.visitor_id, people: list(m.people), reasons: list(m.reasons), products: list(m.products), note: m.note, ex: m.exhibition_id, show: m.show ?? "", at: m.met_at, voice: said.get(m.id) ?? [] })),
});

export const loadVisitors = async (companyId: string): Promise<Visitor[]> => {
  const [v, m, n] = await Promise.all([
    all<VRow>(`SELECT ${V} FROM visitors WHERE company_id = ? ORDER BY updated_at DESC LIMIT 5000`, companyId),
    all<MRow>("SELECT m.id, m.visitor_id, m.people, m.reasons, m.products, m.note, m.exhibition_id, x.name show, m.met_at FROM meetings m LEFT JOIN exhibitions x ON x.id = m.exhibition_id WHERE m.company_id = ? ORDER BY m.met_at DESC LIMIT 20000", companyId),
    all<Voice & { meeting_id: string }>("SELECT id, meeting_id, key, secs, person FROM voice_notes WHERE company_id = ? ORDER BY created_at LIMIT 20000", companyId),
  ]);
  const by = new Map<string, MRow[]>();
  for (const x of m) by.set(x.visitor_id, [...(by.get(x.visitor_id) ?? []), x]);
  const said = new Map<string, Voice[]>();
  for (const { meeting_id, ...x } of n) said.set(meeting_id, [...(said.get(meeting_id) ?? []), x]);
  return v.map((x) => shape(x, by.get(x.id) ?? [], said)).sort((a, b) => b.at - a.at);
};

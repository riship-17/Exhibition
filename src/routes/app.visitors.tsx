import { createFileRoute, getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { day, dayKey } from "../lib/format";
import { HEATS } from "../ui/kit";
import { Row } from "../ui/visitors";
import { loadAll } from "./app.index";

type S = { q?: string; who?: string; why?: string; heat?: string; day?: string };
const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "") || undefined;
export const Route = createFileRoute("/app/visitors")({
  validateSearch: (s: Record<string, unknown>): S => ({ q: str(s.q), who: str(s.who), why: str(s.why), heat: str(s.heat), day: str(s.day) }),
  loader: ({ context }) => loadAll(context.me.ex?.id),
  component: Visitors,
});
const app = getRouteApi("/app");
function Visitors() {
  const { rows, now } = Route.useLoaderData();
  const s = Route.useSearch(), me = app.useLoaderData();
  const nav = useNavigate({ from: "/app/visitors" });
  const [max, setMax] = useState(60);
  const go = (p: S) => { setMax(60); void nav({ search: { ...s, ...p }, replace: true, resetScroll: false }); };
  const met = useMemo(() => rows.flatMap((v) => v.meetings), [rows]);
  const people = useMemo(() => [...new Set(met.flatMap((m) => m.people))].sort(), [met]), whys = useMemo(() => [...new Set(met.flatMap((m) => [...m.reasons, ...m.products]))].sort(), [met]);
  const days = useMemo(() => [...new Map(met.map((m) => [dayKey(m.at), m.at])).entries()].sort((a, b) => b[1] - a[1]), [met]);
  const list = useMemo(() => {
    const w = (s.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((v) => {
      const hay = [v.name, v.firm, v.city, v.role, v.email, ...v.phones, ...v.phones.map((p) => p.replace(/^\+91/, "")), ...v.meetings.flatMap((m) => [m.note, ...m.reasons, ...m.products])].join(" ").toLowerCase();
      return (!s.heat || v.heat === s.heat) && w.every((x) => hay.includes(x)) && ((!s.who && !s.why && !s.day) || v.meetings.some((m) => (!s.who || m.people.includes(s.who)) && (!s.why || m.reasons.includes(s.why) || m.products.includes(s.why)) && (!s.day || dayKey(m.at) === s.day)));
    });
  }, [rows, s]);
  const any = s.q || s.who || s.why || s.heat || s.day;
  const Sel = ({ k, label, opts }: { k: keyof S; label: string; opts: [string, string][] }) => <label className="field"><span>{label}</span><select className="input" value={s[k] ?? ""} onChange={(e) => go({ [k]: e.target.value || undefined })}><option value="">Any</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  return (
    <main className="view">
      <div className="row between" style={{ marginBottom: 20 }}><h1>Visitors</h1>{rows.length ? <a className="btn slim" href={`/api/excel?ex=${me.ex?.id ?? ""}`} download>Download Excel</a> : null}</div>
      {rows.length ? <>
        <div className="stack">
          <input className="input" type="search" aria-label="Search visitors" placeholder="Name, company, city or number" defaultValue={s.q ?? ""} onChange={(e) => go({ q: e.target.value || undefined })} />
          <div className="two" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <Sel k="who" label="Met by" opts={people.map((p) => [p, p])} /><Sel k="day" label="Day" opts={days.map(([k, at]) => [k, day(at)])} />
            <Sel k="why" label="Reason or product" opts={whys.map((p) => [p, p])} /><Sel k="heat" label="Interest" opts={HEATS.map(([k, t]) => [k, t])} /></div>
          <div className="row between"><p className="soft" role="status">{list.length} {list.length === 1 ? "visitor" : "visitors"}</p>{any ? <Link to="/app/visitors" search={{}} reloadDocument>Clear filters</Link> : null}</div>
        </div>
        <ul className="list" style={{ marginTop: 8 }}>{list.slice(0, max).map((v) => <li key={v.id}><Row v={v} now={now} /></li>)}</ul>
        {list.length > max ? <button className="btn wide" style={{ marginTop: 16 }} onClick={() => setMax(max + 100)}>Show more</button> : null}
      </> : <div className="empty"><h2>No visitors yet</h2><p>Photograph the first visiting card and it appears here for your whole team.</p><Link to="/app/add" className="btn main">Add a visitor</Link></div>}
    </main>
  );
}

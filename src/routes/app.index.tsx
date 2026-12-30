import { createFileRoute, getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { getVisitors } from "../lib/api/visitors.functions";
import { dayKey } from "../lib/format";
import { useState } from "react";
import { Icon, Modal } from "../ui/kit";
import { kept } from "../ui/local";
import { within } from "../lib/within";
import { about, ExForm, ExLogo } from "../ui/exhibition";
import { Row } from "../ui/visitors";

// Everyone this company has met, or only those met at one exhibition.
export const loadAll = async (ex?: string) => {
  const r = await kept("visitors", () => getVisitors());
  if (!r.ok) throw new Error(r.error);
  return { rows: ex ? within(r.data, ex) : r.data, now: Date.now() };
};
export const Route = createFileRoute("/app/")({ loader: ({ context }) => loadAll(context.me.ex?.id), component: Home });
const app = getRouteApi("/app");

function Home() {
  const { rows, now } = Route.useLoaderData();
  const me = app.useLoaderData();
  const today = dayKey(now), router = useRouter(), [edit, setEdit] = useState(false);
  const met = rows.flatMap((v) => v.meetings), days = [...new Set(met.map((m) => dayKey(m.at)))].sort();
  // On show days this is about today. Afterwards it looks at everything.
  const live = met.some((m) => dayKey(m.at) === today), scope = live ? met.filter((m) => dayKey(m.at) === today) : met;
  const hot = rows.filter((v) => v.heat === "hot").length, due = rows.filter((v) => v.follow && v.follow <= today).length;
  const names = [...new Set([...me.people.map((p) => p.name), ...scope.flatMap((m) => m.people)])];
  const tally = names.map((n) => ({ n, c: scope.filter((m) => m.people.includes(n)).length })).sort((a, b) => b.c - a.c), top = Math.max(1, ...tally.map((t) => t.c));
  const why = [...new Set(scope.flatMap((m) => m.reasons))].map((n) => ({ n, c: scope.filter((m) => m.reasons.includes(n)).length })).sort((a, b) => b.c - a.c).slice(0, 5);
  return (
    <main className="view">
      {me.ex ? <div className="exhead"><ExLogo x={me.ex} size={76} /><div className="stack" style={{ gap: 6 }}><h1>{me.ex.name}</h1><p className="soft">{about(me.ex)}</p></div></div> : null}
      <Link to="/app/add" className="btn main wide" style={{ minHeight: 64, fontSize: 21 }}><Icon n="camera" size={28} />Add a visitor</Link>
      {rows.length ? <>
        <div className="stats" style={{ marginTop: 28 }}>
          <Link to="/app/visitors" search={live ? { day: today } : {}}><b className="num">{live ? new Set(scope.map((m) => m.visitor_id)).size : rows.length}</b>{live ? "met today" : "visitors in all"}</Link>
          <Link to="/app/visitors" search={{ heat: "hot" }}><b className="num">{hot}</b>hot</Link>
          <Link to="/app/due"><b className="num">{due}</b>to call now</Link>
        </div>
        <section className="sec"><h2>{live ? "Who met whom today" : "Who met whom"}</h2>
          <div className="tally">{tally.map((t) => <Link key={t.n} to="/app/visitors" search={{ who: t.n, ...(live ? { day: today } : {}) }}><span>{t.n}</span><i style={{ width: `${(t.c / top) * 100}%` }} /><b className="num r">{t.c}</b></Link>)}</div></section>
        {why.length ? <section className="sec"><h2>Why they came</h2><ul className="list">{why.map((w) => <li key={w.n} style={{ padding: "9px 0" }}><Link to="/app/visitors" search={{ why: w.n }} className="row between" style={{ textDecoration: "none", flexWrap: "nowrap" }}><span>{w.n}</span><b className="num">{w.c}</b></Link></li>)}</ul></section> : null}
        <section className="sec"><div className="row between"><h2>Latest</h2><Link to="/app/visitors">See all</Link></div><ul className="list">{rows.slice(0, 5).map((v) => <li key={v.id}><Row v={v} now={now} /></li>)}</ul></section>
        {days.length > 1 && live ? <p className="soft" style={{ marginTop: 20 }}>{rows.length} visitors over {days.length} days.</p> : null}
      </> : (
        <section className="sec"><h2>Before the show</h2>
          <ul className="list">
            <li className="row between" style={{ flexWrap: "nowrap" }}><div><h3>Add your team</h3><p className="soft">Everyone at the stall uses their own phone, so you know who met whom.</p></div><Link to="/app/settings" className="btn slim">Invite</Link></li>
            <li className="row between" style={{ flexWrap: "nowrap" }}><div><h3>Set your products and reasons</h3><p className="soft">They become buttons you tap after each visitor.</p></div><Link to="/app/settings" hash="lists" className="btn slim">Set</Link></li>
            <li><h3>Open this once on Wi-Fi on every phone</h3><p className="soft">The card reader is a 27 MB download. After that it works without signal.</p></li>
          </ul></section>
      )}
      {me.ex ? <section className="sec"><h2>This exhibition</h2><div className="row">{rows.length ? <a className="btn slim" href={`/api/excel?ex=${me.ex.id}`} download>Download Excel</a> : null}<button className="btn slim" onClick={() => setEdit(true)}>Edit details</button><Link to="/app/exhibitions" className="btn slim">Change exhibition</Link></div>
        <Modal open={edit} onClose={() => setEdit(false)} title="Edit exhibition"><ExForm x={me.ex} done={async () => { setEdit(false); await router.invalidate(); }} /></Modal></section> : null}
    </main>
  );
}

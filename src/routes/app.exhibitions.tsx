import { createFileRoute, getRouteApi, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { getExhibitions, openExhibition, type Exhibition } from "../lib/api/exhibitions.functions";
import { dayKey, shortDate } from "../lib/format";
import { about, ExForm, ExLogo } from "../ui/exhibition";
import { Err, Modal, useAct, useAwake } from "../ui/kit";
import { kept } from "../ui/local";

export const Route = createFileRoute("/app/exhibitions")({
  loader: async () => { const r = await kept("exhibitions", () => getExhibitions()); if (!r.ok) throw new Error(r.error); return { all: r.data, today: dayKey(Date.now()) }; },
  component: Exhibitions,
});
const app = getRouteApi("/app");
const stage = (x: Exhibition, t: string) => (!x.starts ? 1 : x.starts <= t && t <= x.ends ? 0 : x.starts > t ? 1 : 2);

function Exhibitions() {
  const { all, today } = Route.useLoaderData(), me = app.useLoaderData(), router = useRouter(), a = useAct(), awake = useAwake();
  const [form, setForm] = useState<Exhibition | "new" | null>(null);
  // A full page load, so nothing from the exhibition before stays on screen or in the offline copy.
  const open = (id: string) => a.go(() => openExhibition({ data: { id } }), () => { window.location.assign("/app"); return new Promise(() => undefined); });
  const groups = [["On now", all.filter((x) => stage(x, today) === 0)], ["Coming up", all.filter((x) => stage(x, today) === 1).reverse()], ["Finished", all.filter((x) => stage(x, today) === 2)]] as const;
  if (!all.length)
    return <main className="view" style={{ maxWidth: 560 }}><h1>Add your first exhibition</h1><p style={{ marginBottom: 22 }}>Its visitors stay together under it. You can add as many exhibitions as you attend.</p><Err>{a.error}</Err><ExForm done={(id) => { if (id) void open(id); }} /></main>;
  return (
    <main className="view">
      <div className="row between" style={{ marginBottom: 8 }}><h1>Choose an exhibition</h1><button className="btn slim" disabled={!awake} onClick={() => setForm("new")}>Add an exhibition</button></div>
      <Err>{a.error}</Err>
      {groups.map(([t, g]) => g.length ? (
        <section key={t} style={{ marginTop: 26 }}><h2 style={{ paddingBottom: 10 }}>{t}</h2>
          <ul className="list">{g.map((x) => (
            <li key={x.id} className="exrow">
              <button type="button" className="exopen" disabled={a.busy || !awake} onClick={() => open(x.id)}><ExLogo x={x} />
                <span><b>{x.name}</b><span className="soft">{about(x) || "No dates yet"}</span><span className="soft">{x.visitors} {x.visitors === 1 ? "visitor" : "visitors"}{stage(x, today) === 1 && x.starts ? `, starts ${shortDate(x.starts)}` : ""}{me.ex?.id === x.id ? ", open on this phone" : ""}</span></span></button>
              <button type="button" className="text-btn" disabled={!awake} aria-label={`Edit ${x.name}`} onClick={() => setForm(x)}>Edit</button>
            </li>))}</ul></section>) : null)}
      {all.some((x) => x.visitors) ? <p style={{ marginTop: 28 }}><a href="/api/excel" download>Download visitors from every exhibition as Excel</a></p> : null}
      <Modal open={!!form} onClose={() => setForm(null)} title={form === "new" ? "Add an exhibition" : "Edit exhibition"}>
        <ExForm x={form && form !== "new" ? form : undefined} owner={me.owner} done={async (id) => { const fresh = form === "new"; setForm(null); if (fresh && id) await open(id); else await router.invalidate(); }} /></Modal>
    </main>
  );
}

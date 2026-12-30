import { createFileRoute, getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { deleteVisitor, deleteVoice, editMeeting, editVisitor, setNext, type Meeting, type Visitor } from "../lib/api/visitors.functions";
import { day, safeUrl, shortDate, showPhone, time } from "../lib/format";
import { Err, Field, HeatPick, img, Modal, Picks, useAct } from "../ui/kit";
import { sendVoice } from "../ui/local";
import { RecordButton, useRecorder, Voice, type Said } from "../ui/voice";
import { Reach, title } from "../ui/visitors";
import { loadAll } from "./app.index";

export const Route = createFileRoute("/app/visitor/$id")({
  loader: async ({ params }) => ({ v: (await loadAll()).rows.find((x) => x.id === params.id) ?? null }),
  component: () => { const { v } = Route.useLoaderData(); return v ? <Page key={v.id} v={v} /> : <main className="view"><div className="empty"><h2>This entry was deleted</h2><p><Link to="/app/visitors">See all visitors</Link></p></div></main>; },
});
const app = getRouteApi("/app");

function Page({ v }: { v: Visitor }) {
  const me = app.useLoaderData(), router = useRouter(), a = useAct();
  const [edit, setEdit] = useState(false), [meet, setMeet] = useState<Meeting | null>(null), [zoom, setZoom] = useState("");
  const again = () => router.invalidate(), site = safeUrl(v.website);
  const facts = ([
    ...v.phones.map((p, i) => [i ? "Other number" : "Mobile", <a key={p} href={`tel:${p}`}>{showPhone(p)}</a>]),
    ["Email", v.email ? <a href={`mailto:${v.email}`}>{v.email}</a> : ""], ["Website", site ? <a href={site} target="_blank" rel="noopener nofollow">{site.replace(/^https?:\/\//, "")}</a> : v.website],
    ["City", v.city], ["Address", v.address], ["GSTIN", v.gstin],
  ] as [string, React.ReactNode][]).filter(([, x]) => x);
  return (
    <main className="view stack-l">
      <div className="stack" style={{ gap: 8 }}><h1>{title(v)}</h1><p style={{ fontSize: 20 }}>{[v.role, v.name ? v.firm : ""].filter(Boolean).join(", ")}</p></div>
      <div className="row"><Reach v={v} me={me} main />{v.email ? <a className="btn slim" href={`mailto:${v.email}`}>Email</a> : null}<a className="btn slim" href={`/api/contact/${v.id}`}>Save to phone</a><button className="btn slim quiet" onClick={() => setEdit(true)}>Edit</button></div>
      <Err>{a.error}</Err>
      {v.front || v.back ? <div className="shot">{[v.front, v.back].map((k) => k ? <button key={k} type="button" style={{ border: 0, padding: 0, background: "none" }} aria-label="Open the visiting card" onClick={() => setZoom(img(k))}><img src={img(k)} alt="Visiting card" /></button> : null)}</div> : null}
      <section className="two"><div className="stack" style={{ gap: 8 }}><h3>Interest</h3><HeatPick value={v.heat} onChange={(heat) => a.go(() => setNext({ data: { id: v.id, heat } }), again)} /></div>
        <div className="stack" style={{ gap: 8 }}><h3>Call back on</h3><div className="row"><input type="date" className="input" style={{ width: "auto", minHeight: 44, padding: "6px 10px" }} aria-label="Call back on" value={v.follow} disabled={a.busy} onChange={(e) => a.go(() => setNext({ data: { id: v.id, follow: e.target.value } }), again)} />{v.follow ? <button className="text-btn" onClick={() => a.go(() => setNext({ data: { id: v.id, follow: "" } }), again)}>Done, clear {shortDate(v.follow)}</button> : null}</div></div></section>
      <section><h2 style={{ paddingBottom: 10 }}>{v.meetings.length === 1 ? "Meeting" : `${v.meetings.length} meetings`}</h2>
        {v.meetings.map((m) => <div key={m.id} className="met"><div className="row between" style={{ flexWrap: "nowrap", alignItems: "start" }}><h3>Met {m.people.join(" and ") || "at the stall"}</h3><button className="text-btn" style={{ padding: 0 }} onClick={() => setMeet({ ...m })}>Edit</button></div>
          <p className="soft">{[`${day(m.at)}, ${time(m.at)}`, m.show].filter(Boolean).join(", ")}</p>{m.reasons.length ? <p>{m.reasons.join(", ")}</p> : null}{m.products.length ? <p>Interested in {m.products.join(", ")}</p> : null}{m.note ? <p style={{ whiteSpace: "pre-wrap" }}>{m.note}</p> : null}
          <Notes m={m} again={again} /></div>)}</section>
      {facts.length ? <section><h2 style={{ paddingBottom: 10 }}>Details</h2><dl className="facts">{facts.map(([k, x], i) => <div key={i}><dt>{k}</dt><dd>{x}</dd></div>)}</dl></section> : null}
      <div><button className="btn bad slim" disabled={a.busy} onClick={() => { if (window.confirm(`Delete ${title(v)} and all their meetings for the whole team? This can't be undone.`)) void a.go(() => deleteVisitor({ data: { id: v.id } }), () => router.navigate({ to: "/app/visitors" })); }}>Delete this visitor</button></div>
      <Modal open={edit} onClose={() => setEdit(false)} title="Edit details"><Edit v={v} done={async () => { setEdit(false); await again(); }} /></Modal>
      <Modal open={!!meet} onClose={() => setMeet(null)} title="Edit meeting">{meet ? (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void a.go(() => editMeeting({ data: { id: meet.id, people: meet.people, reasons: meet.reasons, products: meet.products, note: meet.note } }), async () => { setMeet(null); await again(); }); }}>
          <h3>Who met them</h3><Picks label="Who met them" all={[...new Set(me.people.map((p) => p.name))]} value={meet.people} onChange={(people) => setMeet({ ...meet, people })} />
          <h3>Why they came</h3><Picks label="Reason" all={me.reasons} value={meet.reasons} onChange={(reasons) => setMeet({ ...meet, reasons })} />
          {me.products.length || meet.products.length ? <><h3>Interested in</h3><Picks label="Products" all={me.products} value={meet.products} onChange={(products) => setMeet({ ...meet, products })} /></> : null}
          <Field label="What you talked about"><textarea className="input" maxLength={2000} value={meet.note} onChange={(e) => setMeet({ ...meet, note: e.target.value })} /></Field><Err>{a.error}</Err><button className="btn main" disabled={a.busy}>Save meeting</button></form>) : null}</Modal>
      <Modal open={!!zoom} onClose={() => setZoom("")} title="Visiting card" className="pic">{zoom ? <img src={zoom} alt="Visiting card" style={{ margin: "0 auto", maxHeight: "72dvh" }} /> : null}</Modal>
    </main>
  );
}
function Notes({ m, again }: { m: Meeting; again: () => unknown }) {
  const r = useRecorder(), a = useAct(), [held, setHeld] = useState<Said | null>(null);
  // Kept on screen until it has been sent, so a dropped signal doesn't lose it.
  const push = (s: Said) => { setHeld(s); void a.go(() => sendVoice(m.id, s), async () => { await again(); setHeld(null); }); };
  return (
    <div className="stack" style={{ gap: 12, paddingTop: 6 }}>
      {m.voice.map((v) => <Voice key={v.id} src={`/voice/${v.key}`} secs={v.secs} person={v.person} onDelete={() => { if (window.confirm("Delete this voice note for the whole team?")) void a.go(() => deleteVoice({ data: { id: v.id } }), again); }} />)}
      {held && !m.voice.some((v) => v.id === held.id) ? <Voice blob={held.blob} secs={held.secs} person={a.busy ? "sending" : "not sent yet"} /> : null}
      <Err>{a.error}</Err>
      {held && !a.busy ? <button className="btn slim" style={{ justifySelf: "start" }} onClick={() => push(held)}>Send it again</button> : <RecordButton r={r} disabled={a.busy} onDone={push} label={m.voice.length ? "Add another voice note" : "Add a voice note"} />}
    </div>
  );
}
function Edit({ v, done }: { v: Visitor; done: () => unknown }) {
  const a = useAct();
  const [f, set] = useState({ name: v.name, role: v.role, firm: v.firm, p1: v.phones[0] ?? "", p2: v.phones[1] ?? "", email: v.email, website: v.website, city: v.city, address: v.address, gstin: v.gstin });
  const T = (k: keyof typeof f, label: string, max: number, type = "text") => <Field label={label}><input className="input" type={type} maxLength={max} value={f[k]} onChange={(e) => set({ ...f, [k]: e.target.value })} /></Field>;
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); const { p1, p2, ...r } = f; void a.go(() => editVisitor({ data: { id: v.id, ...r, phones: [p1, p2, ...v.phones.slice(2)].filter(Boolean).slice(0, 5) } }), done); }}>
      {T("name", "Name", 80)}{T("firm", "Company", 120)}{T("p1", "Mobile number", 24, "tel")}{T("p2", "Other number", 24, "tel")}{T("email", "Email", 120)}{T("role", "Role", 80)}{T("city", "City", 60)}{T("website", "Website", 160)}{T("address", "Address", 300)}{T("gstin", "GSTIN", 20)}
      <Err>{a.error}</Err><button className="btn main" disabled={a.busy}>Save details</button></form>
  );
}

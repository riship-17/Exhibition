import { createFileRoute, getRouteApi, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { changePassword, deleteCompany, getTeam, logout, makeResetLink, newRecovery, removePerson, saveSettings } from "../lib/api/account.functions";
import { FOREVER } from "../lib/plan";
import { shortDate, showPhone, wa } from "../lib/format";
import { squeeze } from "../ocr/reader";
import { ColourPick, Err, Fascia, Field, useAct, useCopy } from "../ui/kit";
import { waiting, wipe } from "../ui/local";
import { greet } from "../ui/visitors";
import { Words } from "../ui/words";

export const Route = createFileRoute("/app/settings")({
  loader: async () => { const r = await getTeam(); if (!r.ok) throw new Error(r.error); return r.data; },
  component: Settings,
});
const app = getRouteApi("/app");
// Nothing about the visitors stays behind on a phone that is signed out.
const forget = async () => { await wipe(); navigator.serviceWorker?.controller?.postMessage("forget"); };

function Settings() {
  const d = Route.useLoaderData(), me = app.useLoaderData();
  const router = useRouter(), nav = useNavigate();
  const t = useAct(), s = useAct(), l = useAct(), p = useAct(), r = useAct(), x = useAct();
  const { done, copy } = useCopy();
  const [f, set] = useState({ name: me.company, colour: me.colour as string, reasons: me.reasons, products: me.products, waText: me.waText });
  const [saved, setSaved] = useState(false), [reset, setReset] = useState<{ link: string; name: string } | null>(null), [code, setCode] = useState(""), [old, setOld] = useState(""), [next, setNext] = useState(""), [ok, setOk] = useState(false), [del, setDel] = useState("");
  const up = (v: Partial<typeof f>) => { setSaved(false); set({ ...f, ...v }); };
  useEffect(() => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }, []);
  return (
    <main className="view">
      <h1>Settings</h1>
      <section className="stack"><h2>Your team</h2><p>Send this link to everyone who will be at the stall. Each person signs in on their own phone, and every visitor shows who met them.</p>
        <div className="row"><a className="btn main" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`Join ${me.company} to record our stall visitors: ${d.link}`)}`}>Send on WhatsApp</a><button className="btn" onClick={() => copy(d.link)}>{done === d.link ? "Link copied" : "Copy link"}</button></div>
        <ul className="list">{d.people.map((m) => <li key={m.id} className="row between"><div><h3>{m.name}{m.id === me.id ? " (you)" : ""}</h3><p className="soft">{showPhone(m.phone)}</p></div>{me.owner && m.id !== me.id ? <div className="row"><button className="btn slim quiet" disabled={t.busy} onClick={() => t.go(() => makeResetLink({ data: { id: m.id } }), setReset)}>New password</button><button className="btn slim bad" disabled={t.busy} onClick={() => { if (window.confirm(`Remove ${m.name}? They will be signed out. The visitors they met stay.`)) void t.go(() => removePerson({ data: { id: m.id } }), () => router.invalidate()); }}>Remove</button></div> : null}</li>)}</ul>
        {reset ? <div className="good row between"><span>Send this to {reset.name}. It works once, for one day.</span><button className="btn slim" onClick={() => copy(reset.link)}>{done === reset.link ? "Copied" : "Copy link"}</button></div> : null}<Err>{t.error}</Err></section>

      <form className="sec" onSubmit={(e) => { e.preventDefault(); void s.go(() => saveSettings({ data: f }), async () => { setSaved(true); await router.invalidate(); }); }}>
        <h2>Your company</h2><Fascia name={f.name || "Your company name"} colour={f.colour} logo={me.logo} />
        <div className="row"><label className="btn slim" style={{ position: "relative" }}>{l.busy ? "Uploading" : me.logo ? "Change logo" : "Add your logo"}<input className="sr" type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void l.go(async () => { const b = new FormData(); b.append("use", "logo"); b.append("file", await squeeze(file, 480, "image/png"), "logo.png"); return (await fetch("/api/upload", { method: "POST", body: b })).json(); }, () => router.invalidate()); }} /></label></div><Err>{l.error}</Err>
        <Field label="Company name"><input className="input" required maxLength={80} value={f.name} onChange={(e) => up({ name: e.target.value })} /></Field>
        <div className="stack" style={{ gap: 8 }}><b style={{ fontWeight: 600 }}>Colour</b><ColourPick value={f.colour} onChange={(colour) => up({ colour })} /></div>
        <div className="stack" style={{ gap: 8 }} id="lists"><b style={{ fontWeight: 600 }}>Your products</b><Words value={f.products} onChange={(products) => up({ products })} placeholder="Manhole covers, toilet seats" /></div>
        <div className="stack" style={{ gap: 8 }}><b style={{ fontWeight: 600 }}>Reasons people visit</b><Words value={f.reasons} onChange={(reasons) => up({ reasons })} placeholder="Add a reason" /></div>
        <Field label="WhatsApp message" hint="{name}, {company}, {exhibition} and {me} are filled in for you."><textarea className="input" maxLength={600} style={{ minHeight: 120 }} value={f.waText} onChange={(e) => up({ waText: e.target.value })} /></Field>
        <p className="soft">Ramesh would get: {greet(f.waText, { name: "Ramesh", firm: "" }, { person: me.person, company: f.name, ex: me.ex })} <a target="_blank" rel="noopener" href={wa(me.phone, greet(f.waText, { name: "Ramesh", firm: "" }, { person: me.person, company: f.name, ex: me.ex }))}>Try it on my number</a></p>
        <Err>{s.error}</Err><div className="row"><button className="btn main" disabled={s.busy}>{s.busy ? "Saving" : "Save settings"}</button>{saved ? <span role="status">Saved</span> : null}</div></form>

      {me.admin ? <section className="sec"><h2>Owner's page</h2><p>Give access to companies, set prices and check payments.</p><div><Link to="/owner" className="btn">Open the owner's page</Link></div></section> : null}
      <section className="sec"><h2>Subscription</h2><p>{me.access === "waiting" ? "Waiting for access." : me.access === "ended" ? `Ended on ${shortDate(me.until)} ${me.until.slice(0, 4)}.` : me.until === FOREVER ? "Open, with no end date." : `Open until ${shortDate(me.until)} ${me.until.slice(0, 4)}.`}</p><div><Link to="/app/plan" className="btn">See subscription</Link></div></section>
      <section className="sec"><h2>Exhibitions</h2><p>Each exhibition has its own logo, dates and visitors.</p><div><Link to="/app/exhibitions" className="btn">See all exhibitions</Link></div></section>
      <section className="sec"><h2>If you forget your password</h2><p>Get a recovery code now and keep it somewhere safe, like a photo or a note. With it and your mobile number you can set a new password.</p>
        {code ? <p className="good" style={{ fontSize: 24, fontWeight: 650 }}>{code}</p> : null}<Err>{r.error}</Err><div><button className="btn" disabled={r.busy} onClick={() => r.go(() => newRecovery(), (c) => setCode(c.code))}>{code ? "Make another code" : "Get a recovery code"}</button></div>{code ? <p className="soft">Older codes have stopped working.</p> : null}</section>
      <form className="sec" onSubmit={(e) => { e.preventDefault(); setOk(false); void p.go(() => changePassword({ data: { old, next } }), () => { setOk(true); setOld(""); setNext(""); }); }}><h2>Change password</h2>
        <div className="two"><Field label="Current password"><input className="input" type="password" autoComplete="current-password" required value={old} onChange={(e) => setOld(e.target.value)} /></Field><Field label="New password"><input className="input" type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} /></Field></div>
        <Err>{p.error}</Err>{ok ? <p className="good" role="status">Password changed. Your other phones have been signed out.</p> : null}<div><button className="btn" disabled={p.busy}>Change password</button></div></form>
      <section className="sec"><h2>Sign out</h2><div><button className="btn" disabled={x.busy} onClick={async () => { const n = (await waiting(me.companyId)).length; if (n && !window.confirm(`${n} ${n === 1 ? "entry hasn't" : "entries haven't"} been sent yet. They stay on this phone until someone from your team signs in here again. Sign out anyway?`)) return; void x.go(() => logout(), async () => { await forget(); await nav({ to: "/" }); }); }}>Sign out of this phone</button></div></section>
      {me.owner && !me.admin ? <form className="sec" onSubmit={(e) => { e.preventDefault(); if (window.confirm("Delete the account, every exhibition, visitor, card photo and voice note for good?")) void x.go(() => deleteCompany({ data: { password: del } }), async () => { await forget(); await nav({ to: "/" }); }); }}><h2>Delete this account</h2><p>This removes every exhibition, visitor, card photo, voice note and team sign-in. Download the Excel file first if you want to keep a copy.</p>
        <Field label="Your password"><input className="input" type="password" autoComplete="current-password" required value={del} onChange={(e) => setDel(e.target.value)} /></Field><Err>{x.error}</Err><div><button className="btn bad" disabled={x.busy}>Delete this account</button></div></form> : null}
    </main>
  );
}

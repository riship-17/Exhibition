import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { claimOwner, deletePlan, getDesk, savePlan, saveSeller, setAccess, settle, type Client, type Desk as DeskData, type Plan, type Seller } from "../lib/api/plan.functions";
import { addDays, day, dayKey, shortDate, showPhone, wa } from "../lib/format";
import { access, FOREVER, length, rupees } from "../lib/plan";
import { Err, Field, Logo, Modal, useAct } from "../ui/kit";

export const Route = createFileRoute("/owner")({
  loader: async () => { const r = await getDesk(); if (!r.ok) throw new Error(r.error); return { d: r.data, today: dayKey(Date.now()) }; },
  head: () => ({ meta: [{ title: "Owner's page, Stallcard" }, { name: "robots", content: "noindex" }] }),
  component: Owner,
});
const dated = (d: string) => `${shortDate(d)} ${d.slice(0, 4)}`;
const status = (c: Client, t: string) => { const s = access(c.until, t); return s === "waiting" ? "Waiting for access" : s === "ended" ? `Ended ${dated(c.until)}` : c.until === FOREVER ? "Open, no end date" : `Open until ${dated(c.until)}`; };
const DRAFT = "You can see how Stallcard works before you pay.\n\nIf you paid twice, or paid and did not get access, tell us and we will refund that payment in full within 7 working days to the account you paid from.\n\nOnce access has been opened, the plan you bought is not refunded. You can stop any time by not renewing. There is no automatic charge.";

function Owner() {
  const { d, today } = Route.useLoaderData();
  return (
    <><header className="top"><div className="wrap"><Logo /><nav aria-label="Main">{d ? <Link to="/app">My company</Link> : <Link to="/login">Sign in</Link>}</nav></div></header>
      <main className="wrap" style={{ maxWidth: 820, padding: "36px 0 80px" }}>{d && d.clients ? <Desk d={d as DeskData} today={today} /> : <Claim who={d} />}</main></>
  );
}

function Claim({ who }: { who: { person: string; phone: string; company: string } | null }) {
  const a = useAct(), [code, setCode] = useState("");
  useEffect(() => { setCode(location.hash.slice(1)); }, []);
  if (!who) return <div className="stack"><h1>Owner's page</h1><p>Sign in with your own account first, then open this link again.</p><div><Link to="/login" className="btn main">Sign in</Link></div></div>;
  return <div className="stack"><h1>Owner's page</h1>{code ? <><p>This makes the account below the owner of Stallcard. It can give and stop access for every company.</p><p className="good"><b>{who.person}</b>, {who.company}, {showPhone(who.phone)}</p><Err>{a.error}</Err><div><button className="btn main" disabled={a.busy} onClick={() => a.go(() => claimOwner({ data: { code } }), () => { window.location.replace("/owner"); return new Promise(() => undefined); })}>Make this the owner account</button></div></> : <p>This page is only for the owner of Stallcard.</p>}</div>;
}

function Desk({ d, today }: { d: DeskData; today: string }) {
  const router = useRouter(), a = useAct(), [q, setQ] = useState(""), [open, setOpen] = useState<Client | null>(null), [plan, setPlan] = useState<Plan | "new" | null>(null);
  const again = () => router.invalidate();
  const rank = (c: Client) => ({ waiting: 0, ended: 1, open: 2 })[access(c.until, today)];
  const rows = d.clients.filter((c) => `${c.name} ${c.person} ${c.phone}`.toLowerCase().includes(q.toLowerCase())).sort((x, y) => rank(x) - rank(y) || y.joined - x.joined);
  return (
    <>
      <h1>Owner's page</h1>
      <Err>{a.error}</Err>
      {d.waiting.length ? <section className="sec"><h2>Payments to check</h2><p>Look for each one in your bank or UPI app before you confirm it.</p>
        <ul className="list">{d.waiting.map((p) => <li key={p.id} className="stack" style={{ gap: 10 }}><div><h3>{rupees(p.price)} from {p.company_name}</h3><p>{p.plan_name}, {length(p.days)}</p><p className="soft">Transaction {p.ref}, {p.person}, {day(p.created_at)}</p></div>
          <div className="row"><button className="btn main slim" disabled={a.busy} onClick={() => a.go(() => settle({ data: { id: p.id, received: true } }), again)}>Received, give access</button><button className="btn slim" disabled={a.busy} onClick={() => { if (window.confirm(`Mark ${rupees(p.price)} from ${p.company_name} as not received? They can send the details again.`)) void a.go(() => settle({ data: { id: p.id, received: false } }), again); }}>Not received</button></div></li>)}</ul></section> : null}
      <section className="sec"><h2>Companies</h2>
        {d.clients.length > 6 ? <input className="input" type="search" aria-label="Search companies" placeholder="Company, person or number" value={q} onChange={(e) => setQ(e.target.value)} /> : null}
        <ul className="list">{rows.map((c) => <li key={c.id} className="row between" style={{ flexWrap: "nowrap", alignItems: "start" }}><div style={{ minWidth: 0 }}><h3>{c.name}</h3><p className={access(c.until, today) === "open" ? "" : "alert"}>{status(c, today)}</p><p className="soft">{c.person}, <a href={wa(c.phone)} target="_blank" rel="noopener">{showPhone(c.phone)}</a></p><p className="soft small">{c.people} {c.people === 1 ? "person" : "people"}, {c.visitors} {c.visitors === 1 ? "visitor" : "visitors"}{c.last ? `, last used ${day(c.last)}` : ""}</p></div><button className="btn slim" onClick={() => setOpen(c)}>{access(c.until, today) === "open" ? "Change" : "Give access"}</button></li>)}</ul></section>
      <section className="sec"><div className="row between"><h2>Plans and prices</h2><button className="btn slim" onClick={() => setPlan("new")}>Add a plan</button></div>
        {d.plans.length ? <ul className="list">{d.plans.map((p) => <li key={p.id} className="row between"><div><h3>{p.name}</h3><p className="soft">{length(p.days)}</p></div><div className="row"><b className="num">{rupees(p.price)}</b><button className="btn slim quiet" onClick={() => setPlan(p)}>Edit</button></div></li>)}</ul> : <p>Companies see these when they pay. Add at least one.</p>}</section>
      <SellerForm s={d.seller} again={again} />
      {d.settled.length ? <section className="sec"><h2>Past payments</h2><ul className="list">{d.settled.map((p) => <li key={p.id} className="row between"><div><h3>{p.company_name}</h3><p className="soft">{p.plan_name}, {day(p.created_at)}, transaction {p.ref}</p></div><span>{p.state === "received" ? rupees(p.price) : "Not received"}</span></li>)}</ul></section> : null}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""}>{open ? <Give c={open} today={today} done={async () => { setOpen(null); await again(); }} /> : null}</Modal>
      <Modal open={!!plan} onClose={() => setPlan(null)} title={plan === "new" ? "Add a plan" : "Edit plan"}>{plan ? <PlanForm p={plan === "new" ? undefined : plan} done={async () => { setPlan(null); await again(); }} /> : null}</Modal>
    </>
  );
}

function Give({ c, today, done }: { c: Client; today: string; done: () => unknown }) {
  const a = useAct(), open = access(c.until, today) === "open" && c.until !== FOREVER, from = open ? c.until : addDays(today, -1);
  const [own, setOwn] = useState(open ? c.until : "");
  const set = (until: string) => a.go(() => setAccess({ data: { id: c.id, until } }), done);
  return (
    <div className="stack"><p>{status(c, today)}</p><h3>{open ? "Add time" : "Give access for"}</h3>
      <div className="row">{([[7, "1 week"], [30, "1 month"], [90, "3 months"], [365, "1 year"]] as const).map(([n, t]) => <button key={n} className="btn slim" disabled={a.busy} onClick={() => set(addDays(from, n))}>{t}</button>)}<button className="btn slim" disabled={a.busy} onClick={() => set(FOREVER)}>No end date</button></div>
      <form className="row" style={{ alignItems: "end" }} onSubmit={(e) => { e.preventDefault(); void set(own); }}><Field label="Or until a date"><input className="input" type="date" required min={today} value={own} onChange={(e) => setOwn(e.target.value)} /></Field><button className="btn" disabled={a.busy}>Save</button></form>
      <Err>{a.error}</Err>
      {access(c.until, today) === "open" ? <div className="stack" style={{ gap: 8 }}><p className="soft">Stopping lets them open and download what they have, but not add visitors.</p><div><button className="btn bad slim" disabled={a.busy} onClick={() => { if (window.confirm(`Stop access for ${c.name} now?`)) void set(addDays(today, -1)); }}>Stop access</button></div></div> : null}
    </div>
  );
}
function PlanForm({ p, done }: { p?: Plan; done: () => unknown }) {
  const a = useAct(), [f, set] = useState({ name: p?.name ?? "", price: p ? String(p.price) : "", days: p?.days ?? 30 });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); void a.go(() => savePlan({ data: { id: p?.id ?? "", name: f.name, price: Number(f.price), days: f.days } }), done); }}>
      <Field label="Name"><input className="input" required maxLength={60} placeholder="One exhibition" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} /></Field>
      <Field label="Price in rupees"><input className="input" type="number" inputMode="numeric" required min={1} max={1000000} step={1} value={f.price} onChange={(e) => set({ ...f, price: e.target.value })} /></Field>
      <Field label="How long it lasts"><select className="input" value={f.days} onChange={(e) => set({ ...f, days: Number(e.target.value) })}>{[...new Set([7, 15, 30, 90, 180, 365, f.days])].sort((x, y) => x - y).map((n) => <option key={n} value={n}>{length(n)}</option>)}</select></Field>
      <Err>{a.error}</Err><button className="btn main" disabled={a.busy}>Save plan</button>
      {p ? <button type="button" className="btn bad" disabled={a.busy} onClick={() => { if (window.confirm(`Delete ${p.name}? Companies that already paid keep their time.`)) void a.go(() => deletePlan({ data: { id: p.id } }), done); }}>Delete plan</button> : null}</form>
  );
}
function SellerForm({ s, again }: { s: Seller; again: () => unknown }) {
  const a = useAct(), [f, set] = useState({ ...s, refunds: s.refunds || DRAFT }), [ok, setOk] = useState(false);
  const T = (k: "name" | "upi" | "phone" | "email" | "address", label: string, max: number, hint?: string, type = "text") => <Field label={label} hint={hint}><input className="input" type={type} maxLength={max} value={f[k]} onChange={(e) => { setOk(false); set({ ...f, [k]: e.target.value }); }} /></Field>;
  return (
    <form className="sec" onSubmit={(e) => { e.preventDefault(); void a.go(() => saveSeller({ data: f }), async () => { setOk(true); await again(); }); }}><h2>How you are paid and reached</h2>
      <p>Your name, phone, email and address appear on the public Contact page once the name and phone are filled in. Payment companies ask for that page.</p>
      {T("upi", "UPI ID for payments", 80, "Customers' payments go straight to this account.")}{T("name", "Your name or business name", 80, "The same name your UPI app shows.")}
      <div className="two">{T("phone", "Phone and WhatsApp", 24, undefined, "tel")}{T("email", "Email", 120)}</div>{T("address", "Address", 300)}
      <Field label="Free trial for new companies"><select className="input" value={f.trial_days} onChange={(e) => { setOk(false); set({ ...f, trial_days: Number(e.target.value) }); }}><option value={0}>No trial, I give access myself</option>{[3, 7, 14, 30].map((n) => <option key={n} value={n}>{n} days</option>)}</select></Field>
      <Field label="Refund rules" hint="This is a draft. Change it to what you will really do, because it is shown to customers."><textarea className="input" style={{ minHeight: 230 }} maxLength={3000} value={f.refunds} onChange={(e) => { setOk(false); set({ ...f, refunds: e.target.value }); }} /></Field>
      <Err>{a.error}</Err><div className="row"><button className="btn main" disabled={a.busy}>{a.busy ? "Saving" : "Save"}</button>{ok ? <span role="status">Saved</span> : null}</div></form>
  );
}

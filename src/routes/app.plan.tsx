import { createFileRoute, getRouteApi, useRouter } from "@tanstack/react-router";
import qrcode from "qrcode-generator";
import { useMemo, useState } from "react";
import { getPlan, sayPaid, type Plan } from "../lib/api/plan.functions";
import { day, shortDate, wa } from "../lib/format";
import { FOREVER, length, rupees, upiLink } from "../lib/plan";
import { Err, Field, useAct, useCopy } from "../ui/kit";

export const Route = createFileRoute("/app/plan")({
  loader: async () => { const r = await getPlan(); if (!r.ok) throw new Error(r.error); return r.data; },
  component: Subscription,
});
const app = getRouteApi("/app");
const dated = (d: string) => `${shortDate(d)} ${d.slice(0, 4)}`;

function Code({ text }: { text: string }) {
  const { d, n } = useMemo(() => {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(); let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return { d, n: n + 8 };
  }, [text]);
  return <svg viewBox={`0 0 ${n} ${n}`} width="230" height="230" shapeRendering="crispEdges" role="img" aria-label="UPI payment code" style={{ background: "#fff" }}><path d={d} fill="#000" /></svg>;
}

function Subscription() {
  const d = Route.useLoaderData(), me = app.useLoaderData(), router = useRouter(), a = useAct(), { done, copy } = useCopy();
  const [pick, setPick] = useState<Plan | null>(d.plans.length === 1 ? d.plans[0] : null), [ref, setRef] = useState("");
  const wait = d.paid.find((p) => p.state === "waiting"), can = !!d.upi && !!d.plans.length;
  const link = pick ? upiLink(d.upi, d.name, pick.price, `Stallcard ${me.company}`) : "";
  return (
    <main className="view">
      <h1>{me.access === "waiting" ? "Your account is ready" : "Subscription"}</h1>
      <p style={{ fontSize: 20 }}>{me.access === "waiting" ? (wait ? "You can start adding visitors as soon as your payment is confirmed." : can ? "Choose a plan to start adding visitors." : "You can start adding visitors as soon as you are given access.")
        : me.access === "ended" ? `Your subscription ended on ${dated(me.until)}. Your visitors are still here to open and download. Renew it to add new ones.`
        : me.until === FOREVER ? "Your access has no end date." : `Your access runs until ${dated(me.until)}.`}</p>
      {wait ? <div className="good" role="status" style={{ marginTop: 22 }}><b>{rupees(wait.price)} for {wait.plan_name} is being checked.</b> You said you paid on {day(wait.created_at)}, transaction {wait.ref}. Access opens once it is confirmed.</div> : null}
      {!wait && can && me.until !== FOREVER ? <>
        <section className="sec"><h2>{me.access === "open" ? "Extend it" : "Choose a plan"}</h2>
          <div className="plans" role="radiogroup" aria-label="Plan">{d.plans.map((p) => <button key={p.id} type="button" role="radio" aria-checked={pick?.id === p.id} onClick={() => setPick(p)}><span><b>{p.name}</b><span>{length(p.days)}</span></span><b className="num">{rupees(p.price)}</b></button>)}</div></section>
        {pick ? <section className="sec"><h2>Pay {rupees(pick.price)} by UPI</h2>
          <div className="pay"><Code text={link} /><div className="stack"><p>Scan this with any UPI app. On this phone, tap the button instead.</p><a className="btn main" href={link}>Open UPI app</a><p>Or pay to <b style={{ overflowWrap: "anywhere" }}>{d.upi}</b> <button type="button" className="text-btn" style={{ padding: "4px 0" }} onClick={() => copy(d.upi)}>{done === d.upi ? "Copied" : "Copy"}</button></p><p className="soft">Your app should show the name {d.name}.</p></div></div>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); void a.go(() => sayPaid({ data: { plan: pick.id, ref } }), async () => { setRef(""); window.scrollTo(0, 0); await router.invalidate(); }); }}>
            <Field label="After paying, enter the UPI transaction ID" hint="It is on the payment receipt in your UPI app, usually 12 digits."><input className="input" required autoComplete="off" maxLength={40} value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
            <Err>{a.error}</Err><div><button className="btn main" disabled={a.busy}>{a.busy ? "Sending" : "I have paid"}</button></div></form></section> : null}</> : null}
      {d.phone ? <section className="sec"><h2>Questions?</h2><div className="row"><a className="btn" target="_blank" rel="noopener" href={wa(d.phone, `Hello, this is ${me.person} from ${me.company}. I have a question about Stallcard.`)}>Message on WhatsApp</a><a className="btn" href={`tel:${d.phone}`}>Call</a></div></section> : null}
      {d.paid.some((p) => p.state !== "waiting") ? <section className="sec"><h2>Payments</h2><ul className="list">{d.paid.filter((p) => p.state !== "waiting").map((p) => <li key={p.id} className="row between"><div><h3>{p.plan_name}</h3><p className="soft">{day(p.created_at)}, transaction {p.ref}</p></div><span>{p.state === "received" ? rupees(p.price) : "Not received"}</span></li>)}</ul></section> : null}
    </main>
  );
}

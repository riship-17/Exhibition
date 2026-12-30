import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { getVisitors, type Visitor } from "../lib/api/visitors.functions";
import { addDays, cleanPhone, dayKey, shortDate, when } from "../lib/format";
import { EMPTY, toCard, type Card } from "../ocr/fields";
import type { Line } from "../ocr/read";
import { readPhoto, squeeze } from "../ocr/reader";
import { Camera } from "../ui/camera";
import { Err, Field, HeatPick, Icon, Modal, Picks, useAwake } from "../ui/kit";
import { hold, kept, send, waiting } from "../ui/local";
import { RecordButton, useRecorder, Voice, type Said } from "../ui/voice";
import { Reach } from "../ui/visitors";

export const Route = createFileRoute("/app/add")({ component: Add });
const app = getRouteApi("/app");
const newKey = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; return [...crypto.getRandomValues(new Uint8Array(20))].map((b) => a[b % 31]).join(""); };

type F = { name: string; firm: string; phone: string; phone2: string; email: string; role: string; city: string; website: string; address: string; gstin: string };
const NONE: F = { name: "", firm: "", phone: "", phone2: "", email: "", role: "", city: "", website: "", address: "", gstin: "" };
const LABELS: Record<keyof F, string> = { name: "Name", firm: "Company", phone: "Mobile number", phone2: "Other number", email: "Email", role: "Role", city: "City", website: "Website", address: "Address", gstin: "GSTIN" };
const FROM: Partial<Record<keyof F, string>> = { firm: "company", phone: "phones", phone2: "phones" };
const show = (p?: string) => (p ? (/^\+91[6-9]\d{9}$/.test(p) ? `${p.slice(3, 8)} ${p.slice(8)}` : p) : "");
const fill = (c: Card): F => ({ name: c.name, firm: c.company, phone: show(c.phones[0]), phone2: show(c.phones[1]), email: c.email, role: c.role, city: c.city, website: c.website, address: c.address, gstin: c.gstin });

function Add() {
  const [round, setRound] = useState(0), me = app.useLoaderData();
  if (me.access !== "open") return <main className="view"><div className="empty"><h2>Your subscription has ended</h2><p>Renew it to add new visitors. The ones you have are still here to open and download.</p><Link to="/app/plan" className="btn main">Renew</Link></div></main>;
  return <One key={round} next={() => { setRound((n) => n + 1); window.scrollTo(0, 0); }} />;
}

function One({ next }: { next: () => void }) {
  const me = app.useLoaderData();
  const awake = useAwake();
  const today = dayKey(Date.now());
  const [stage, setStage] = useState<"start" | "form" | "saved">("start");
  const [f, setF] = useState<F>(NONE), [look, setLook] = useState<string[]>([]), [bits, setBits] = useState<string[]>([]);
  const [pics, setPics] = useState<{ front?: Blob; back?: Blob }>({}), [urls, setUrls] = useState<{ front?: string; back?: string }>({});
  const [reading, setReading] = useState<"" | "front" | "back">(""), [trouble, setTrouble] = useState("");
  const [people, setPeople] = useState<string[]>([me.person]), [reasons, setReasons] = useState<string[]>([]), [products, setProducts] = useState<string[]>([]);
  const [heat, setHeat] = useState<"" | "hot" | "warm" | "cold">(""), [follow, setFollow] = useState(""), [note, setNote] = useState("");
  const rec = useRecorder(), [voice, setVoice] = useState<Said[]>([]);
  const [cam, setCam] = useState<"" | "front" | "back">("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [zoom, setZoom] = useState(""), [sent, setSent] = useState(true), [why, setWhy] = useState("");
  const [all, setAll] = useState<Visitor[]>([]);
  const lines = useRef<{ front: Line[]; back: Line[] }>({ front: [], back: [] }), touched = useRef(new Set<keyof F>()), focus = useRef<keyof F>("name"), at = useRef(Date.now()), key = useRef(newKey());
  const refresh = () => void kept("visitors", () => getVisitors()).then((r) => { if (r.ok) setAll(r.data); }).catch(() => undefined);
  useEffect(refresh, []);
  useEffect(() => () => { Object.values(urls).forEach((u) => u && URL.revokeObjectURL(u)); }, [urls]);

  async function photo(file: File, side: "front" | "back") {
    setTrouble(""); setReading(side); setStage("form"); refresh();
    if (side === "front") at.current = Date.now();
    try {
      const quick = URL.createObjectURL(file);
      setUrls((u) => ({ ...u, [side]: quick }));
      const r = await readPhoto(file);
      setPics((p) => ({ ...p, [side]: r.picture }));
      setUrls((u) => ({ ...u, [side]: URL.createObjectURL(r.picture) }));
      if (r.problem === "offline") setTrouble("The card reader isn't on this phone yet, and there is no signal to get it. The photo is kept, so type the main details.");
      else if (r.problem || r.lines.length < 2) setTrouble("This photo couldn't be read well. Take it again closer up, without glare, or type the details.");
      lines.current[side] = r.lines;
      const c = toCard([lines.current.front, lines.current.back].filter((x) => x.length)), g = fill(c);
      // Whatever has been typed by hand wins over the card.
      setF((old) => { const n = { ...g }; for (const k of touched.current) n[k] = old[k]; return n; });
      if (!r.problem && r.lines.length > 1 && !c.phones.length && side === "front") setTrouble("No phone number could be read. If the card has one, take the photo again closer up, or type it.");
      setLook(c.check); setBits([...new Set(c.all)]);
    } catch {
      setTrouble("This photo couldn't be opened. Take it again, or type the details.");
      try { const b = await squeeze(file, 1400); setPics((p) => ({ ...p, [side]: b })); } catch { /* not a picture */ }
    } finally { setReading(""); }
  }
  const set = (k: keyof F, v: string) => { touched.current.add(k); setF((x) => ({ ...x, [k]: v })); setLook((l) => l.filter((x) => x !== (FROM[k] ?? k))); setErr(""); };
  const need = (k: keyof F) => !touched.current.has(k) && look.includes(FROM[k] ?? k) && (k !== "phone2" || !!f.phone2) && (!!pics.front || !!urls.front) && !reading;
  const nums = [f.phone, f.phone2].map((p) => cleanPhone(p)).filter(Boolean) as string[];
  const before = all.find((v) => (nums.some((n) => v.phones.includes(n)) || (!!f.email && v.email.toLowerCase() === f.email.toLowerCase())) && (!f.name || !v.name || f.name.toLowerCase().split(" ").some((w) => w.length > 2 && v.name.toLowerCase().includes(w))));

  async function save() {
    if (reading) return;
    if (![f.name, f.firm, f.phone, f.email].some((x) => x.trim())) { setErr("Add a name, company, number or email first."); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (!people.length) { setErr("Pick who met them."); return; }
    setBusy(true);
    // Saving while still talking ends the recording and keeps it.
    const last = await rec.stop(), said = last && !voice.some((x) => x.id === last.id) ? [...voice, last] : voice;
    const { phone, phone2, ...rest } = f, cut = (s: string, n: number) => s.trim().slice(0, n);
    try {
      await hold({ key: key.current, company: me.companyId, front: pics.front, back: pics.back, voice: said, visit: {
        meetingId: key.current, exhibition: me.ex?.id ?? "", visitorId: before?.id ?? "", name: cut(rest.name, 80), role: cut(rest.role, 80), firm: cut(rest.firm, 120), email: cut(rest.email, 120), website: cut(rest.website, 160), address: cut(rest.address, 300), city: cut(rest.city, 60), gstin: cut(rest.gstin, 20),
        phones: [phone, phone2].map((p) => cut(p, 24)).filter(Boolean), heat, follow, people, reasons, products, note: cut(note, 2000), at: at.current } });
    } catch { setErr("This phone has no space left to keep the entry. Free some space and try again."); setBusy(false); return; }
    // Wait briefly for the signal, then let them get on with the next visitor.
    await Promise.race([send(me.companyId), new Promise((r) => setTimeout(r, 4000))]);
    const q = (await waiting(me.companyId)).find((w) => w.key === key.current);
    setSent(!q); setWhy(q?.error ?? ""); setBusy(false); setStage("saved"); window.scrollTo(0, 0);
  }

  const camera = cam ? <Camera title={cam === "front" ? "Front of the card" : "Back of the card"} onClose={() => setCam("")} onShot={(x) => { setCam(""); void photo(x, cam); }} /> : null;

  if (stage === "saved")
    return (
      <main className="view stack">
        <div className="good" role="status"><h2>{f.name || f.firm || "Visitor"} is saved</h2><p>{sent ? "Your team can see this entry now." : why ? `It is kept on this phone only. ${why}` : "Saved on this phone. It will be sent by itself when the signal is back."}</p></div>
        <button className="btn main wide" style={{ minHeight: 64, fontSize: 21 }} onClick={next}><Icon n="camera" size={28} />Add the next visitor</button>
        {nums[0] ? <div className="row"><Reach v={{ name: f.name, firm: f.firm, phones: nums }} me={me} /></div> : null}
        <p><Link to="/app/visitors">See all visitors</Link></p>
      </main>
    );
  if (stage === "start")
    return (
      <main className="view stack">
        <h1>Add a visitor</h1>
        <button type="button" className="shutter" disabled={!awake} onClick={() => setCam("front")}><Icon n="camera" size={56} />Open camera<small>Take a photo of the visiting card</small></button>{camera}
        <div className="two" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <label className="btn" style={{ position: "relative" }}>Choose a photo<input className="sr" type="file" accept="image/*" disabled={!awake} onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ""; if (x) void photo(x, "front"); }} /></label>
          <button className="btn" disabled={!awake} onClick={() => { at.current = Date.now(); setStage("form"); }}>Type it in</button></div>
      </main>
    );

  const box = (k: keyof F, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={LABELS[k]} look={need(k)}><input className={`input ${need(k) ? "look" : ""}`} value={f[k]} autoComplete="off" onFocus={() => { focus.current = k; }} onChange={(e) => set(k, e.target.value)} {...extra} /></Field>
  );
  const extras = (["role", "city", "website", "gstin"] as const).filter((k) => f[k]).length + (f.address ? 1 : 0);
  return (
    <main className="view" style={{ paddingBottom: 0 }}>
      <h1>Add a visitor</h1>
      <div className="stack">
        {urls.front || urls.back ? (
          <div className="shot">
            {(["front", "back"] as const).map((s) => urls[s] ? <button key={s} type="button" style={{ border: 0, padding: 0, background: "none" }} onClick={() => setZoom(urls[s]!)} aria-label={`Open the ${s} of the card`}><img src={urls[s]} alt={`${s === "front" ? "Front" : "Back"} of the visiting card`} /></button> : null)}
            {reading ? <div role="status"><p style={{ paddingBottom: 6 }}>Reading the card. You can already tap why they came.</p><div className="meter run"><i /></div></div> : (
              <div className="row"><button type="button" className="btn slim" onClick={() => setCam("front")}>Take it again</button>
                <button type="button" className="btn slim" onClick={() => setCam("back")}>{urls.back ? "Retake the back" : "Add the back"}</button></div>)}
          </div>
        ) : null}
        {trouble ? <p className="err" role="alert">{trouble}</p> : null}
        <Err>{err}</Err>
        {before && !reading ? <div className="good" role="status"><b>{before.name || before.firm} was here before.</b> {before.meetings[0]?.people.join(" and ")} met them {when(before.at, Date.now())}{before.meetings[0]?.show && before.meetings[0].ex !== me.ex?.id ? ` at ${before.meetings[0].show}` : ""}{before.meetings[0]?.note ? `: ${before.meetings[0].note}` : ""}. Saving adds a new meeting to the same person.</div> : null}
        <div className="stack" aria-busy={!!reading}>
          {box("name", { autoCapitalize: "words" })}{box("firm", { autoCapitalize: "words" })}
          <div className="two">{box("phone", { type: "tel" })}{f.phone2 || touched.current.has("phone2") ? box("phone2", { type: "tel" }) : null}{box("email", { type: "email", autoCapitalize: "none" })}</div>
          <details><summary style={{ cursor: "pointer", padding: "6px 0" }}>More details{extras ? ` (${extras} filled in)` : ""}</summary><div className="stack" style={{ paddingTop: 10 }}><div className="two">{box("role")}{box("city")}{box("website", { autoCapitalize: "none" })}{box("gstin", { autoCapitalize: "characters" })}{f.phone2 ? null : box("phone2", { type: "tel" })}</div>{box("address")}</div></details>
          {bits.length ? <details><summary style={{ cursor: "pointer", padding: "6px 0" }}>Something in the wrong place? Pick it from the card</summary><p className="soft small" style={{ padding: "6px 0 10px" }}>Tap a box above, then tap the right text here.</p><div className="bits">{bits.map((b) => <button key={b} type="button" onClick={() => set(focus.current, b.replace(/^(m|mob|mobile|ph|phone|tel|e|email|e-mail|w|web|website|add|address)\s*[.:]+\s*/i, ""))}>{b}</button>)}</div></details> : null}
        </div>
      </div>
      <section className="sec"><h2>Why did they come?</h2>
        <Picks label="Reason" all={me.reasons} value={reasons} onChange={setReasons} />
        {me.products.length ? <><h3>Interested in</h3><Picks label="Products" all={me.products} value={products} onChange={setProducts} /></> : null}
        <Field label="What did you talk about?"><textarea className="input" maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Quantity, price, what you promised" /></Field>
        {voice.map((v) => <Voice key={v.id} blob={v.blob} secs={v.secs} onDelete={() => setVoice((x) => x.filter((y) => y.id !== v.id))} />)}
        <RecordButton r={rec} disabled={busy} label={voice.length ? "Record another voice note" : "Record a voice note"} onDone={(s) => setVoice((x) => [...x, s])} /></section>
      <section className="sec"><h2>How interested are they?</h2><HeatPick value={heat || before?.heat || "warm"} onChange={setHeat} /></section>
      <section className="sec"><h2>Call them back</h2>
        <div className="seg" role="group" aria-label="Follow up">{([["", "No date"], [addDays(today, 1), "Tomorrow"], [addDays(today, 3), "In 3 days"], [addDays(today, 7), "In a week"]] as const).map(([d, t]) => <button key={t} type="button" aria-pressed={follow === d} onClick={() => setFollow(d)}>{t}</button>)}
          <label style={{ position: "relative" }}><span className="sr">Pick a day</span><input type="date" className="input" style={{ minHeight: 44, padding: "6px 10px", width: "auto" }} min={today} value={follow} onChange={(e) => setFollow(e.target.value)} /></label></div>
        {!follow && before?.follow ? <p className="soft">Already set for {shortDate(before.follow)}. That stays unless you pick another day.</p> : null}
        {follow ? <p className="soft">It shows under Follow up on {shortDate(follow)}.</p> : null}</section>
      <section className="sec"><h2>Who met them?</h2><Picks label="Who met them" all={[...new Set(me.people.map((p) => p.name))]} value={people} onChange={setPeople} /></section>
      <div className="save"><button className="btn main wide" disabled={busy || !!reading} onClick={save}>{busy ? "Saving" : reading ? "Reading the card" : "Save visitor"}</button></div>
      {camera}
      <Modal open={!!zoom} onClose={() => setZoom("")} title="Visiting card" className="pic">{zoom ? <img src={zoom} alt="Visiting card" style={{ margin: "0 auto", maxHeight: "72dvh" }} /> : null}</Modal>
    </main>
  );
}

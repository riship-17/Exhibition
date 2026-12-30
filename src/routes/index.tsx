import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getSeller } from "../lib/api/plan.functions";
import { getOrigin } from "../lib/api/site.functions";
import { showPhone } from "../lib/format";
import { toCard, type Card } from "../ocr/fields";
import { readPhoto, state, watch } from "../ocr/reader";
import { Camera } from "../ui/camera";
import { SiteFoot, SiteTop, useAwake } from "../ui/kit";

export const Route = createFileRoute("/")({
  loader: async () => { const [me, base] = await Promise.all([getSeller(), getOrigin()]); return { inside: me.inside, ready: me.ready, base }; },
  head: ({ loaderData: d }) => ({ meta: [{ property: "og:image", content: `${d?.base ?? ""}/cover.png` }, { name: "twitter:image", content: `${d?.base ?? ""}/cover.png` }], links: [{ rel: "canonical", href: `${d?.base ?? ""}/` }] }),
  component: Landing,
});

const SAMPLE: [string, string][] = [["Name", "Ila Trivedi"], ["Company", "Trivedi Sanitary House"], ["Mobile", "+91 98000 00000"], ["Email", "ila@trivedisanitary.example"], ["City", "Bhavnagar"]];
const rows = (c: Card): [string, string][] => ([["Name", c.name], ["Role", c.role], ["Company", c.company], ["Mobile", c.phones.map(showPhone).join(", ")], ["Email", c.email], ["Website", c.website], ["City", c.city], ["Address", c.address], ["GSTIN", c.gstin]] as [string, string][]).filter(([, v]) => v);

function Demo() {
  const awake = useAwake();
  const [cam, setCam] = useState(false);
  const [url, setUrl] = useState(""), [card, setCard] = useState<Card | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState(false), [got, setGot] = useState(0);
  useEffect(() => watch(setGot), []);
  async function go(f: File) {
    setBusy(true); setBad(false); setCard(null); setUrl(URL.createObjectURL(f));
    try { const r = await readPhoto(f); setUrl(URL.createObjectURL(r.picture)); if (r.lines.length < 2) setBad(true); else setCard(toCard([r.lines])); } catch { setBad(true); }
    setBusy(false);
  }
  return (
    <div className="demo">
      {url ? <div className="shot"><img src={url} alt="Your card" /></div> : <div className="vcard" aria-hidden="true"><div><b>Trivedi Sanitary House</b><br />Bathroom fittings and drainage</div><div>Ila Trivedi<br />Partner</div><div>+91 98000 00000<br />ila@trivedisanitary.example<br />Station Road, Bhavnagar 364001</div></div>}
      {busy ? <div role="status"><p style={{ paddingBottom: 6 }}>{!state.ready && got < 1 ? `Getting the card reader, ${Math.round(got * 100)}%. This happens once.` : "Reading the card"}</p><div className={`meter ${state.ready ? "run" : ""}`}><i style={state.ready ? undefined : { width: `${got * 100}%` }} /></div></div> : null}
      {bad ? <p className="err" role="alert">This photo couldn't be read. Try again closer up, without glare.</p> : null}
      {!busy && !bad ? <dl className="filled">{(card ? rows(card) : SAMPLE).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : null}
      <div className="two" style={{ gridTemplateColumns: "1fr 1fr" }}><button type="button" className="btn main" disabled={busy || !awake} onClick={() => setCam(true)}>Open camera</button>
        <label className="btn" style={{ position: "relative" }}>Choose a photo<input className="sr" type="file" accept="image/*" disabled={busy || !awake} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void go(f); }} /></label></div>
      {cam ? <Camera title="Try it with a visiting card" onClose={() => setCam(false)} onShot={(f) => { setCam(false); void go(f); }} /> : null}
      <p className="soft small">Try it with any card. The photo is read on your phone and isn't sent anywhere. The reader is a 27 MB download the first time.</p>
    </div>
  );
}

function Landing() {
  const { inside, ready } = Route.useLoaderData();
  return (
    <>
      <SiteTop inside={inside} />
      <main>
        <section className="hero wrap split">
          <div className="stack" style={{ gap: 22 }}><h1>Photograph the card. The rest fills itself in.</h1>
            <p className="lede">A private visitor book for your exhibition stall. Everyone at the stall uses their own phone, and every visitor is saved with who met them and why they came.</p>
            <div className="row"><Link to={inside ? "/app" : "/start"} className="btn main">{inside ? "Open my portal" : "Create company account"}</Link></div></div>
          <Demo />
        </section>
        <section className="wrap sect split"><h2>At the stall, while they are still talking</h2>
          <ol className="steps">
            <li><div><h3>Take a photo of the visiting card</h3><p className="soft">Name, company, numbers, email and city are filled in. Anything unclear is marked for you to check.</p></div></li>
            <li><div><h3>Tap why they came</h3><p className="soft">Your own reasons and products, how interested they are, and what you talked about. Type a note or record it in your own voice.</p></div></li>
            <li><div><h3>Call them back on the right day</h3><p className="soft">The whole team sees who needs a call. WhatsApp opens with your message already written.</p></div></li>
          </ol></section>
        <section className="wrap sect split"><h2>Made for a family at a busy stall</h2>
          <dl className="facts">{[["Every exhibition", "One company account holds all of them. Each has its own logo, dates, stall number and visitors."], ["Who met whom", "Each entry shows whether it was the owner, a son or a salesperson, with the time."], ["Same visitor twice", "If someone returns, you see who met them before and what was said, even at another exhibition."], ["Poor signal", "Cards are read on the phone. Entries wait there and are sent when the signal is back."], ["Excel", "Download everything, with one row for each meeting."], ["Private", "Only your own team can open your visitors, cards and recordings."]].map(([t, x]) => <div key={t}><dt><b style={{ color: "var(--ink)", fontWeight: 650 }}>{t}</b></dt><dd>{x}</dd></div>)}</dl></section>
      </main>
      <SiteFoot more={ready} />
    </>
  );
}

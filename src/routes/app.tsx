import { createFileRoute, Link, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getMe } from "../lib/api/account.functions";
import { addDays, dayKey, shortDate } from "../lib/format";
import { colourOf } from "../lib/colours";
import { state, warmUp, watch } from "../ocr/reader";
import { Icon, paint, vars } from "../ui/kit";
import { ExLogo } from "../ui/exhibition";
import { kept, send, waiting } from "../ui/local";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    const me = await kept("me", () => getMe());
    if (!me) throw redirect({ to: "/login", search: { to: location.pathname } });
    // No access yet: the only thing to see is how to get it.
    if (me.access === "waiting") { if (location.pathname !== "/app/plan" && location.pathname !== "/app/settings") throw redirect({ to: "/app/plan" }); return { me }; }
    // Everything in the portal happens inside one exhibition, so one has to be open first.
    if (!me.ex && !["/app/exhibitions", "/app/plan", "/app/settings"].includes(location.pathname)) throw redirect({ to: "/app/exhibitions" });
    return { me };
  },
  loader: ({ context }) => context.me,
  head: () => ({ meta: [{ title: "Visitors" }, { name: "robots", content: "noindex" }] }),
  component: Shell,
});

function Shell() {
  const me = Route.useLoaderData();
  const router = useRouter();
  const [left, setLeft] = useState(0), [reader, setReader] = useState(1), [stuck, setStuck] = useState(""), [late, setLate] = useState(false), some = left > 0;
  // A normal save takes a second or two. Only speak up when it takes longer.
  useEffect(() => { if (!some) { setLate(false); return; } const t = setTimeout(() => setLate(true), navigator.onLine ? 6000 : 0); return () => clearTimeout(t); }, [some]);
  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((r) => { if (me.ex) r.active?.postMessage("fresh"); }).catch(() => undefined);
    const count = () => void waiting(me.companyId).then((q) => { setLeft(q.length); setStuck(q.find((x) => x.error)?.error ?? ""); });
    const go = async () => { if (await send(me.companyId)) void router.invalidate(); count(); };
    void go();
    const t = setInterval(() => { if (document.visibilityState === "visible") void go(); }, 15_000);
    const r = setInterval(() => { if (document.visibilityState === "visible") void router.invalidate(); }, 45_000);
    window.addEventListener("online", go); window.addEventListener("waiting", count);
    return () => { clearInterval(t); clearInterval(r); window.removeEventListener("online", go); window.removeEventListener("waiting", count); };
  }, [me.companyId, me.ex?.id, router]);
  useEffect(() => {
    if (state.ready) return;
    const off = watch(setReader), t = setTimeout(() => { setReader(state.progress); void warmUp().then((ok) => { if (!ok) setReader(1); }); }, 1200);
    return () => { off(); clearTimeout(t); };
  }, []);
  const c = colourOf(me.colour), soon = addDays(dayKey(Date.now()), 5);
  return (
    <div className={`shell ${me.ex && me.access !== "waiting" ? "" : "bare"}`} style={vars({ "--brand": c.bg, "--brand-fg": c.fg })}>
      <header className="bar" style={paint(me.colour)}><Link to="/app">{me.company}</Link>{me.ex ? <Link to="/app/exhibitions" className="end" aria-label={`${me.ex.name}. Change exhibition`}><ExLogo x={me.ex} size={30} /><span>{me.ex.name}</span></Link> : me.access === "waiting" ? <Link to="/app/settings" className="end"><span>Settings</span></Link> : null}</header>
      {me.ex && me.access !== "waiting" ? <nav className="tabs" aria-label="Main">
        <Link to="/app" activeOptions={{ exact: true }}><Icon n="home" />Home</Link>
        <Link to="/app/visitors"><Icon n="people" />Visitors</Link>
        <Link to="/app/add" className="add" aria-label="Add a visitor"><span className="disc"><Icon n="camera" size={28} /></span></Link>
        <Link to="/app/due"><Icon n="due" />Follow up</Link>
        <Link to="/app/settings"><Icon n="gear" />Settings</Link>
      </nav> : null}
      <div>
        {left && late ? <p className="top-note" role="status">{stuck ? `One entry couldn't be sent: ${stuck}` : `${left} ${left === 1 ? "entry is" : "entries are"} saved on this phone and will be sent when the signal is back.`}</p> : null}
        {reader > 0 && reader < 1 ? <p className="top-note" role="status">Getting the card reader ready on this phone, {Math.round(reader * 100)}%. This happens once.</p> : null}
        {me.access === "ended" || (me.access === "open" && me.until <= soon) ? <p className="top-note" role="status"><span>{me.access === "ended" ? "Your subscription has ended." : `Your access ends on ${shortDate(me.until)}.`}</span><Link to="/app/plan">Renew</Link></p> : null}
        <Outlet />
      </div>
    </div>
  );
}

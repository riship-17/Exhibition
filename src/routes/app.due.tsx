import { createFileRoute, getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { setNext, type Visitor } from "../lib/api/visitors.functions";
import { addDays, dayKey, shortDate } from "../lib/format";
import { Err, useAct } from "../ui/kit";
import { Reach, title } from "../ui/visitors";
import { loadAll } from "./app.index";

export const Route = createFileRoute("/app/due")({ loader: ({ context }) => loadAll(context.me.ex?.id), component: Due });
const app = getRouteApi("/app");
function Due() {
  const { rows, now } = Route.useLoaderData();
  const me = app.useLoaderData(), router = useRouter(), a = useAct(), today = dayKey(now);
  const set = (v: Visitor, follow: string) => a.go(() => setNext({ data: { id: v.id, follow } }), () => router.invalidate());
  const dated = rows.filter((v) => v.follow).sort((x, y) => x.follow.localeCompare(y.follow));
  const groups = [["To call now", dated.filter((v) => v.follow <= today)], ["Coming up", dated.filter((v) => v.follow > today)], ["Hot, no date set", rows.filter((v) => !v.follow && v.heat === "hot")]] as const;
  return (
    <main className="view">
      <h1>Follow up</h1><Err>{a.error}</Err>
      {groups.some(([, g]) => g.length) ? groups.map(([t, g]) => g.length ? (
        <section key={t} className="stack" style={{ marginBottom: 34, gap: 10 }}><h2>{t}</h2><ul className="list">{g.map((v) => (
          <li key={v.id} className="stack" style={{ gap: 10 }}>
            <div className="row between" style={{ flexWrap: "nowrap", alignItems: "start" }}><div><h3><Link to="/app/visitor/$id" params={{ id: v.id }}>{title(v)}</Link></h3><p className="soft">{[v.name ? v.firm : "", v.city].filter(Boolean).join(", ")}</p></div>{v.follow ? <span className="soft" style={{ whiteSpace: "nowrap" }}>{v.follow === today ? "Today" : shortDate(v.follow)}</span> : null}</div>
            {v.meetings[0] ? <p>{[...v.meetings[0].reasons, ...v.meetings[0].products].join(", ")}{v.meetings[0].note ? <span style={{ display: "block" }} className="soft">{v.meetings[0].note}</span> : null}</p> : null}
            <div className="row"><Reach v={v} me={me} />{v.follow ? <><button className="btn slim" disabled={a.busy} onClick={() => set(v, "")}>Done</button><button className="btn slim quiet" disabled={a.busy} onClick={() => set(v, addDays(today, 3))}>In 3 days</button></> : <button className="btn slim" disabled={a.busy} onClick={() => set(v, addDays(today, 1))}>Remind me tomorrow</button>}</div>
          </li>))}</ul></section>) : null) : <div className="empty"><h2>Nobody to call yet</h2><p>Set a follow-up day when you add a visitor, or mark them hot. They show up here for the whole team.</p></div>}
    </main>
  );
}

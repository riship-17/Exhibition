import { Link } from "@tanstack/react-router";
import type { Visitor } from "../lib/api/visitors.functions";
import { showPhone, wa, when } from "../lib/format";
import { Heat } from "./kit";

export const title = (v: { name: string; firm: string; phones: string[]; email: string }) => v.name || v.firm || (v.phones[0] ? showPhone(v.phones[0]) : v.email);
export function Row({ v, now }: { v: Visitor; now: number }) {
  const m = v.meetings[0];
  return (
    <Link to="/app/visitor/$id" params={{ id: v.id }} className="vrow">
      <h3>{title(v)}</h3><Heat h={v.heat} />
      <p style={{ gridColumn: "1 / -1" }}>{[v.name ? v.firm : "", v.city].filter(Boolean).join(", ")}</p>
      {m?.reasons.length || m?.products.length ? <p style={{ gridColumn: "1 / -1" }}>{[...m.reasons, ...m.products].join(", ")}</p> : null}
      <p className="soft small" style={{ gridColumn: "1 / -1" }}>{m ? `Met ${m.people.join(" and ") || "at the stall"}, ${when(m.at, now)}` : ""}{v.meetings.some((x) => x.voice.length) ? ", voice note" : ""}{v.meetings.length > 1 ? `, ${v.meetings.length} meetings` : ""}</p>
    </Link>
  );
}
export const greet = (text: string, v: { name: string; firm: string }, me: { person: string; company: string; ex?: { name: string } | null }) =>
  text.replaceAll("{name}", v.name || v.firm || "").replaceAll("{company}", me.company).replaceAll("{me}", me.person).replaceAll("{exhibition}", me.ex?.name || "the exhibition").replace(/ +,/g, ",");
export function Reach({ v, me, main }: { v: { name: string; firm: string; phones: string[] }; me: { person: string; company: string; waText: string; ex?: { name: string } | null }; main?: boolean }) {
  const p = v.phones[0];
  return p ? <><a className={`btn slim ${main ? "main" : ""}`} target="_blank" rel="noopener" href={wa(p, greet(me.waText, v, me))}>WhatsApp</a><a className="btn slim" href={`tel:${p}`}>Call</a></> : null;
}

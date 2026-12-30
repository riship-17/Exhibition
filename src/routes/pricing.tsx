import { createFileRoute } from "@tanstack/react-router";
import { getSeller } from "../lib/api/plan.functions";
import { length, rupees } from "../lib/plan";
import { Page, Part, Start } from "../ui/public";

export const Route = createFileRoute("/pricing")({ loader: () => getSeller(), head: () => ({ meta: [{ title: "Prices, Stallcard" }] }), component: View });
function View() {
  const d = Route.useLoaderData();
  return (
    <Page title="Prices" inside={d.inside} ready={d.ready}>
      {d.plans.length ? <ul className="list">{d.plans.map((p) => <li key={p.id} className="row between"><div><h3>{p.name}</h3><p className="soft">{length(p.days)} for the whole company</p></div><b className="num" style={{ fontSize: 24 }}>{rupees(p.price)}</b></li>)}</ul> : <p>Create an account and we will tell you the price.</p>}
      <Part t="What you get"><p>Everything: any number of exhibitions, your whole team, card reading, voice notes and Excel downloads.</p></Part>
      <Part t="When it ends"><p>Nothing is charged automatically. After the last day you can still open and download your visitors, and you renew only when you need to add more.</p></Part>
      <Start inside={d.inside} />
    </Page>
  );
}

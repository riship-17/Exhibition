import { createFileRoute } from "@tanstack/react-router";
import { getSeller } from "../lib/api/plan.functions";
import { showPhone, wa } from "../lib/format";
import { Page } from "../ui/public";

export const Route = createFileRoute("/contact")({ loader: () => getSeller(), head: () => ({ meta: [{ title: "Contact us, Stallcard" }] }), component: View });
function View() {
  const d = Route.useLoaderData();
  return (
    <Page title="Contact us" inside={d.inside} ready={d.ready}>
      {d.ready ? <dl className="facts">{([["Name", d.name], ["Phone", <a key="p" href={`tel:${d.phone}`}>{showPhone(d.phone)}</a>], ["WhatsApp", <a key="w" target="_blank" rel="noopener" href={wa(d.phone)}>Send a message</a>], ["Email", d.email ? <a key="e" href={`mailto:${d.email}`}>{d.email}</a> : ""], ["Address", d.address]] as [string, React.ReactNode][]).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : <p>Contact details will be added here soon.</p>}
    </Page>
  );
}

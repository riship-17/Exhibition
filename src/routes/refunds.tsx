import { createFileRoute } from "@tanstack/react-router";
import { getSeller } from "../lib/api/plan.functions";
import { showPhone } from "../lib/format";
import { Page, Part } from "../ui/public";

export const Route = createFileRoute("/refunds")({ loader: () => getSeller(), head: () => ({ meta: [{ title: "Refunds and cancellation, Stallcard" }] }), component: View });
function View() {
  const d = Route.useLoaderData();
  return (
    <Page title="Refunds and cancellation" inside={d.inside} ready={d.ready}>
      {d.refunds ? <p style={{ whiteSpace: "pre-wrap" }}>{d.refunds}</p> : <p>Refund rules will be added here soon.</p>}
      {d.ready ? <Part t="How to ask"><p>Message or call {showPhone(d.phone)} with your company name and the UPI transaction ID.</p></Part> : null}
    </Page>
  );
}

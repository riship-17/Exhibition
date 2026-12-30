import { createFileRoute } from "@tanstack/react-router";
import { getSeller } from "../lib/api/plan.functions";
import { Page, Start } from "../ui/public";

export const Route = createFileRoute("/about")({ loader: () => getSeller(), head: () => ({ meta: [{ title: "About Stallcard, Stallcard" }] }), component: View });
function View() {
  const d = Route.useLoaderData();
  return (
    <Page title="About Stallcard" inside={d.inside} ready={d.ready}>
      <p style={{ fontSize: 20 }}>Stallcard is a private visitor book for companies that exhibit at trade shows. Photograph a visiting card and the details fill themselves in. Your team sees who met whom, why they came and who to call back.</p>
      {d.name ? <p>It is run by {d.name}.</p> : null}
      <Start inside={d.inside} />
    </Page>
  );
}

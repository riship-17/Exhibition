import { createFileRoute } from "@tanstack/react-router";
import { getSeller } from "../lib/api/plan.functions";
import { Page, Part } from "../ui/public";

export const Route = createFileRoute("/terms")({ loader: () => getSeller(), head: () => ({ meta: [{ title: "Terms and conditions, Stallcard" }] }), component: View });
function View() {
  const d = Route.useLoaderData();
  return (
    <Page title="Terms and conditions" inside={d.inside} ready={d.ready}>
      <Part t="The service"><p>Stallcard is an online visitor book{d.name ? ` sold by ${d.name}` : ""}. A company account lets your team record visitors at your exhibitions.</p></Part>
      <Part t="Your account"><p>Give correct details when you sign up, keep your password to yourself and remove people who leave your team. You are responsible for what your team records.</p></Part>
      <Part t="Subscription"><p>A plan gives your whole company access for the time shown with its price. It starts when your payment is confirmed. If you renew early, the new time is added after the old. Nothing is charged automatically.</p><p>When a plan ends you can still open and download your visitors, but not add new ones.</p></Part>
      <Part t="Using it fairly"><p>Record only details that people give you willingly, and use them for the reason they were given. Do not use Stallcard to send unwanted bulk messages, to break the law or to disturb the service for others. Access can be stopped if this happens.</p></Part>
      <Part t="Accuracy and availability"><p>Card reading can make mistakes, so check numbers and emails before you rely on them. We work to keep the service running but cannot promise it will never be interrupted. Download your visitors to Excel after each show.</p></Part>
      <Part t="Changes"><p>If prices or these terms change, the change applies from your next plan, not the one you already paid for.</p></Part>
    </Page>
  );
}

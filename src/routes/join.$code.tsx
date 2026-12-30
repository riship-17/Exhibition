import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { getInvite, joinTeam } from "../lib/api/account.functions";
import { Err, Fascia, Field, SiteTop, useAct } from "../ui/kit";

export const Route = createFileRoute("/join/$code")({
  loader: ({ params }) => getInvite({ data: { code: params.code } }),
  head: () => ({ meta: [{ title: "Join your stall's team" }, { name: "robots", content: "noindex" }] }),
  component: Join,
});
function Join() {
  const c = Route.useLoaderData(), { code } = Route.useParams(), nav = useNavigate(), a = useAct();
  const [f, set] = useState({ person: "", phone: "", password: "" });
  if (!c) return <><SiteTop /><main className="wrap stack" style={{ paddingTop: 56 }}><h1>This link no longer works</h1><p>Ask for a new one. It is under Settings, Your team.</p><p><Link to="/login">Sign in</Link></p></main></>;
  return (
    <><SiteTop /><main className="wrap stack-l" style={{ maxWidth: 480, padding: "36px 0 80px" }}><Fascia name={c.name} colour={c.colour} /><h1>Join the team</h1>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void a.go(() => joinTeam({ data: { code, ...f } }), () => nav({ to: "/app" })); }}>
        <Field label="Your name" hint="Visitors you meet are saved under this name."><input className="input" autoComplete="name" required maxLength={60} value={f.person} onChange={(e) => set({ ...f, person: e.target.value })} /></Field>
        <Field label="Your mobile number" hint="You sign in with this."><input className="input" type="tel" autoComplete="tel" required value={f.phone} onChange={(e) => set({ ...f, phone: e.target.value })} /></Field>
        <Field label="Choose a password" hint="At least 8 characters"><input className="input" type="password" autoComplete="new-password" required value={f.password} onChange={(e) => set({ ...f, password: e.target.value })} /></Field>
        <Err>{a.error}</Err><button className="btn main" disabled={a.busy}>Join</button></form></main></>
  );
}

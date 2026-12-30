import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { getMe, login } from "../lib/api/account.functions";
import { Err, Field, SiteTop, useAct } from "../ui/kit";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { to?: string } => (typeof s.to === "string" && /^\/app(\/[a-z0-9/]*)?$/.test(s.to) ? { to: s.to } : {}),
  beforeLoad: async () => { if (await getMe()) throw redirect({ to: "/app" }); },
  head: () => ({ meta: [{ title: "Sign in, Stallcard" }] }),
  component: Login,
});
function Login() {
  const nav = useNavigate(), { to } = Route.useSearch(), a = useAct();
  const [phone, setPhone] = useState(""), [password, setPw] = useState("");
  return (
    <><SiteTop /><main className="wrap stack-l" style={{ maxWidth: 440, paddingTop: 56 }}><h1>Sign in</h1>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void a.go(() => login({ data: { phone, password } }), () => nav({ href: to ?? "/app" })); }}>
        <Field label="Mobile number"><input className="input" type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label="Password"><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPw(e.target.value)} /></Field>
        <Err>{a.error}</Err><button className="btn main" disabled={a.busy}>{a.busy ? "Signing in" : "Sign in"}</button></form>
      <div className="stack" style={{ gap: 8 }}><p><Link to="/reset">Forgot your password?</Link></p><p>New here? <Link to="/start">Create a company account</Link></p></div></main></>
  );
}

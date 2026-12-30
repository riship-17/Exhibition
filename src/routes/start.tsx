import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { getMe, register } from "../lib/api/account.functions";
import type { Colour } from "../lib/colours";
import { ColourPick, Err, Fascia, Field, SiteTop, useAct } from "../ui/kit";

export const Route = createFileRoute("/start")({
  beforeLoad: async () => { if (await getMe()) throw redirect({ to: "/app" }); },
  head: () => ({ meta: [{ title: "Create account, Stallcard" }] }),
  component: Start,
});
function Start() {
  const a = useAct(), nav = useNavigate();
  const [f, set] = useState({ company: "", person: "", phone: "", password: "" }), [colour, setColour] = useState<Colour>("green");
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => set({ ...f, [k]: e.target.value });
  return (
    <><SiteTop />
      <main className="wrap" style={{ maxWidth: 560, padding: "40px 0 80px" }}>
        <form className="stack" style={{ gap: 20 }} onSubmit={(e) => { e.preventDefault(); void a.go(() => register({ data: { ...f, colour } }), () => nav({ to: "/app" })); }}>
          <h1>Create your company account</h1><p>One account for the whole company. Next, you add the exhibitions you attend.</p><Fascia name={f.company || "Your company name"} colour={colour} />
          <Field label="Company name"><input className="input" autoComplete="organization" required maxLength={80} value={f.company} onChange={on("company")} /></Field>
          <div className="stack" style={{ gap: 8 }}><b style={{ fontWeight: 600 }}>Colour</b><ColourPick value={colour} onChange={setColour} /></div>
          <Field label="Your name" hint="Visitors you meet are saved under this name."><input className="input" autoComplete="name" required maxLength={60} value={f.person} onChange={on("person")} /></Field>
          <Field label="Mobile number" hint="You sign in with this."><input className="input" type="tel" autoComplete="tel" required maxLength={24} value={f.phone} onChange={on("phone")} /></Field>
          <Field label="Choose a password" hint="At least 8 characters"><input className="input" type="password" autoComplete="new-password" required value={f.password} onChange={on("password")} /></Field>
          <Err>{a.error}</Err><button className="btn main" disabled={a.busy}>{a.busy ? "Creating account" : "Create account"}</button>
          <p className="soft">Is your company here already? Ask a colleague for the team link. <Link to="/login">Sign in</Link> if you have an account. <Link to="/terms">Terms</Link> and <Link to="/privacy">privacy</Link></p>
        </form></main></>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { resetPassword } from "../lib/api/account.functions";
import { Err, Field, SiteTop, useAct } from "../ui/kit";

export const Route = createFileRoute("/reset")({ head: () => ({ meta: [{ title: "Set a new password, Stallcard" }, { name: "robots", content: "noindex" }] }), component: Reset });
function Reset() {
  const nav = useNavigate(), a = useAct();
  const [link, setLink] = useState(""), [phone, setPhone] = useState(""), [code, setCode] = useState(""), [password, setPw] = useState("");
  useEffect(() => { setLink(location.hash.slice(1)); }, []);
  return (
    <><SiteTop /><main className="wrap stack-l" style={{ maxWidth: 440, paddingTop: 56 }}><h1>Set a new password</h1>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void a.go(() => resetPassword({ data: { code: link || code, phone: link ? "" : phone, password } }), () => nav({ to: "/app" })); }}>
        {link ? null : <><p>Use the recovery code you saved from Settings. If you don't have one, ask the person who set up your portal to send you a new password link.</p>
          <Field label="Mobile number"><input className="input" type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          <Field label="Recovery code"><input className="input" required autoComplete="off" autoCapitalize="none" value={code} onChange={(e) => setCode(e.target.value)} /></Field></>}
        <Field label="New password" hint="At least 8 characters"><input className="input" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPw(e.target.value)} /></Field>
        <Err>{a.error}</Err><button className="btn main" disabled={a.busy}>Save and sign in</button></form></main></>
  );
}

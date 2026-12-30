import { useEffect, useState } from "react";
import { deleteExhibition, saveExhibition, type Exhibition } from "../lib/api/exhibitions.functions";
import { span } from "../lib/format";
import { squeeze } from "../ocr/reader";
import { Err, Field, img, useAct } from "./kit";

type Ex = Omit<Exhibition, "visitors">;
export const about = (x: Pick<Ex, "starts" | "ends" | "place" | "stall">) => [span(x.starts, x.ends), x.place, x.stall ? `Stall ${x.stall.replace(/^stall\s+/i, "")}` : ""].filter(Boolean).join(", ");
// Shows the exhibition's own logo, or its first letters until one is added.
export const ExLogo = ({ x, size = 60 }: { x: Pick<Ex, "name" | "logo">; size?: number }) => x.logo
  ? <img className="exlogo" style={{ width: size, height: size }} src={img(x.logo)} alt="" />
  : <span className="exlogo" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">{x.name.split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase()}</span>;

export function ExForm({ x, owner, done }: { x?: Exhibition | Ex; owner?: boolean; done: (id: string | null) => unknown }) {
  const a = useAct();
  const [f, set] = useState({ name: x?.name ?? "", place: x?.place ?? "", stall: x?.stall ?? "", starts: x?.starts ?? "", ends: x?.ends ?? "" });
  const [logo, setLogo] = useState<Blob | null>(null), [pic, setPic] = useState(""), [made, setMade] = useState(x?.id ?? "");
  useEffect(() => { if (!logo) return; const u = URL.createObjectURL(logo); setPic(u); return () => URL.revokeObjectURL(u); }, [logo]);
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => set({ ...f, [k]: e.target.value });
  async function save() {
    const r = await saveExhibition({ data: { id: made, ...f } });
    if (!r.ok) return r;
    setMade(r.data.id);
    if (logo) {
      const b = new FormData();
      b.append("use", "exhibition"); b.append("visitor", r.data.id); b.append("file", logo, "logo.png");
      const u: { ok: true } | { ok: false; error: string } = await (await fetch("/api/upload", { method: "POST", body: b })).json();
      if (!u.ok) return u;
    }
    return r;
  }
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); void a.go(save, (r) => done(r.id)); }}>
      <Field label="Exhibition name"><input className="input" required maxLength={80} value={f.name} onChange={on("name")} /></Field>
      <div className="row">{pic || x?.logo ? <img className="exlogo" style={{ width: 60, height: 60 }} src={pic || img(x!.logo!)} alt="Exhibition logo" /> : null}
        <label className="btn slim" style={{ position: "relative" }}>{pic || x?.logo ? "Change logo" : "Add the exhibition's logo"}<input className="sr" type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; try { setLogo(await squeeze(file, 480, "image/png")); a.setError(""); } catch { a.setError("This picture couldn't be opened. Use a JPG or PNG."); } }} /></label></div>
      <div className="two" style={{ gridTemplateColumns: "1fr 1fr" }}><Field label="First day"><input className="input" type="date" value={f.starts} onChange={on("starts")} /></Field><Field label="Last day"><input className="input" type="date" min={f.starts || undefined} value={f.ends} onChange={on("ends")} /></Field></div>
      <Field label="Venue and city"><input className="input" maxLength={120} value={f.place} onChange={on("place")} /></Field>
      <Field label="Your stall number"><input className="input" maxLength={40} value={f.stall} onChange={on("stall")} /></Field>
      <Err>{a.error}</Err>
      <button className="btn main" disabled={a.busy}>{a.busy ? "Saving" : x ? "Save exhibition" : "Add exhibition"}</button>
      {x && owner && "visitors" in x && !x.visitors ? <button type="button" className="btn bad" disabled={a.busy} onClick={() => { if (window.confirm(`Delete ${x.name}?`)) void a.go(() => deleteExhibition({ data: { id: x.id } }), () => done(null)); }}>Delete this exhibition</button> : null}
    </form>
  );
}

import { useState } from "react";
// An editable list of short words, like products or reasons.
export function Words({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [t, setT] = useState("");
  const add = () => {
    const more = t.split(",").map((x) => x.trim().slice(0, 40)).filter((x) => x && !value.some((v) => v.toLowerCase() === x.toLowerCase()));
    if (more.length) onChange([...value, ...more].slice(0, 40));
    setT("");
  };
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
        <input className="input" value={t} placeholder={placeholder} aria-label={placeholder} onChange={(e) => setT(e.target.value)} onBlur={add} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="btn" onClick={add}>Add</button></div>
      {value.length ? <ul className="tags">{value.map((x) => <li key={x} className="tag" style={{ display: "flex", gap: 8, alignItems: "center", paddingRight: 6 }}>{x}<button type="button" className="text-btn" style={{ padding: "6px 8px", textDecoration: "none", lineHeight: 1 }} aria-label={`Remove ${x}`} onClick={() => onChange(value.filter((v) => v !== x))}>&#215;</button></li>)}</ul> : null}
    </div>
  );
}

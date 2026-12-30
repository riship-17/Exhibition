import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { colourOf, COLOUR_KEYS, COLOURS, type Colour } from "../lib/colours";

export const img = (key: string) => `/img/${key}`;
export const vars = (o: Record<string, string | number>) => o as CSSProperties;
export const paint = (c: string) => vars({ "--fb": colourOf(c).bg, "--ff": colourOf(c).fg });

// The company's name on a stall board. Letters widen or narrow with its length, the way a sign painter would set them.
export function Fascia({ name, colour, logo, as: As = "div" }: { name: string; colour: string; logo?: string | null; as?: "h1" | "div" }) {
  const n = Math.max(name.length, 5), [w, k] = n <= 11 ? ["118%", 1.6] : n <= 19 ? ["100%", 1.86] : ["78%", 2.3];
  return (
    <div className="fascia" style={paint(colour)}>
      {logo ? <img className="fascia-logo" src={img(logo)} alt="" /> : null}
      <div className="fascia-name" style={vars({ "--len": n > 24 ? n / 1.75 : n, "--k": k, "--w": w })}><As>{name}</As></div>
    </div>
  );
}

type Out<T> = { ok: true; data: T } | { ok: false; error: string };
export function useAct() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  async function go<T>(fn: () => Promise<Out<T>>, done?: (d: T) => unknown) {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const r = await fn();
      if (r.ok) await done?.(r.data);
      else if (live.current) setError(r.error);
    } catch {
      if (live.current) setError("You seem to be offline. Your changes are still here, so try again when the signal is back.");
    } finally { if (live.current) setBusy(false); }
  }
  return { busy, error, setError, go };
}
export const Err = ({ children }: { children: ReactNode }) => (children ? <p className="err" role="alert">{children}</p> : null);

export function Field({ label, hint, look, children }: { label: string; hint?: string; look?: boolean; children: ReactNode }) {
  return <label className="field"><span>{label}{look ? <span className="look-note"> Check this</span> : null}{hint ? <><br /><small>{hint}</small></> : null}</span>{children}</label>;
}
export function ColourPick({ value, onChange }: { value: string; onChange: (c: Colour) => void }) {
  return <div className="swatches" role="group" aria-label="Colour">{COLOUR_KEYS.map((c) => <button key={c} type="button" className="swatch" style={vars({ "--c": COLOURS[c].bg })} aria-pressed={value === c} aria-label={COLOURS[c].name} title={COLOURS[c].name} onClick={() => onChange(c)} />)}</div>;
}
export function Picks({ label, all, value, onChange }: { label: string; all: string[]; value: string[]; onChange: (v: string[]) => void }) {
  // Something picked earlier stays visible even if it was later removed from Settings.
  return <div className="tags" role="group" aria-label={label}>{[...new Set([...all, ...value])].map((t) => <button key={t} type="button" className="tag pick" aria-pressed={value.includes(t)} onClick={() => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t])}>{t}</button>)}</div>;
}
export const HEATS = [["hot", "Hot"], ["warm", "Warm"], ["cold", "Cold"]] as const;
// False until the page can answer a tap, so buttons never look ready before they are.
export function useAwake() { const [on, set] = useState(false); useEffect(() => set(true), []); return on; }
export const Heat = ({ h }: { h: string }) => <span className={`heat ${h}`}>{HEATS.find(([k]) => k === h)?.[1] ?? h}</span>;
export function HeatPick({ value, onChange }: { value: string; onChange: (h: "hot" | "warm" | "cold") => void }) {
  return <div className="seg" role="group" aria-label="Interest">{HEATS.map(([k, t]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>{t}</button>)}</div>;
}

export function Modal({ open, onClose, title, className, children }: { open: boolean; onClose: () => void; title: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className={className} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open ? <div className="stack"><div className="row between" style={{ flexWrap: "nowrap" }}><h2>{title}</h2><button type="button" className="btn quiet slim" onClick={onClose}>Close</button></div>{children}</div> : null}
    </dialog>
  );
}

const P: Record<string, string> = {
  home: "M3 11l9-7 9 7v9h-6v-6H9v6H3z",
  people: "M4 6h16v13H4zM8 15c0-3 5-3 5 0M10.500 11a1.500 1.500 0 1 0 0-.1M15 10h2M15 13.500h2",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z",
  due: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  play: "M8 5l11 7-11 7z",
  pause: "M9 6v12M15 6v12",
  gear: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6",
};
export const Icon = ({ n, size = 24 }: { n: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={P[n]} /></svg>;

export const Logo = () => <Link to="/" className="logo">Stallcard</Link>;
export function SiteTop({ inside }: { inside?: boolean }) {
  return (
    <header className="top"><div className="wrap"><Logo />
      <nav aria-label="Main">{inside ? <Link to="/app" className="btn slim">Open my portal</Link> : <><Link to="/login">Sign in</Link><Link to="/start" className="btn main slim">Create account</Link></>}</nav></div></header>
  );
}
export const SiteFoot = ({ more }: { more?: boolean }) => <footer className="foot"><div className="wrap row between"><Logo /><nav aria-label="More" className="row" style={{ gap: "8px 22px" }}>{more ? <><Link to="/about">About</Link><Link to="/pricing">Prices</Link><Link to="/contact">Contact</Link><Link to="/refunds">Refunds</Link><Link to="/terms">Terms</Link></> : null}<Link to="/privacy">Privacy</Link></nav></div></footer>;
export const useCopy = () => {
  const [done, set] = useState("");
  return { done, copy: async (t: string) => { try { await navigator.clipboard.writeText(t); set(t); setTimeout(() => set(""), 2500); } catch { window.prompt("Copy this", t); } } };
};

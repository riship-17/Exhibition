import { useEffect, useRef, useState } from "react";
import { Icon } from "./kit";

export type Said = { id: string; secs: number; blob: Blob };
const MAX = 180;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const newId = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; return [...crypto.getRandomValues(new Uint8Array(20))].map((b) => a[b % 31]).join(""); };
// The first of these that the phone can record. The first one plays on every phone.
const FORMATS = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];

export function useRecorder() {
  const [state, setState] = useState<"idle" | "opening" | "on">("idle"), [secs, setSecs] = useState(0), [err, setErr] = useState("");
  const now = useRef<{ rec: MediaRecorder; stream: MediaStream; bits: Blob[]; from: number; done: Promise<Said | null> } | null>(null), gone = useRef(false);
  const close = () => { now.current?.stream.getTracks().forEach((t) => t.stop()); now.current = null; };
  useEffect(() => { gone.current = false; return () => { gone.current = true; close(); }; }, []);
  useEffect(() => {
    if (state !== "on") return;
    const t = setInterval(() => { const s = (Date.now() - (now.current?.from ?? Date.now())) / 1000; setSecs(s); if (s >= MAX && now.current?.rec.state === "recording") now.current.rec.stop(); }, 250);
    return () => clearInterval(t);
  }, [state]);

  async function start(onDone: (s: Said) => void) {
    if (state !== "idle") return;
    setErr(""); setSecs(0); setState("opening");
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new DOMException("", "NotFoundError");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (gone.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      const mimeType = FORMATS.find((f) => MediaRecorder.isTypeSupported(f));
      const rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 32_000 }), bits: Blob[] = [], from = Date.now();
      rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
      const done = new Promise<Said | null>((ok) => {
        rec.onstop = () => {
          const s = Math.min(MAX, (Date.now() - from) / 1000), blob = new Blob(bits, { type: rec.mimeType || mimeType || "audio/webm" });
          const said = s >= 0.7 && blob.size ? { id: newId(), secs: Math.max(1, Math.round(s)), blob } : null;
          if (!gone.current) { setState("idle"); if (said) onDone(said); }
          close(); ok(said);
        };
      });
      // A phone call takes the microphone away. What was said so far is kept.
      stream.getAudioTracks()[0].onended = () => { if (rec.state === "recording") rec.stop(); };
      now.current = { rec, stream, bits, from, done };
      rec.start(1000); setState("on");
    } catch (e) {
      close(); setState("idle");
      const n = (e as DOMException).name;
      setErr(n === "NotAllowedError" ? "The microphone is blocked for this site. Allow it in your browser's site settings, then try again." : n === "NotReadableError" ? "Another app is using the microphone. Close it and try again." : "No microphone was found on this device.");
    }
  }
  // Ends the recording and hands it over, so saving while still talking loses nothing.
  async function stop() { const n = now.current; if (!n) return null; if (n.rec.state === "recording") n.rec.stop(); return n.done; }
  return { state, secs, err, start, stop };
}

export function RecordButton({ r, onDone, label = "Record a voice note", disabled }: { r: ReturnType<typeof useRecorder>; onDone: (s: Said) => void; label?: string; disabled?: boolean }) {
  return (
    <div className="stack" style={{ gap: 8 }}>
      {r.state === "on" ? <div className="rec"><i aria-hidden="true" /><span role="status" className="num"><span className="sr">Recording </span>{clock(r.secs)}</span><button type="button" className="btn slim" onClick={() => void r.stop()}>Stop</button></div>
        : <button type="button" className="btn slim" style={{ justifySelf: "start" }} disabled={disabled || r.state === "opening"} onClick={() => void r.start(onDone)}><Icon n="mic" />{r.state === "opening" ? "Opening the microphone" : label}</button>}
      {r.err ? <p className="err" role="alert">{r.err}</p> : null}
    </div>
  );
}

export function Voice({ src, blob, secs, person, onDelete }: { src?: string; blob?: Blob; secs: number; person?: string; onDelete?: () => void }) {
  const el = useRef<HTMLAudioElement>(null), [url, setUrl] = useState(src ?? ""), [on, setOn] = useState(false), [at, setAt] = useState(0), [bad, setBad] = useState(false);
  useEffect(() => { if (!blob) return; const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [blob]);
  const toggle = () => {
    const a = el.current; if (!a) return;
    if (!a.paused) { a.pause(); return; }
    // One note at a time.
    document.querySelectorAll("audio").forEach((o) => { if (o !== a) o.pause(); });
    setBad(false); void a.play().catch((e: DOMException) => { if (e.name !== "AbortError") setBad(true); });
  };
  return (
    <div className="voice">
      <button type="button" className="voice-play" aria-label={on ? "Pause voice note" : "Play voice note"} onClick={toggle}><Icon n={on ? "pause" : "play"} /></button>
      <div><div className="meter"><i style={{ width: `${Math.min(100, (at / secs) * 100)}%`, transition: "none" }} /></div>
        <p className="small soft">{bad ? "Couldn't play this. Check the signal and try again." : <><span className="num">{on || at ? `${clock(Math.min(at, secs))} of ` : ""}{clock(secs)}</span>{person ? `, ${person}` : ""}</>}</p></div>
      {onDelete ? <button type="button" className="text-btn small" onClick={onDelete}>Delete</button> : null}
      {url ? <audio ref={el} src={url} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { setOn(false); setAt(0); }} onError={() => { setOn(false); setBad(true); }} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} /> : null}
    </div>
  );
}

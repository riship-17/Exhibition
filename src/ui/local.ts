// What this phone keeps for itself: entries waiting to be sent, and the last list seen, for halls with poor signal.
import { saveVisit, type Visitor } from "../lib/api/visitors.functions";

type Payload = Parameters<typeof saveVisit>[0]["data"];
export type Waiting = { key: string; company: string; visit: Payload; front?: Blob; back?: Blob; voice?: { id: string; secs: number; blob: Blob }[]; sentAs?: string; error?: string };
const DB = "visitor-portal";
function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("queue", { keyPath: "key" }); r.result.createObjectStore("kept"); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
async function tx<T>(store: "queue" | "kept", mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try { return await new Promise<T>((ok, no) => { const t = db.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); } finally { db.close(); }
}
const tell = () => window.dispatchEvent(new Event("waiting"));
export const waiting = (company: string) => tx<Waiting[]>("queue", "readonly", (s) => s.getAll()).then((q) => q.filter((x) => x.company === company)).catch(() => []);
export const hold = (w: Waiting) => tx("queue", "readwrite", (s) => s.put(w)).then(tell);
export const drop = (key: string) => tx("queue", "readwrite", (s) => s.delete(key)).then(tell);
export const wipe = async () => { await tx("kept", "readwrite", (s) => s.clear()).catch(() => undefined); };

// Gives the fresh answer, or the last one kept on this phone when there is no signal.
export async function kept<T>(key: string, get: () => Promise<T>): Promise<T> {
  if (typeof indexedDB === "undefined") return get();
  try {
    const v = await get();
    void tx("kept", "readwrite", (s) => s.put(v, key)).catch(() => undefined);
    return v;
  } catch (e) {
    const old = await tx<T | undefined>("kept", "readonly", (s) => s.get(key)).catch(() => undefined);
    if (old === undefined) throw e;
    return old;
  }
}

// The server answered and said no, as opposed to no signal.
class Refused extends Error {}
async function photo(visitor: string, use: "front" | "back", b: Blob) {
  const f = new FormData();
  f.append("visitor", visitor); f.append("use", use); f.append("file", b, `${use}.jpg`);
  const r = await fetch("/api/upload", { method: "POST", body: f });
  const j: { ok: boolean; error?: string } = await r.json();
  if (!j.ok) throw new Refused(j.error);
}
export async function sendVoice(meeting: string, v: { id: string; secs: number; blob: Blob }) {
  const f = new FormData();
  f.append("use", "voice"); f.append("meeting", meeting); f.append("id", v.id); f.append("secs", String(v.secs)); f.append("file", v.blob, "voice");
  const j: { ok: true; data: { key: string } } | { ok: false; error: string } = await (await fetch("/api/upload", { method: "POST", body: f })).json();
  return j;
}
let busy: Promise<number> | null = null;
// Sends what is waiting, oldest first. Each step is remembered, so a dropped connection never doubles an entry.
export function send(company: string): Promise<number> {
  return (busy ??= (async () => {
    let sent = 0;
    const tried = new Set<string>();
    try {
      // Looks again after each one, so an entry saved while another is going out isn't left behind.
      for (;;) {
        const w = (await waiting(company)).sort((a, b) => a.visit.at - b.visit.at).find((x) => !tried.has(x.key));
        if (!w) break;
        tried.add(w.key);
        if (!w.sentAs) {
          const r = await saveVisit({ data: w.visit });
          if (!r.ok) { if (w.error !== r.error) await hold({ ...w, error: r.error }); continue; }
          w.sentAs = r.data.id; w.error = undefined;
          await hold(w);
        }
        try {
          if (w.front) { await photo(w.sentAs, "front", w.front); w.front = undefined; await hold(w); }
          if (w.back) { await photo(w.sentAs, "back", w.back); w.back = undefined; await hold(w); }
          while (w.voice?.length) { const j = await sendVoice(w.visit.meetingId, w.voice[0]); if (!j.ok) throw new Refused(j.error); w.voice = w.voice.slice(1); await hold(w); }
        } catch (e) {
          // The entry was deleted by a colleague meanwhile, so its photo has nowhere to go.
          if (!(e instanceof Refused)) throw e;
          if (!/deleted/.test(e.message)) { if (w.error !== e.message) await hold({ ...w, error: e.message }); continue; }
        }
        await drop(w.key); sent++;
      }
    } catch { /* no signal: the rest stays here and goes next time */ } finally { busy = null; }
    return sent;
  })());
}
export type { Visitor };

import { createFileRoute } from "@tanstack/react-router";
import { act, Fail, mustMe, newId, one, run, store } from "../../lib/core.server";

const MAX = 5 * 1024 * 1024;
function kind(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  return null;
}
function sound(b: Uint8Array): string | null {
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "audio/webm";
  if (at(4, "ftyp")) return "audio/mp4";
  if (at(0, "OggS")) return "audio/ogg";
  return null;
}
const COLUMN = { front: "front_key", back: "back_key" } as const;

export const Route = createFileRoute("/api/upload")({
  server: {
    handlers: {
      POST: async ({ request }) =>
        Response.json(await act(async () => {
          const m = await mustMe();
          if (Number(request.headers.get("content-length") ?? 0) > MAX + 100_000) throw new Fail("This photo is too large. Use one under 5 MB.");
          const form = await request.formData(), file = form.get("file"), use = String(form.get("use")), visitor = String(form.get("visitor") ?? "");
          if (!(file instanceof File)) throw new Fail("Choose a photo first.");
          if (file.size > MAX) throw new Fail("This photo is too large. Use one under 5 MB.");
          const bytes = new Uint8Array(await file.arrayBuffer());
          if (use === "voice") {
            const type = sound(bytes), id = String(form.get("id") ?? ""), secs = Math.round(Number(form.get("secs"))) || 0;
            if (!type || !/^[a-z0-9]{10,40}$/.test(id)) throw new Fail("This recording couldn't be saved. Record it again.");
            // Sent twice on a bad signal, it is still one note.
            const had = await one<{ key: string }>("SELECT key FROM voice_notes WHERE id = ? AND company_id = ?", id, m.company_id);
            if (had) return { key: had.key };
            if (!(await one("SELECT 1 x FROM meetings WHERE id = ? AND company_id = ?", String(form.get("meeting") ?? ""), m.company_id))) throw new Fail("This entry was deleted.");
            const key = `${m.company_id}/${newId(20)}`;
            await store().put(key, bytes, { httpMetadata: { contentType: type } });
            await run("INSERT INTO voice_notes (id, company_id, meeting_id, key, secs, person, created_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING", id, m.company_id, String(form.get("meeting")), key, Math.min(600, Math.max(1, secs)), m.person, Date.now());
            return { key };
          }
          const type = kind(bytes);
          if (!type) throw new Fail("Use a JPG or PNG photo.");
          const key = `${m.company_id}/${newId(20)}`, save = () => store().put(key, bytes, { httpMetadata: { contentType: type } });
          let old: string | null | undefined;
          if (use === "logo") {
            old = (await one<{ k: string | null }>("SELECT logo_key k FROM companies WHERE id = ?", m.company_id))?.k;
            await save();
            await run("UPDATE companies SET logo_key = ? WHERE id = ?", key, m.company_id);
          } else if (use === "exhibition") {
            const v = await one<{ k: string | null }>("SELECT logo_key k FROM exhibitions WHERE id = ? AND company_id = ?", visitor, m.company_id);
            if (!v) throw new Fail("This exhibition was deleted.");
            old = v.k;
            await save();
            await run("UPDATE exhibitions SET logo_key = ? WHERE id = ? AND company_id = ?", key, visitor, m.company_id);
          } else if (use === "front" || use === "back") {
            const c = COLUMN[use], v = await one<{ k: string | null }>(`SELECT ${c} k FROM visitors WHERE id = ? AND company_id = ?`, visitor, m.company_id);
            if (!v) throw new Fail("This entry was deleted.");
            old = v.k;
            await save();
            await run(`UPDATE visitors SET ${c} = ? WHERE id = ? AND company_id = ?`, key, visitor, m.company_id);
          } else throw new Fail("Choose a photo first.");
          if (old && !old.startsWith("/")) await store().delete(old);
          return { key };
        })),
    },
  },
});

// Browser side of the card reader: takes a photo, hands it to the worker and gives back lines and a tidy picture.
import type { Line, Pixels } from "./read";

type Reply = { id?: number; ok?: boolean; offline?: boolean; lines?: Line[]; tidy?: Pixels; progress?: number; ready?: boolean };
let worker: Worker | null = null, next = 1;
const waiting = new Map<number, (r: Reply) => void>();
const watchers = new Set<(p: number) => void>();
export const state = { progress: 0, ready: false };

function ask(pixels?: Pixels): Promise<Reply> {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Reply>) => {
      if (e.data.progress !== undefined) { state.progress = e.data.progress; if (e.data.ready) state.ready = true; watchers.forEach((w) => w(state.progress)); }
      if (e.data.id) { waiting.get(e.data.id)?.(e.data); waiting.delete(e.data.id); }
    };
    // Out of memory or an old browser: let every waiting photo fall back to typing.
    worker.onerror = () => { waiting.forEach((f) => f({ ok: false })); waiting.clear(); worker?.terminate(); worker = null; state.ready = false; };
  }
  const id = next++;
  return new Promise((ok) => { waiting.set(id, ok); worker!.postMessage({ id, pixels }, pixels ? [pixels.data.buffer] : []); });
}
export const watch = (f: (p: number) => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
export const warmUp = () => ask().then((r) => !!r.ok);

async function decode(file: Blob, max: number) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return { c, g };
}
const toBlob = (c: HTMLCanvasElement, type = "image/jpeg") => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), type, 0.82));

export async function squeeze(file: Blob, max: number, type = "image/jpeg") { return toBlob((await decode(file, max)).c, type); }

export type Read = { lines: Line[]; picture: Blob; problem: "" | "offline" | "failed" };
export async function readPhoto(file: Blob): Promise<Read> {
  const { c, g } = await decode(file, 2400);
  const d = g.getImageData(0, 0, c.width, c.height), r = await ask({ data: d.data, width: d.width, height: d.height });
  if (!r.ok || !r.lines?.length || !r.tidy) return { lines: [], picture: await squeeze(file, 1400), problem: r.ok ? "" : r.offline ? "offline" : "failed" };
  // Keep the card straight and cropped, not the table around it.
  const t = document.createElement("canvas");
  t.width = r.tidy.width; t.height = r.tidy.height;
  t.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(r.tidy.data), t.width, t.height), 0, 0);
  return { lines: r.lines, picture: await squeeze(await toBlob(t), 1400), problem: "" };
}

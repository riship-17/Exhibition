import * as ort from "onnxruntime-web/wasm";
import runtime from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { readCard, type Models, type Pixels } from "./read";

const FILES = { runtime, find: "/ocr/find-v5.onnx", read: "/ocr/read-v5.onnx", letters: "/ocr/letters-v5.txt" };
const TOTAL = 27_500_000;
const post = (m: unknown, t: Transferable[] = []) => (self as unknown as Worker).postMessage(m, t);

// Downloaded once, then kept on the phone.
let got = 0;
async function file(url: string): Promise<ArrayBuffer> {
  const box = await caches.open("card-reader-1").catch(() => null);
  const old = await box?.match(url);
  if (old) { const b = await old.arrayBuffer(); got += b.byteLength; return b; }
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error("download");
  const parts: Uint8Array[] = [], rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; post({ progress: Math.min(1, got / TOTAL) }); }
  const all = new Uint8Array(parts.reduce((s, x) => s + x.length, 0));
  let at = 0;
  for (const x of parts) { all.set(x, at); at += x.length; }
  await box?.put(url, new Response(all.slice(), { headers: { "content-type": "application/octet-stream" } })).catch(() => undefined);
  return all.buffer;
}

let ready: Promise<Models> | null = null;
const start = () => (ready ??= (async () => {
  got = 0;
  const [wasm, find, read, letters] = [await file(FILES.runtime), await file(FILES.find), await file(FILES.read), await file(FILES.letters)];
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  const o = { executionProviders: ["wasm"] };
  let chars = new TextDecoder().decode(letters).replace(/\r/g, "").replace(/\n$/, "").split("\n");
  if (!chars[0].trim()) chars = chars.slice(1);
  const m = { ort, det: await ort.InferenceSession.create(new Uint8Array(find), o), rec: await ort.InferenceSession.create(new Uint8Array(read), o), chars };
  post({ progress: 1, ready: true });
  return m;
})().catch((e) => { ready = null; throw e; }));

self.onmessage = async (e: MessageEvent<{ id: number; pixels?: Pixels }>) => {
  const { id, pixels } = e.data;
  try {
    const m = await start();
    if (!pixels) return post({ id, ok: true });
    const r = await readCard(m, pixels);
    post({ id, ok: true, lines: r.lines, tidy: r.tidy }, [r.tidy.data.buffer]);
  } catch (err) {
    post({ id, ok: false, offline: err instanceof Error && (err.message === "download" || err instanceof TypeError) });
  }
};

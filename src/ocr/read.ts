// Finds and reads the lines of text on a card photo. Runs PaddleOCR models with ONNX Runtime, on the phone itself.
import type { InferenceSession, Tensor } from "onnxruntime-web";

export type Line = { text: string; conf: number; x: number; y: number; w: number; h: number };
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
type Ort = { Tensor: typeof Tensor };
export type Models = { ort: Ort; det: InferenceSession; rec: InferenceSession; chars: string[] };
// cx, cy: middle. (ux, uy): direction the text runs. w along it, h across it.
type Box = { cx: number; cy: number; w: number; h: number; ux: number; uy: number };

const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

export function turn(p: Pixels, quarter: number): Pixels {
  if (!quarter) return p;
  const { width: W, height: H } = p;
  const [w, h] = quarter % 2 ? [H, W] : [W, H];
  const src = new Uint32Array(p.data.buffer, p.data.byteOffset, W * H), out = new Uint32Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [a, b] = quarter === 1 ? [H - 1 - y, x] : quarter === 2 ? [W - 1 - x, H - 1 - y] : [y, W - 1 - x];
    out[b * w + a] = src[y * W + x];
  }
  return { data: new Uint8ClampedArray(out.buffer), width: w, height: h };
}

// Averages the source pixels under each target pixel, which keeps small print readable when shrinking.
function shrink(p: Pixels, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h * 3), sx = p.width / w, sy = p.height / h, d = p.data;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.min(p.height, Math.floor((y + 1) * sy)));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.min(p.width, Math.floor((x + 1) * sx)));
      let r = 0, g = 0, b = 0;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const k = (j * p.width + i) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; }
      const n = (y1 - y0) * (x1 - x0), o = (y * w + x) * 3;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n;
    }
  }
  return out;
}

async function detect(m: Models, p: Pixels, side: number): Promise<Box[]> {
  const s = Math.min(side / Math.max(p.width, p.height), 1.6);
  const w = Math.max(32, Math.round((p.width * s) / 32) * 32), h = Math.max(32, Math.round((p.height * s) / 32) * 32);
  const rgb = shrink(p, w, h), n = w * h, input = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) input[c * n + i] = (rgb[i * 3 + 2 - c] / 255 - MEAN[c]) / STD[c];
  const out = await m.det.run({ [m.det.inputNames[0]]: new m.ort.Tensor("float32", input, [1, 3, h, w]) });
  const prob = out[m.det.outputNames[0]].data as Float32Array;
  const seen = new Uint8Array(n), stack = new Int32Array(n), boxes: Box[] = [];
  const kx = p.width / w, ky = p.height / h;
  for (let start = 0; start < n; start++) {
    if (seen[start] || prob[start] <= 0.3) continue;
    let top = 0, count = 0, sum = 0;
    const edge: [number, number][] = [];
    stack[top++] = start; seen[start] = 1;
    while (top) {
      const i = stack[--top], x = i % w, y = (i / w) | 0;
      count++; sum += prob[i];
      let inner = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) { inner = false; continue; }
        const j = Y * w + X;
        if (prob[j] <= 0.3) inner = false;
        else if (!seen[j]) { seen[j] = 1; stack[top++] = j; }
      }
      if (!inner) edge.push([x, y]);
    }
    if (count < 12 || sum / count < 0.55) continue;
    const r = tightest(hull(edge));
    // The model marks the core of each line; grow it back to the full letters.
    const grow = (r.w * r.h * 1.6) / (2 * (r.w + r.h));
    r.w += 2 * grow + 1; r.h += 2 * grow + 1;
    if (r.h < 5) continue;
    const ang = Math.atan2(r.uy * ky, r.ux * kx);
    boxes.push({ cx: (r.cx + 0.5) * kx, cy: (r.cy + 0.5) * ky, w: r.w * Math.hypot(r.ux * kx, r.uy * ky), h: r.h * Math.hypot(r.uy * kx, r.ux * ky), ux: Math.cos(ang), uy: Math.sin(ang) });
  }
  return boxes;
}

function hull(pts: [number, number][]) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const o: [number, number][] = [];
    for (const q of list) {
      while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 0) o.pop();
      o.push(q);
    }
    return o.slice(0, -1);
  };
  const r = [...half(pts), ...half([...pts].reverse())];
  return r.length ? r : pts;
}
function tightest(h: [number, number][]): Box {
  let best: Box | null = null;
  for (let i = 0; i < Math.max(1, h.length); i++) {
    const a = h[i], b = h[(i + 1) % h.length];
    let ux = b[0] - a[0], uy = b[1] - a[1];
    const l = Math.hypot(ux, uy);
    if (l) { ux /= l; uy /= l; } else { ux = 1; uy = 0; }
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, y] of h) { const u = x * ux + y * uy, v = -x * uy + y * ux; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    const w = a1 - a0, hh = b1 - b0;
    if (!best || w * hh < best.w * best.h) { const mu = (a0 + a1) / 2, mv = (b0 + b1) / 2; best = { cx: mu * ux - mv * uy, cy: mu * uy + mv * ux, w, h: hh, ux, uy }; }
  }
  let r = best!;
  // Text runs along the long side, left to right.
  if (r.h > r.w) r = { ...r, w: r.h, h: r.w, ux: -r.uy, uy: r.ux };
  if (r.ux < -0.2 || (Math.abs(r.ux) <= 0.2 && r.uy < 0)) r = { ...r, ux: -r.ux, uy: -r.uy };
  return r;
}

async function recognise(m: Models, p: Pixels, box: Box, loose = 1): Promise<{ text: string; conf: number }> {
  const b = { ...box, w: box.w + box.h * (loose - 1), h: box.h * loose };
  const H = 48, W = Math.max(48, Math.min(2400, Math.round((b.w / b.h) * H / 8) * 8));
  const s = b.h / H, k = Math.max(1, Math.min(4, Math.round(s))), n = W * H, input = new Float32Array(3 * n), d = p.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, bl = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const u = ((x + (i + 0.5) / k) / W - 0.5) * b.w, v = ((y + (j + 0.5) / k) / H - 0.5) * b.h;
      const X = Math.max(0, Math.min(p.width - 1.001, b.cx + u * b.ux - v * b.uy - 0.5)), Y = Math.max(0, Math.min(p.height - 1.001, b.cy + u * b.uy + v * b.ux - 0.5));
      const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, q = (y0 * p.width + x0) * 4, q2 = q + p.width * 4;
      const a0 = (1 - fx) * (1 - fy), a1 = fx * (1 - fy), a2 = (1 - fx) * fy, a3 = fx * fy;
      r += d[q] * a0 + d[q + 4] * a1 + d[q2] * a2 + d[q2 + 4] * a3;
      g += d[q + 1] * a0 + d[q + 5] * a1 + d[q2 + 1] * a2 + d[q2 + 5] * a3;
      bl += d[q + 2] * a0 + d[q + 6] * a1 + d[q2 + 2] * a2 + d[q2 + 6] * a3;
    }
    const o = y * W + x, z = 127.5 * k * k;
    input[o] = bl / z - 1; input[n + o] = g / z - 1; input[2 * n + o] = r / z - 1;
  }
  const out = (await m.rec.run({ [m.rec.inputNames[0]]: new m.ort.Tensor("float32", input, [1, 3, H, W]) }))[m.rec.outputNames[0]];
  const [, T, C] = out.dims, v = out.data as Float32Array;
  let text = "", sum = 0, cnt = 0, prev = 0;
  for (let t = 0; t < T; t++) {
    let bi = 0, bv = -Infinity;
    for (let c = 0, o = t * C; c < C; c++) if (v[o + c] > bv) { bv = v[o + c]; bi = c; }
    if (bi && bi !== prev) { text += bi <= m.chars.length ? m.chars[bi - 1] : " "; sum += bv; cnt++; }
    prev = bi;
  }
  return { text: text.replace(/\s+/g, " ").trim(), conf: cnt ? sum / cnt : 0 };
}

// The part of the photo that holds the text, with a margin of a few letter heights.
export function cut(p: Pixels, bs: { cx: number; cy: number; w: number; h: number; ux: number; uy: number }[], margin: number): Pixels | null {
  if (!bs.length) return null;
  let x0 = p.width, y0 = p.height, x1 = 0, y1 = 0, tall = 0;
  for (const b of bs) {
    const ex = (Math.abs(b.ux) * b.w + Math.abs(b.uy) * b.h) / 2, ey = (Math.abs(b.uy) * b.w + Math.abs(b.ux) * b.h) / 2;
    x0 = Math.min(x0, b.cx - ex); x1 = Math.max(x1, b.cx + ex); y0 = Math.min(y0, b.cy - ey); y1 = Math.max(y1, b.cy + ey); tall = Math.max(tall, b.h);
  }
  const m = tall * margin;
  x0 = Math.max(0, Math.floor(x0 - m)); y0 = Math.max(0, Math.floor(y0 - m)); x1 = Math.min(p.width, Math.ceil(x1 + m)); y1 = Math.min(p.height, Math.ceil(y1 + m));
  const w = x1 - x0, h = y1 - y0;
  if (w < 40 || h < 40) return null;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) out.set(p.data.subarray(((y0 + y) * p.width + x0) * 4, ((y0 + y) * p.width + x1) * 4), y * w * 4);
  return { data: out, width: w, height: h };
}

export async function readCard(m: Models, photo: Pixels, side = 960): Promise<{ lines: Line[]; photo: Pixels; quarter: number; tidy: Pixels }> {
  let p = photo, quarter = 0;
  let boxes = await detect(m, p, side);
  // If the card fills only part of the photo, cut it out and look again closer up.
  if (boxes.length) {
    const near = cut(p, boxes, 1.6);
    if (near && near.width * near.height < p.width * p.height * 0.62) { p = photo = near; boxes = await detect(m, p, side); }
  }
  // Judge which way up the card is from its longest lines.
  const sample = async (q: Pixels, bs: Box[]) => {
    const pick = [...bs].sort((a, b) => b.w / b.h - a.w / a.h).slice(0, 4);
    let c = 0;
    for (const b of pick) { const r = await recognise(m, q, b); c += r.conf * Math.min(1, r.text.length / 4); }
    return pick.length ? c / pick.length : 0;
  };
  if (boxes.length) {
    const tall = boxes.filter((b) => Math.abs(b.uy) > 0.7).length > boxes.length / 2;
    const first = tall ? 1 : 0;
    if (first) { p = turn(photo, 1); boxes = await detect(m, p, side); quarter = 1; }
    const score = await sample(p, boxes);
    if (score < 0.86) {
      const p2 = turn(photo, first + 2), b2 = await detect(m, p2, side);
      if ((await sample(p2, b2)) > score + 0.03) { p = p2; boxes = b2; quarter = first + 2; }
    }
  }
  const lines: Line[] = [];
  for (const b of boxes) {
    let r = await recognise(m, p, b);
    // Numbers and addresses must be exact, so they are read twice with different framing.
    if (r.text.replace(/\D/g, "").length > 6 || /[@©]|www|\.(com|in|net|org)\b/i.test(r.text)) {
      const again = await recognise(m, p, b, 1.16), key = (t: string) => t.toLowerCase().replace(/[^a-z0-9@]/g, "");
      const differ = key(again.text) !== key(r.text);
      if (again.conf > r.conf) r = again;
      if (differ) r = { text: r.text, conf: Math.min(r.conf, 0.86) };
    }
    if (r.text && r.conf > 0.45) lines.push({ ...r, x: b.cx - (b.w / 2) * b.ux, y: b.cy, w: b.w, h: b.h });
  }
  lines.sort((a, b) => a.y - b.y || a.x - b.x);
  return { lines, photo: p, quarter, tidy: cut(p, boxes, 1.4) ?? p };
}

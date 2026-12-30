const TZ = "Asia/Kolkata";
export const time = (ms: number) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(ms);
export const day = (ms: number) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short" }).format(ms);
export const dayKey = (ms: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
export const when = (ms: number, now: number) => (dayKey(ms) === dayKey(now) ? time(ms) : day(ms));

// "2027-01-22" as "22 Jan"
export const shortDate = (d: string) => (d ? new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(`${d}T00:00:00Z`)) : "");
// "21 to 25 Jan 2027", "30 Jan to 2 Feb 2027"
export function span(a: string, b: string): string {
  if (!a) return "";
  const y = b.slice(0, 4), last = `${shortDate(b)} ${y}`;
  if (a === b) return last;
  if (a.slice(0, 7) === b.slice(0, 7)) return `${Number(a.slice(8))} to ${last}`;
  return `${shortDate(a)}${a.slice(0, 4) === y ? "" : ` ${a.slice(0, 4)}`} to ${last}`;
}
export const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

// Indian mobile by default; "+" keeps any other country code.
export function cleanPhone(raw: string): string | null {
  const plus = raw.trim().startsWith("+");
  let d = raw.replace(/\D/g, "");
  if (!plus) {
    if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    if (d.length === 10) d = `91${d}`;
  }
  if (d.startsWith("91") && !/^91[6-9]\d{9}$/.test(d)) return null;
  return d.length >= 9 && d.length <= 15 ? `+${d}` : null;
}
export const showPhone = (p: string) => (/^\+91\d{10}$/.test(p) ? `+91 ${p.slice(3, 8)} ${p.slice(8)}` : p);
export const wa = (p: string, text = "") =>
  `https://wa.me/${p.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export function safeUrl(u: string): string {
  const s = u.trim();
  if (!s) return "";
  try {
    const x = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return ["http:", "https:"].includes(x.protocol) && x.hostname.includes(".") ? x.toString().replace(/\/$/, "") : "";
  } catch {
    return "";
  }
}

// GSTIN carries a check digit, so typing mistakes can be caught. This does not prove who owns it.
export function gstinOk(g: string): boolean {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) return false;
  const cs = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const p = cs.indexOf(g[i]) * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return cs[(36 - (sum % 36)) % 36] === g[14];
}

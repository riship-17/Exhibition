// Keeps the pages of the portal openable when the hall has no signal. Entries themselves wait in the page's own storage.
const BOX = "portal-pages-2", PAGES = ["/app", "/app/add", "/app/visitors", "/app/due"];
const ASSET = /\/assets\/[\w.$-]+\.(?:js|css|woff2)/g;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("portal-pages-") && x !== BOX).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
// Fetches the main pages, and what they need, for the exhibition that is open now.
async function fresh() {
  const c = await caches.open(BOX);
  for (const p of PAGES) {
    const r = await fetch(p);
    if (!r.ok || r.redirected) return;
    await c.put(p, r.clone());
    for (const a of new Set((await r.text()).match(ASSET) ?? [])) if (!(await c.match(a))) { const f = await fetch(a); if (f.ok) await c.put(a, f); }
  }
}
self.addEventListener("message", (e) => {
  if (e.data === "forget") e.waitUntil(caches.delete(BOX));
  if (e.data === "fresh") e.waitUntil(fresh().catch(() => undefined));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/assets/") && !u.pathname.endsWith(".wasm")) {
    e.respondWith(caches.open(BOX).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  } else if (e.request.mode === "navigate" && u.pathname.startsWith("/app")) {
    e.respondWith((async () => {
      const c = await caches.open(BOX);
      try {
        const r = await fetch(e.request);
        if (r.ok && !r.redirected) c.put(u.pathname, r.clone());
        return r;
      } catch {
        return (await c.match(u.pathname)) || (await c.match("/app/add")) || (await c.match("/app")) || Response.error();
      }
    })());
  }
});

import { createFileRoute } from "@tanstack/react-router";
import { me, store } from "../lib/core.server";

// Recordings open only for the company that made them. iPhones ask for sound in pieces, so ranges are answered here.
export const Route = createFileRoute("/voice/$")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const key = params._splat ?? "", no = new Response("Not found", { status: 404 });
        if (!/^[a-z0-9]{14}\/[a-z0-9]{20}$/.test(key)) return no;
        const m = await me();
        if (!m || key.split("/")[0] !== m.company_id) return no;
        const o = await store().get(key);
        if (!o || !o.httpMetadata?.contentType?.startsWith("audio/")) return no;
        const b = await new Response(o.body as ReadableStream).arrayBuffer(), n = b.byteLength;
        const h = { "content-type": o.httpMetadata.contentType, "accept-ranges": "bytes", "cache-control": "private, max-age=31536000, immutable" };
        const r = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
        if (!r || (!r[1] && !r[2])) return new Response(b, { headers: h });
        const from = r[1] ? Number(r[1]) : Math.max(0, n - Number(r[2])), to = r[1] && r[2] ? Math.min(Number(r[2]), n - 1) : n - 1;
        if (from > to || from >= n) return new Response(null, { status: 416, headers: { "content-range": `bytes */${n}` } });
        return new Response(b.slice(from, to + 1), { status: 206, headers: { ...h, "content-range": `bytes ${from}-${to}/${n}` } });
      },
    },
  },
});

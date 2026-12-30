import { createFileRoute } from "@tanstack/react-router";
import { me, store } from "../../lib/core.server";

// Cards carry private numbers, so a picture opens only for people signed in to the company that owns it.
export const Route = createFileRoute("/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const key = params._splat ?? "", no = new Response("Not found", { status: 404 });
        if (!/^[a-z0-9]{14}\/[a-z0-9]{20}$/.test(key)) return no;
        const m = await me();
        if (!m || key.split("/")[0] !== m.company_id) return no;
        const o = await store().get(key);
        if (!o) return no;
        return new Response(o.body as ReadableStream, { headers: { "content-type": o.httpMetadata?.contentType ?? "image/jpeg", "cache-control": "private, max-age=31536000, immutable" } });
      },
    },
  },
});

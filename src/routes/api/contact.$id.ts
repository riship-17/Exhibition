import { createFileRoute } from "@tanstack/react-router";
import { list, me, one } from "../../lib/core.server";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
export const Route = createFileRoute("/api/contact/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const m = await me();
        const v = m && (await one<Record<string, string>>("SELECT name, role, firm, phones, email, website, address, city FROM visitors WHERE id = ? AND company_id = ?", params.id, m.company_id));
        if (!v) return new Response("Not found", { status: 404 });
        const n = v.name || v.firm;
        const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:;${esc(n)};;;`, `FN:${esc(n)}`, v.firm && `ORG:${esc(v.firm)}`, v.role && `TITLE:${esc(v.role)}`,
          ...list(v.phones).map((p) => `TEL;TYPE=CELL:${p.replace(/[^\d+]/g, "")}`), v.email && `EMAIL:${esc(v.email)}`,
          (v.address || v.city) && `ADR;TYPE=WORK:;;${esc(v.address)};${esc(v.city)};;;`, v.website && `URL:${esc(v.website)}`, `NOTE:${esc(`Met at ${m.ex_name || "the exhibition"}`)}`, "END:VCARD"].filter(Boolean);
        return new Response(`${lines.join("\r\n")}\r\n`, { headers: { "content-type": "text/vcard; charset=utf-8", "content-disposition": 'attachment; filename="contact.vcf"', "cache-control": "no-store" } });
      },
    },
  },
});

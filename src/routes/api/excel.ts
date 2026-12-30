import { createFileRoute } from "@tanstack/react-router";
import { loadVisitors } from "../../lib/visitors.server";
import { within } from "../../lib/within";
import { me } from "../../lib/core.server";
import { dayKey, time } from "../../lib/format";
import { xlsx } from "../../lib/xlsx";

const HEAT: Record<string, string> = { hot: "Hot", warm: "Warm", cold: "Cold" };
export const Route = createFileRoute("/api/excel")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const m = await me();
        if (!m) return new Response("Sign in first", { status: 401 });
        const ex = new URL(request.url).searchParams.get("ex") ?? "", all = await loadVisitors(m.company_id), some = ex ? within(all, ex) : all;
        const rows = some.flatMap((v) => (v.meetings.length ? v.meetings : [null]).map((x) => [
          x ? dayKey(x.at) : "", x ? time(x.at) : "", v.name, v.firm, v.role, v.phones[0] ?? "", v.phones.slice(1).join(", "), v.email, v.city, x?.people.join(", ") ?? "",
          x?.reasons.join(", ") ?? "", x?.products.join(", ") ?? "", x?.note ?? "", x?.voice.length ? String(x.voice.length) : "", HEAT[v.heat] ?? "", v.follow, x?.show ?? "", v.website, v.address, v.gstin,
        ]));
        const file = xlsx("Visitors", [["Date", 12], ["Time", 10], ["Name", 24], ["Company", 30], ["Role", 20], ["Mobile", 17], ["Other numbers", 20], ["Email", 30], ["City", 16], ["Met by", 18], ["Why they came", 26], ["Products", 26], ["Note", 44], ["Voice notes", 12], ["Interest", 10], ["Follow up on", 13], ["Exhibition", 24], ["Website", 26], ["Address", 40], ["GSTIN", 19]], rows);
        const show = ex ? some[0]?.meetings[0]?.show ?? "" : "";
        const name = `${m.company} ${show}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "visitors";
        return new Response(file as unknown as BodyInit, { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="${name}-visitors.xlsx"`, "cache-control": "no-store" } });
      },
    },
  },
});

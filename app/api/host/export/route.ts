import { isHost } from "@/lib/server/host";
import { buildExport } from "@/lib/server/exportData";

// Downloads need the host session cookie, which a plain link carries.
export async function GET(req: Request) {
  if (!isHost(req)) return Response.json({ error: "Enter the host PIN." }, { status: 401 });
  const kind = new URL(req.url).searchParams.get("kind") ?? "json";
  const out = await buildExport(["results", "standings", "players"].includes(kind) ? kind : "json");
  return new Response(out.body, {
    headers: {
      "content-type": `${out.type}; charset=utf-8`,
      "content-disposition": `attachment; filename="holiday-games-${kind === "json" ? "everything" : kind}.${out.ext}"`,
      "cache-control": "no-store",
    },
  });
}

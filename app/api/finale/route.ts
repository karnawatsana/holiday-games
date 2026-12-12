import { playerFromRequest } from "@/lib/server/auth";
import { loadFinale, phoneView, playerTeam } from "@/lib/server/finale";

export async function GET(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return Response.json({ error: "not_joined" }, { status: 401 });
  return Response.json({ finale: phoneView(await loadFinale(), await playerTeam(p)) });
}

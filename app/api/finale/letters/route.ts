import { admin } from "@/lib/supabase/admin";
import { playerFromRequest } from "@/lib/server/auth";
import { loadFinale, phoneView, playerTeam } from "@/lib/server/finale";
import { tooMany } from "@/lib/server/rateLimit";
import { cleanLetters } from "@/lib/finale";
import { touchEvent } from "@/lib/server/vote";

const err = (error: string, status: number) => Response.json({ error }, { status });

// The team's six letter slots. Any teammate can fill them; the latest save wins.
export async function POST(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return err("not_joined", 401);
  if (tooMany(`letters:${p.id}`, 30)) return err("Slow down a little.", 429);
  const body = await req.json().catch(() => null);
  const team = await playerTeam(p);
  if (!team) return err("You can play once you are on a team.", 403);
  const f = await loadFinale();
  if (f.status === "idle" || f.status === "done") return err("The finale is not running.", 409);
  const letters = cleanLetters(body?.letters, f.riddles.length);
  await admin().from("finale_teams").upsert({ team_id: team, letters }, { onConflict: "team_id" });
  await touchEvent();
  return Response.json({ finale: phoneView(await loadFinale(), team) });
}

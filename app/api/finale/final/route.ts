import { admin } from "@/lib/supabase/admin";
import { playerFromRequest } from "@/lib/server/auth";
import { loadFinale, phoneView, playerTeam } from "@/lib/server/finale";
import { tooMany } from "@/lib/server/rateLimit";
import { FINAL_LOCK_MS, finalWord, isFinalWord, lettersFilled } from "@/lib/finale";
import { touchEvent } from "@/lib/server/vote";

const err = (error: string, status: number, extra: Record<string, unknown> = {}) => Response.json({ error, ...extra }, { status });

// The team's final word. Right: it locks in with the finish time. Wrong: 30 seconds out.
export async function POST(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return err("not_joined", 401);
  if (tooMany(`final:${p.id}`, 8)) return err("Slow down a little.", 429);
  const body = await req.json().catch(() => null);
  if (!body || typeof body.word !== "string" || body.word.length > 60) return err("Type a word.", 400);
  const team = await playerTeam(p);
  if (!team) return err("You can play once you are on a team.", 403);

  const f = await loadFinale();
  if (f.status === "idle") return err("The finale has not started yet.", 409);
  if (f.status === "paused") return err("The host has paused the finale.", 409);
  if (f.status === "done") return err("The finale is over.", 409);
  const mine = f.ft.find((x) => x.team_id === team);
  if (mine?.finished_at) return Response.json({ correct: true, finale: phoneView(f, team) }); // already locked in
  if (mine?.final_locked_until && new Date(mine.final_locked_until).getTime() > f.now) {
    return err("Wait for the timer, then try again.", 429, { finale: phoneView(f, team) });
  }
  // No blind guessing: the word board must be full, or the host must have released the clue.
  const slots = f.riddles.length;
  if (!f.clueReleased && lettersFilled(mine?.letters ?? "") < slots) return err("Fill in all the letters first.", 409);

  const db = admin();
  const correct = isFinalWord(body.word, finalWord(f.riddles));
  if (correct) {
    const rank = f.ft.filter((x) => x.finished_at).length + 1;
    await db.from("finale_teams").upsert(
      { team_id: team, finished_at: new Date().toISOString(), finish_rank: rank, final_locked_until: null },
      { onConflict: "team_id" },
    );
  } else {
    await db.from("finale_teams").upsert(
      { team_id: team, final_locked_until: new Date(Date.now() + FINAL_LOCK_MS).toISOString() },
      { onConflict: "team_id" },
    );
  }
  await touchEvent();
  return Response.json({ correct, finale: phoneView(await loadFinale(), team) });
}

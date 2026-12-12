import { admin } from "@/lib/supabase/admin";
import { playerFromRequest } from "@/lib/server/auth";
import { loadFinale, phoneView, playerTeam } from "@/lib/server/finale";
import { tooMany } from "@/lib/server/rateLimit";
import { afterMiss, isCorrect } from "@/lib/finale";
import { touchEvent } from "@/lib/server/vote";

const err = (error: string, status: number, extra: Record<string, unknown> = {}) => Response.json({ error, ...extra }, { status });
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);

// A team's answer to one riddle. The answers never leave the server: the reply
// says only right or wrong, plus the team's own updated view.
export async function POST(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return err("not_joined", 401);
  if (tooMany(`answer:${p.id}`)) return err("Slow down a little.", 429);
  const body = await req.json().catch(() => null);
  if (!body || !uuid(body.riddleId) || typeof body.answer !== "string" || body.answer.length > 200) return err("Type an answer.", 400);
  const team = await playerTeam(p);
  if (!team) return err("You can play once you are on a team.", 403);

  const f = await loadFinale();
  if (f.status === "idle") return err("The finale has not started yet.", 409);
  if (f.status === "paused") return err("The host has paused the finale.", 409);
  if (f.status === "done") return err("The finale is over.", 409);
  const riddle = f.riddles.find((r) => r.id === body.riddleId);
  if (!riddle) return err("Unknown riddle.", 404);

  const prog = f.prog.find((x) => x.team_id === team && x.riddle_id === riddle.id);
  if (prog?.solved_at) return Response.json({ correct: true, finale: phoneView(f, team) }); // already solved: nothing to do
  const lock = prog?.locked_until ? new Date(prog.locked_until).getTime() : 0;
  if (lock > f.now) return err("Wait a moment, then try again.", 429, { finale: phoneView(f, team) });

  const db = admin();
  const correct = isCorrect(body.answer, riddle.answers);
  if (correct) {
    await db.from("riddle_progress").upsert(
      { team_id: team, riddle_id: riddle.id, solved_at: new Date().toISOString(), misses: 0, locked_until: null },
      { onConflict: "team_id,riddle_id" },
    );
  } else {
    const next = afterMiss(prog?.misses ?? 0, Date.now());
    await db.from("riddle_progress").upsert(
      { team_id: team, riddle_id: riddle.id, misses: next.misses, locked_until: next.lockedUntil ? new Date(next.lockedUntil).toISOString() : null },
      { onConflict: "team_id,riddle_id" },
    );
  }
  await touchEvent();
  return Response.json({ correct, finale: phoneView(await loadFinale(), team) });
}

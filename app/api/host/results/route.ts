import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { activeTeams, hostGames, persistGame } from "@/lib/server/results";
import { SCORING, type ScoringType } from "@/lib/scoring";

const bad = (error: string, status = 400) => Response.json({ error }, { status });

// Save every team's result for one game in a single step, or undo the last save.
export async function POST(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  const a = await req.json().catch(() => null);
  if (!a) return bad("Unknown action.");
  const db = admin();

  if (a.undo) {
    const { data: last } = await db.from("audit_log").select("*").eq("action", "results").order("id", { ascending: false }).limit(1).maybeSingle();
    if (!last) return bad("Nothing to undo.");
    const u = last.undo as { gameId: string; rows: Record<string, unknown>[]; config: unknown };
    await db.from("results").delete().eq("game_id", u.gameId);
    if (u.rows.length) await db.from("results").insert(u.rows);
    await db.from("games").update({ config: u.config }).eq("id", u.gameId);
    await db.from("audit_log").delete().eq("id", last.id);
    await persistGame(u.gameId);
    return Response.json(await hostGames());
  }

  const { data: game } = await db.from("games").select("id,scoring_type,config").eq("id", a.gameId).single();
  if (!game) return bad("Unknown game.");
  const teams = await activeTeams();
  const entries: { teamId: string; raw: Record<string, unknown>; overridePoints?: unknown }[] = Array.isArray(a.entries) ? a.entries : [];
  const allowed = new Set([...SCORING[game.scoring_type as ScoringType].fields.map((f) => f.key), "place"]);

  const clean = [];
  for (const e of entries) {
    if (!teams.some((t) => t.id === e.teamId)) return bad("Unknown team.");
    const raw: Record<string, number | boolean> = {};
    for (const [k, v] of Object.entries(e.raw ?? {})) {
      if (!allowed.has(k)) continue;
      if (typeof v === "boolean") raw[k] = v;
      else if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1_000_000) raw[k] = v;
      else if (v !== null && v !== undefined && v !== "") return bad("Results must be numbers.");
    }
    const o = e.overridePoints;
    if (o !== null && o !== undefined && (typeof o !== "number" || !Number.isFinite(o) || o < 0 || o > 1000)) return bad("Override points must be a number.");
    if (!Object.keys(raw).length && (o === null || o === undefined)) continue; // nothing typed for this team
    clean.push({ game_id: game.id, team_id: e.teamId, raw, override_points: o ?? null });
  }

  // Remember the previous state so "Undo last change" can put it back.
  const { data: before } = await db.from("results").select("*").eq("game_id", game.id);
  await db.from("audit_log").insert({ action: "results", undo: { gameId: game.id, rows: before ?? [], config: game.config ?? {} } });

  const mode = a.rankMode === "order" ? "order" : "values";
  await db.from("games").update({ config: { ...(game.config ?? {}), rankMode: mode } }).eq("id", game.id);
  // Replace the game's rows with exactly what was sent (setting, not adding).
  await db.from("results").delete().eq("game_id", game.id);
  if (clean.length) await db.from("results").insert(clean);
  await persistGame(game.id);
  return Response.json(await hostGames());
}

import "server-only";
import { admin } from "@/lib/supabase/admin";
import { computeStandings, type ResultRow, type StandingGame, type StandingTeam } from "@/lib/standings";
import { scoreGame } from "@/lib/scoring";
import type { GameRow, HostGamesState } from "@/lib/types";
import type { TeamColorKey } from "@/lib/config";

/** The teams in play (all four, or the three chosen colors). */
export async function activeTeams(): Promise<StandingTeam[]> {
  const db = admin();
  const [{ data: ev }, { data: teams }] = await Promise.all([
    db.from("event").select("team_count,active_colors").eq("id", 1).single(),
    db.from("teams").select("id,name,color,position").order("position"),
  ]);
  const active = ev?.team_count === 3 ? (ev.active_colors as string[]) : null;
  return (teams ?? [])
    .filter((t) => !active || active.includes(t.color))
    .map((t) => ({ id: t.id, name: t.name, color: t.color as TeamColorKey, position: t.position }));
}

export async function loadStandings() {
  const db = admin();
  const [teams, { data: games }, { data: results }] = await Promise.all([
    activeTeams(),
    db.from("games").select("id,position,name,scoring_type,multiplier,config").order("position"),
    db.from("results").select("game_id,team_id,raw,override_points"),
  ]);
  return computeStandings(teams, (games ?? []) as StandingGame[], (results ?? []) as ResultRow[]);
}

/** Saves the computed rank and points on each result row, so exports are complete. */
export async function persistGame(gameId: string) {
  const db = admin();
  const [teams, { data: game }, { data: rows }] = await Promise.all([
    activeTeams(),
    db.from("games").select("scoring_type,multiplier,config").eq("id", gameId).single(),
    db.from("results").select("*").eq("game_id", gameId),
  ]);
  if (!game) return;
  const { rows: scored } = scoreGame(
    game,
    teams.map((t) => {
      const r = (rows ?? []).find((x) => x.team_id === t.id);
      return { teamId: t.id, raw: r?.raw ?? {}, overridePoints: r?.override_points ?? null };
    }),
  );
  // One update per team, all at once: this runs for every game in a rehearsal.
  await Promise.all(
    scored
      .filter((s) => (rows ?? []).some((x) => x.team_id === s.teamId))
      .map((s) => db.from("results").update({ rank: s.rank, points: s.basePoints }).eq("game_id", gameId).eq("team_id", s.teamId)),
  );
}

export const toGameRow = (g: Record<string, unknown>): GameRow => ({
  id: g.id as string,
  position: g.position as number,
  name: g.name as string,
  rules: (g.rules as string) ?? "",
  prepare: (g.prepare as string) ?? "",
  scoringType: g.scoring_type as GameRow["scoringType"],
  multiplier: (g.multiplier as number) ?? 1,
  timerSeconds: (g.timer_seconds as number) ?? null,
  isFinale: !!g.is_finale,
  showToPlayers: !!g.show_to_players,
  status: g.status as GameRow["status"],
  config: (g.config as GameRow["config"]) ?? {},
});

export async function hostGames(): Promise<HostGamesState> {
  const db = admin();
  const [{ data: games }, { data: results }, { data: undo }] = await Promise.all([
    db.from("games").select("*").order("position"),
    db.from("results").select("game_id,team_id,raw,override_points"),
    db.from("audit_log").select("id").eq("action", "results").limit(1),
  ]);
  return {
    games: (games ?? []).map(toGameRow),
    results: (results ?? []).map((r) => ({ gameId: r.game_id, teamId: r.team_id, raw: r.raw ?? {}, overridePoints: r.override_points ?? null })),
    canUndo: (undo ?? []).length > 0,
  };
}

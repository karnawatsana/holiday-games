import { scoreGame, type GameConfig, type Raw, type ScoringType } from "./scoring.ts";
import type { TeamColorKey } from "./config.ts";

export type StandingTeam = { id: string; name: string; color: TeamColorKey; position: number };
export type StandingGame = { id: string; position: number; name: string; scoring_type: ScoringType; multiplier: number; config: GameConfig | null };
export type ResultRow = { game_id: string; team_id: string; raw: Raw; override_points: number | null };

export type Standings = {
  games: { id: string; name: string; complete: boolean; entered: number; teams: number }[];
  teams: {
    id: string;
    name: string;
    color: TeamColorKey;
    total: number;
    rank: number;
    breakdown: { gameId: string; name: string; rank: number | null; points: number | null; label: string | null }[];
  }[];
};

/** Totals and ranking across all games. Only finished games (every team entered) count. */
export function computeStandings(teams: StandingTeam[], games: StandingGame[], results: ResultRow[]): Standings {
  const sortedGames = [...games].sort((a, b) => a.position - b.position);
  const per = new Map<string, Map<string, { rank: number | null; points: number | null; label: string | null }>>();
  const gameInfo: Standings["games"] = [];

  for (const g of sortedGames) {
    const entries = teams.map((t) => {
      const r = results.find((x) => x.game_id === g.id && x.team_id === t.id);
      return { teamId: t.id, raw: r?.raw ?? {}, overridePoints: r?.override_points ?? null };
    });
    const { complete, rows } = scoreGame(g, entries);
    per.set(g.id, new Map(rows.map((r) => [r.teamId, r])));
    gameInfo.push({
      id: g.id,
      name: g.name,
      complete,
      entered: results.filter((x) => x.game_id === g.id && teams.some((t) => t.id === x.team_id)).length,
      teams: teams.length,
    });
  }

  const rows = teams.map((t) => {
    const breakdown = sortedGames.map((g) => {
      const r = per.get(g.id)?.get(t.id);
      return { gameId: g.id, name: g.name, rank: r?.rank ?? null, points: r?.points ?? null, label: r?.label ?? null };
    });
    return { id: t.id, name: t.name, color: t.color, position: t.position, total: breakdown.reduce((s, b) => s + (b.points ?? 0), 0), breakdown };
  });
  rows.sort((a, b) => b.total - a.total || a.position - b.position);
  return {
    games: gameInfo,
    teams: rows.map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      total: r.total,
      rank: 1 + rows.filter((o) => o.total > r.total).length, // ties share the better rank
      breakdown: r.breakdown,
    })),
  };
}

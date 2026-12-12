import "server-only";
import { admin } from "@/lib/supabase/admin";
import { EVENT } from "@/lib/config";
import { activeTeams, loadStandings } from "./results";

// A cell that starts with = + - @ can run as a formula in Excel. Defuse it.
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";

export async function buildExport(kind: string) {
  const db = admin();
  const [standings, teams, { data: players }, { data: games }, { data: results }, { data: rounds }, { data: votes }, { data: ft }, { data: prog }] = await Promise.all([
    loadStandings(),
    activeTeams(),
    db.from("players").select("*").eq("is_fake", false).order("name"),
    db.from("games").select("id,position,name,scoring_type,multiplier,is_finale").order("position"),
    db.from("results").select("*"),
    db.from("vote_rounds").select("*"),
    db.from("votes").select("*"),
    db.from("finale_teams").select("*"),
    db.from("riddle_progress").select("*"),
  ]);
  const teamName = (id: string | null) => teams.find((t) => t.id === id)?.name ?? "Unassigned";
  const playerName = (id: string | null) => (players ?? []).find((p) => p.id === id)?.name ?? "";
  const gameName = (id: string) => (games ?? []).find((g) => g.id === id)?.name ?? "";

  if (kind === "standings") {
    const head = ["Place", "Team", "Total points", ...standings.games.map((g) => g.name)];
    const rows = standings.teams.map((t) => [t.rank, t.name, t.total, ...standings.games.map((g) => t.breakdown.find((b) => b.gameId === g.id)?.points ?? "")]);
    return { body: csv([head, ...rows]), type: "text/csv", ext: "csv" };
  }
  if (kind === "players") {
    return {
      body: csv([["Name", "Team", "Captain", "Joined"], ...(players ?? []).map((p) => [p.name, teamName(p.team_id), p.is_captain ? "yes" : "", p.joined_at ? "yes" : "no"])]),
      type: "text/csv",
      ext: "csv",
    };
  }
  if (kind === "results") {
    const rows: unknown[][] = [["Game", "Team", "Result", "Rank", "Points"]];
    for (const t of standings.teams) for (const b of t.breakdown) rows.push([b.name, t.name, b.label ?? "", b.rank ?? "", b.points ?? ""]);
    return { body: csv(rows), type: "text/csv", ext: "csv" };
  }
  // everything, as JSON
  const json = {
    exportedAt: new Date().toISOString(),
    event: { name: EVENT.name, date: EVENT.dateLabel, venue: EVENT.venue },
    standings: standings.teams.map((t) => ({ place: t.rank, team: t.name, total: t.total, games: t.breakdown })),
    games: (games ?? []).map((g) => ({ order: g.position, name: g.name, scoring: g.scoring_type, multiplier: g.multiplier, finale: g.is_finale })),
    results: (results ?? []).map((r) => ({ game: gameName(r.game_id), team: teamName(r.team_id), raw: r.raw, rank: r.rank, points: r.points, override: r.override_points })),
    teams: teams.map((t) => ({ name: t.name, color: t.color, players: (players ?? []).filter((p) => p.team_id === t.id).map((p) => ({ name: p.name, captain: !!p.is_captain })) })),
    unassigned: (players ?? []).filter((p) => !p.team_id || !teams.some((t) => t.id === p.team_id)).map((p) => p.name),
    naughtyOrNice: (rounds ?? []).map((r) => ({
      drinkingTeam: teamName(r.drinking_team_id),
      lemon: r.status === "revealed" ? playerName(r.lemon_player_id) : null,
      status: r.status,
      guesses: (votes ?? []).filter((v) => v.round_id === r.id).map((v) => ({ team: teamName(v.guessing_team_id), chose: playerName(v.chosen_player_id) })),
    })),
    finale: teams.map((t) => ({
      team: t.name,
      riddlesSolved: (prog ?? []).filter((p) => p.team_id === t.id && p.solved_at).length,
      finishedAt: (ft ?? []).find((f) => f.team_id === t.id)?.finished_at ?? null,
      finishRank: (ft ?? []).find((f) => f.team_id === t.id)?.finish_rank ?? null,
    })),
  };
  return { body: JSON.stringify(json, null, 2), type: "application/json", ext: "json" };
}

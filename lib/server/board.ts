import "server-only";
import { votePublic } from "./vote";
import { lettersFilled } from "@/lib/finale";
import { admin } from "@/lib/supabase/admin";
import { activeTeams, loadStandings } from "./results";
import type { BoardState } from "@/lib/types";

/** A banner stays on the big screen this long after the host sends it. */
export const BANNER_SECONDS = 30;

/** Everything the big screen shows. Display information only: no answers or letters. */
export async function loadBoard(): Promise<BoardState> {
  const db = admin();
  const [{ data: ev }, { data: games }, { data: ann }, { data: players }, standings, teams] = await Promise.all([
    db.from("event").select("*").eq("id", 1).single(),
    db.from("games").select("id,name,position,status,is_finale,show_to_players,scoring_type").order("position"),
    db.from("announcements").select("id,message,created_at").order("created_at", { ascending: false }).limit(1),
    db.from("players").select("joined_at").eq("is_fake", false),
    loadStandings(),
    activeTeams(),
  ]);

  const now = Date.now();
  // A game the host has hidden stays hidden on the big screen too.
  const live = (games ?? []).find((g) => g.id === ev?.current_game_id) ?? null;
  const current = live?.show_to_players ? live : null;
  const upcoming = (games ?? []).filter((g) => g.status === "upcoming" && g.id !== live?.id);
  const next = upcoming.find((g) => g.show_to_players) ?? null;
  const latest = ann?.[0];
  const fresh = latest && now - new Date(latest.created_at).getTime() < BANNER_SECONDS * 1000;

  const timer =
    current && (ev?.timer_ends_at || ev?.timer_paused_ms != null)
      ? { endsAt: ev.timer_ends_at ? new Date(ev.timer_ends_at).getTime() : null, pausedMs: (ev.timer_paused_ms as number | null) ?? null }
      : null;

  let finale: BoardState["finale"] = null;
  const showFinale = ev?.finale_status && ev.finale_status !== "idle";
  if (showFinale || current?.is_finale) {
    const [{ count }, { data: prog }, { data: ft }] = await Promise.all([
      db.from("riddles").select("*", { count: "exact", head: true }),
      db.from("riddle_progress").select("team_id,solved_at"),
      db.from("finale_teams").select("team_id,letters,finished_at,finish_rank"),
    ]);
    finale = {
      status: (ev?.finale_status ?? "idle") as NonNullable<BoardState["finale"]>["status"],
      riddleCount: count ?? 6,
      teams: teams.map((t) => {
        const f = (ft ?? []).find((x) => x.team_id === t.id);
        return {
          id: t.id,
          name: t.name,
          color: t.color,
          solved: (prog ?? []).filter((p) => p.team_id === t.id && p.solved_at).length,
          letters: lettersFilled(f?.letters ?? ""),
          finished: !!f?.finished_at,
          rank: (f?.finish_rank as number | null) ?? null,
        };
      }),
    };
  }

  return {
    serverNow: now,
    phase: (ev?.phase ?? "before") as BoardState["phase"],
    teamCount: teams.length,
    players: { joined: (players ?? []).filter((p) => p.joined_at).length, total: (players ?? []).length },
    teamsHidden: !!ev?.hide_teams && !ev?.teams_revealed,
    currentGame: current ? { id: current.id, name: current.name, isFinale: !!current.is_finale } : null,
    nextGame: next?.name ?? null,
    gamesLeft: upcoming.length,
    vote: current?.scoring_type === "vote" ? await votePublic() : null,
    timer,
    announcement: fresh ? { id: latest.id, message: latest.message } : null,
    standings,
    finale,
  };
}

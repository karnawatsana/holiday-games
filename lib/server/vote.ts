import "server-only";
import { admin } from "@/lib/supabase/admin";
import { activeTeams, persistGame } from "./results";
import { tallyVotes } from "@/lib/voteScore";
import type {
  HostVoteRound, HostVoteState, VoteCandidate, VotePublic, VoteRoundPublic,
} from "@/lib/types";

export type RoundRow = { id: string; game_id: string; drinking_team_id: string; lemon_player_id: string | null; status: "pending" | "open" | "closed" | "revealed" };
export type VoteRow = { round_id: string; guessing_team_id: string; chosen_player_id: string };

export async function voteGame() {
  const { data } = await admin().from("games").select("id,config,status,show_to_players").eq("scoring_type", "vote").order("position").limit(1).maybeSingle();
  return data as { id: string; config: Record<string, unknown> | null; status: string; show_to_players: boolean } | null;
}

async function loadAll(gameId: string) {
  const db = admin();
  const { data: rounds } = await db.from("vote_rounds").select("*").eq("game_id", gameId);
  const ids = (rounds ?? []).map((r) => r.id);
  const { data: votes } = ids.length ? await db.from("votes").select("*").in("round_id", ids) : { data: [] as VoteRow[] };
  return { rounds: (rounds ?? []) as RoundRow[], votes: (votes ?? []) as VoteRow[] };
}

/** Nudges every phone, the board and the host: realtime listens to `event`. */
export async function touchEvent() {
  await admin().from("event").update({ updated_at: new Date().toISOString() }).eq("id", 1);
}

/** Feeds the game's results. Only once every team has drunk, so half a vote
 *  never produces a ranking. Host overrides on a result row are kept. */
export async function syncResults(gameId: string) {
  const db = admin();
  const teams = await activeTeams();
  const { rounds, votes } = await loadAll(gameId);
  const done = teams.every((t) => rounds.some((r) => r.drinking_team_id === t.id && r.status === "revealed"));
  if (!done) {
    await db.from("results").delete().eq("game_id", gameId);
    return;
  }
  const tally = tallyVotes(teams, rounds, votes);
  await db.from("results").upsert(
    tally.map((t) => ({ game_id: gameId, team_id: t.id, raw: { points: t.points } })),
    { onConflict: "game_id,team_id" },
  );
  await persistGame(gameId);
}

const candidates = async (teamId: string): Promise<VoteCandidate[]> => {
  const { data } = await admin().from("players").select("id,name,photo_url").eq("team_id", teamId).order("name");
  return (data ?? []).map((p) => ({ id: p.id, name: p.name, photoUrl: p.photo_url ?? null }));
};

/** The round everyone is looking at: the one the host last opened. */
function currentRound(game: { config: Record<string, unknown> | null }, rounds: RoundRow[]) {
  const id = game.config?.voteRound;
  return rounds.find((r) => r.id === id) ?? null;
}

/** Public view. Never contains the lemon player before the reveal. */
export async function votePublic(): Promise<VotePublic | null> {
  const game = await voteGame();
  if (!game) return null;
  const teams = await activeTeams();
  const { rounds, votes } = await loadAll(game.id);
  const cur = currentRound(game, rounds);
  const base = {
    tally: tallyVotes(teams, rounds, votes),
    roundsDone: rounds.filter((r) => r.status === "revealed" && teams.some((t) => t.id === r.drinking_team_id)).length,
    roundsTotal: teams.length,
  };
  const drinking = cur && teams.find((t) => t.id === cur.drinking_team_id);
  if (!cur || !drinking || cur.status === "pending") return { ...base, round: null };
  const revealed = cur.status === "revealed";
  const mine = votes.filter((v) => v.round_id === cur.id);
  const round: VoteRoundPublic = {
    id: cur.id,
    status: cur.status as "open" | "closed" | "revealed",
    drinking: { id: drinking.id, name: drinking.name, color: drinking.color },
    candidates: await candidates(drinking.id),
    votesIn: mine.length,
    votesNeeded: teams.length - 1,
    lemonPlayerId: revealed ? cur.lemon_player_id : null,
    outcome: revealed
      ? teams
          .filter((t) => t.id !== drinking.id)
          .map((t) => ({ id: t.id, name: t.name, color: t.color, right: mine.find((v) => v.guessing_team_id === t.id)?.chosen_player_id === cur.lemon_player_id }))
      : null,
  };
  return { ...base, round };
}

export async function hostVote(): Promise<HostVoteState> {
  const game = await voteGame();
  const teams = await activeTeams();
  if (!game) return { gameId: null, teams: [], rounds: [], tally: [], complete: false };
  const { rounds, votes } = await loadAll(game.id);
  const cur = currentRound(game, rounds);
  const hostRounds: HostVoteRound[] = teams.map((t) => {
    const r = rounds.find((x) => x.drinking_team_id === t.id);
    return {
      teamId: t.id,
      status: r?.status ?? "none",
      lemonPlayerId: r?.lemon_player_id ?? null,
      votes: r ? votes.filter((v) => v.round_id === r.id).map((v) => ({ teamId: v.guessing_team_id, playerId: v.chosen_player_id })) : [],
      isCurrent: !!r && r.id === cur?.id,
    };
  });
  return {
    gameId: game.id,
    teams: await Promise.all(teams.map(async (t) => ({ id: t.id, name: t.name, color: t.color, players: await candidates(t.id) }))),
    rounds: hostRounds,
    tally: tallyVotes(teams, rounds, votes),
    complete: teams.every((t) => rounds.some((r) => r.drinking_team_id === t.id && r.status === "revealed")),
  };
}

export async function setCurrentRound(gameId: string, roundId: string | null) {
  const db = admin();
  const { data: g } = await db.from("games").select("config").eq("id", gameId).single();
  const config = { ...(g?.config ?? {}) } as Record<string, unknown>;
  if (roundId) config.voteRound = roundId;
  else delete config.voteRound;
  await db.from("games").update({ config }).eq("id", gameId);
}

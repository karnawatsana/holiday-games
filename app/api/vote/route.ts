import { admin } from "@/lib/supabase/admin";
import { playerFromRequest } from "@/lib/server/auth";
import { touchEvent, votePublic, voteGame } from "@/lib/server/vote";
import type { VotePhone } from "@/lib/types";

const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);

/** Teams hidden? Then this phone does not know its team yet, so it cannot vote. */
async function myTeam(teamId: string | null) {
  if (!teamId) return null;
  const { data: ev } = await admin().from("event").select("hide_teams,teams_revealed").eq("id", 1).single();
  return ev?.hide_teams && !ev?.teams_revealed ? null : teamId;
}

async function phoneView(teamId: string | null): Promise<VotePhone | null> {
  const game = await voteGame();
  // The vote shows only while the host is running it and has made it visible.
  const { data: ev } = await admin().from("event").select("current_game_id").eq("id", 1).single();
  if (!game || !game.show_to_players || ev?.current_game_id !== game.id) return null;
  const pub = await votePublic();
  if (!pub) return null;
  const mine = await myTeam(teamId);
  let myGuess: string | null = null;
  if (mine && pub.round) {
    const { data } = await admin().from("votes").select("chosen_player_id").eq("round_id", pub.round.id).eq("guessing_team_id", mine).maybeSingle();
    myGuess = data?.chosen_player_id ?? null;
  }
  return { ...pub, myTeamId: mine, myGuess };
}

export async function GET(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return Response.json({ error: "not_joined" }, { status: 401 });
  return Response.json({ vote: await phoneView(p.team_id) });
}

// One guess per team. Any teammate can send it and the latest one counts, so
// sending the same guess twice changes nothing.
export async function POST(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return Response.json({ error: "not_joined" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || !uuid(body.roundId) || !uuid(body.playerId)) return Response.json({ error: "Pick a player." }, { status: 400 });
  const team = await myTeam(p.team_id);
  if (!team) return Response.json({ error: "You will be able to vote once you are on a team." }, { status: 403 });
  const pub = await phoneView(p.team_id);
  const round = pub?.round;
  if (!round || round.id !== body.roundId) return Response.json({ error: "That vote is not open any more." }, { status: 409 });
  if (round.status !== "open") return Response.json({ error: "Voting is closed." }, { status: 409 });
  if (round.drinking.id === team) return Response.json({ error: "Your team is drinking, so you cannot guess." }, { status: 403 });
  if (!round.candidates.some((c) => c.id === body.playerId)) return Response.json({ error: "Pick one of the drinkers." }, { status: 400 });
  await admin().from("votes").upsert(
    { round_id: round.id, guessing_team_id: team, chosen_player_id: body.playerId, updated_at: new Date().toISOString() },
    { onConflict: "round_id,guessing_team_id" },
  );
  await touchEvent();
  return Response.json({ vote: await phoneView(p.team_id) });
}

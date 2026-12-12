import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { activeTeams } from "@/lib/server/results";
import { hostVote, setCurrentRound, syncResults, touchEvent, voteGame } from "@/lib/server/vote";

const bad = (error: string, status = 400) => Response.json({ error }, { status });
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);

export async function GET(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  return Response.json(await hostVote());
}

// Every action sets a definite state, so a double tap changes nothing twice.
export async function POST(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  const a = await req.json().catch(() => null);
  if (!a || typeof a.type !== "string" || !uuid(a.teamId)) return bad("Unknown action.");
  const game = await voteGame();
  if (!game) return bad("There is no Naughty or Nice game. Add one in Games.");
  const teams = await activeTeams();
  if (!teams.some((t) => t.id === a.teamId)) return bad("That team is not playing.");
  const db = admin();
  const { data: round } = await db.from("vote_rounds").select("*").eq("game_id", game.id).eq("drinking_team_id", a.teamId).maybeSingle();

  switch (a.type) {
    case "setLemon": {
      if (!uuid(a.playerId)) return bad("Pick a player.");
      if (round?.status === "revealed") return bad("This round is already revealed. Undo the reveal first.");
      const { data: p } = await db.from("players").select("id").eq("id", a.playerId).eq("team_id", a.teamId).maybeSingle();
      if (!p) return bad("That player is not on the drinking team.");
      if (round) await db.from("vote_rounds").update({ lemon_player_id: a.playerId }).eq("id", round.id);
      else await db.from("vote_rounds").insert({ game_id: game.id, drinking_team_id: a.teamId, lemon_player_id: a.playerId, status: "pending" });
      break;
    }
    case "open": {
      if (!round?.lemon_player_id) return bad("Choose who got the lemon first.");
      if (round.status === "revealed") return bad("This round is already revealed.");
      // only one round is live at a time
      await db.from("vote_rounds").update({ status: "closed" }).eq("game_id", game.id).eq("status", "open").neq("id", round.id);
      await db.from("vote_rounds").update({ status: "open" }).eq("id", round.id);
      await setCurrentRound(game.id, round.id);
      break;
    }
    case "close":
      if (round?.status === "open") await db.from("vote_rounds").update({ status: "closed" }).eq("id", round.id);
      break;
    case "reveal": {
      if (!round?.lemon_player_id) return bad("Choose who got the lemon first.");
      if (round.status === "pending") return bad("Open voting before you reveal.");
      await db.from("vote_rounds").update({ status: "revealed" }).eq("id", round.id);
      await setCurrentRound(game.id, round.id);
      await syncResults(game.id);
      break;
    }
    case "undoReveal":
      if (round?.status === "revealed") {
        await db.from("vote_rounds").update({ status: "closed" }).eq("id", round.id);
        await syncResults(game.id);
      }
      break;
    case "reset":
      if (round) {
        await db.from("vote_rounds").delete().eq("id", round.id);
        const { data: g } = await db.from("games").select("config").eq("id", game.id).single();
        if (g?.config?.voteRound === round.id) await setCurrentRound(game.id, null);
        await syncResults(game.id);
      }
      break;
    default:
      return bad("Unknown action.");
  }
  await touchEvent();
  return Response.json(await hostVote());
}

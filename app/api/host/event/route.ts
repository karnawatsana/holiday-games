import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { addPracticePlayers, addRandomResults, rehearsalInfo, wipeRehearsal } from "@/lib/server/rehearsal";
import { touchEvent } from "@/lib/server/vote";

// Rehearsal and reset make many database calls in a row.
export const maxDuration = 60;

const bad = (error: string, status = 400) => Response.json({ error }, { status });

async function state() {
  const { data: ev } = await admin().from("event").select("phase").eq("id", 1).single();
  return { phase: (ev?.phase ?? "before") as "before" | "live" | "finished", rehearsal: await rehearsalInfo() };
}

export async function GET(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  return Response.json(await state());
}

export async function POST(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  const a = await req.json().catch(() => null);
  if (!a || typeof a.type !== "string") return bad("Unknown action.");
  const db = admin();

  switch (a.type) {
    case "endEvent":
      await db.from("games").update({ status: "done" }).eq("status", "live");
      await db.from("event").update({ phase: "finished", current_game_id: null, timer_ends_at: null, timer_paused_ms: null }).eq("id", 1);
      break;
    case "reopenEvent":
      await db.from("event").update({ phase: "live" }).eq("id", 1);
      break;
    case "rehearsalPlayers":
      await addPracticePlayers();
      break;
    case "rehearsalResults":
      await addRandomResults();
      break;
    case "rehearsalWipe":
      await wipeRehearsal();
      break;
    case "resetEvent": {
      // Deleting data: the host must type the word.
      if (a.confirm !== "RESET") return bad("Type RESET to confirm.");
      await wipeRehearsal();
      await db.from("votes").delete().not("round_id", "is", null);
      await db.from("vote_rounds").delete().not("id", "is", null);
      await db.from("riddle_progress").delete().not("team_id", "is", null);
      await db.from("finale_teams").delete().not("team_id", "is", null);
      await db.from("results").delete().not("id", "is", null);
      await db.from("announcements").delete().not("id", "is", null);
      await db.from("audit_log").delete().gt("id", 0);
      const { data: games } = await db.from("games").select("id,config");
      await Promise.all(
        (games ?? []).map((g) => {
          const c = { ...(g.config ?? {}) } as Record<string, unknown>;
          for (const k of ["rehearsal", "voteRound", "rankMode", "finalePausedAt"]) delete c[k];
          return db.from("games").update({ status: "upcoming", show_to_players: false, config: c }).eq("id", g.id);
        }),
      );
      await db.from("event").update({
        phase: "before", current_game_id: null, timer_ends_at: null, timer_paused_ms: null,
        finale_status: "idle", finale_started_at: null, final_clue_released: false, hint_auto_minutes: null,
        teams_revealed: false,
      }).eq("id", 1);
      if (a.signOut === true) await db.from("players").update({ device_token_hash: null, joined_at: null }).eq("is_fake", false);
      break;
    }
    default:
      return bad("Unknown action.");
  }
  await touchEvent();
  return Response.json(await state());
}

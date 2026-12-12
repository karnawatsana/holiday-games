import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { hostPlay } from "@/lib/server/play";

const bad = (error: string, status = 400) => Response.json({ error }, { status });
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
const NO_TIMER = { timer_ends_at: null, timer_paused_ms: null };

export async function GET(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  return Response.json(await hostPlay());
}

// Start and finish games, run the timer, send banners. Each action sets a
// definite state, so a double tap changes nothing the second time.
export async function POST(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  const a = await req.json().catch(() => null);
  if (!a || typeof a.type !== "string") return bad("Unknown action.");
  const db = admin();
  const { data: ev } = await db.from("event").select("*").eq("id", 1).single();

  switch (a.type) {
    case "startGame": {
      if (!uuid(a.id)) return bad("Pick a game.");
      const { data: g } = await db.from("games").select("id").eq("id", a.id).maybeSingle();
      if (!g) return bad("Unknown game.");
      // the game that was live is now done
      await db.from("games").update({ status: "done" }).eq("status", "live").neq("id", a.id);
      await db.from("games").update({ status: "live", show_to_players: true }).eq("id", a.id);
      await db.from("event").update({
        current_game_id: a.id,
        phase: ev?.phase === "finished" ? "finished" : "live",
        ...NO_TIMER,
      }).eq("id", 1);
      break;
    }
    case "finishGame": {
      if (!uuid(a.id)) return bad("Pick a game.");
      await db.from("games").update({ status: "done" }).eq("id", a.id);
      if (ev?.current_game_id === a.id) await db.from("event").update({ current_game_id: null, ...NO_TIMER }).eq("id", 1);
      break;
    }
    case "timerStart": {
      const s = Number(a.seconds);
      if (!Number.isInteger(s) || s < 1 || s > 86400) return bad("Timer: a whole number of seconds, up to 24 hours.");
      if (!ev?.current_game_id) return bad("Start a game first.");
      await db.from("event").update({ timer_ends_at: new Date(Date.now() + s * 1000).toISOString(), timer_paused_ms: null }).eq("id", 1);
      break;
    }
    case "timerPause": {
      if (ev?.timer_ends_at) {
        const left = Math.max(0, new Date(ev.timer_ends_at).getTime() - Date.now());
        await db.from("event").update({ timer_ends_at: null, timer_paused_ms: left }).eq("id", 1);
      }
      break; // already paused or stopped: nothing to do
    }
    case "timerResume": {
      if (ev?.timer_paused_ms != null) {
        await db.from("event").update({ timer_ends_at: new Date(Date.now() + ev.timer_paused_ms).toISOString(), timer_paused_ms: null }).eq("id", 1);
      }
      break;
    }
    case "timerAdd": {
      const s = Number(a.seconds);
      if (!Number.isInteger(s) || Math.abs(s) > 3600) return bad("Add or remove up to an hour.");
      if (ev?.timer_ends_at) {
        const base = Math.max(Date.now(), new Date(ev.timer_ends_at).getTime());
        await db.from("event").update({ timer_ends_at: new Date(base + s * 1000).toISOString() }).eq("id", 1);
      } else if (ev?.timer_paused_ms != null) {
        await db.from("event").update({ timer_paused_ms: Math.max(0, ev.timer_paused_ms + s * 1000) }).eq("id", 1);
      }
      break;
    }
    case "timerStop":
      await db.from("event").update(NO_TIMER).eq("id", 1);
      break;
    case "announce": {
      const message = String(a.message ?? "").replace(/\s+/g, " ").trim().slice(0, 140);
      if (!message) return bad("Type a message.");
      // The client picks the id, so sending the same message twice (a double tap) is stored once.
      const row: Record<string, unknown> = { message };
      if (uuid(a.clientId)) row.id = a.clientId;
      const { error } = await db.from("announcements").insert(row);
      if (error && error.code !== "23505") return bad("Could not send. Please try again.", 500);
      break;
    }
    case "removeAnnouncement":
      if (uuid(a.id)) await db.from("announcements").delete().eq("id", a.id);
      break;
    default:
      return bad("Unknown action.");
  }
  return Response.json(await hostPlay());
}

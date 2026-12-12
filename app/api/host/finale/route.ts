import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { activeTeams, persistGame } from "@/lib/server/results";
import { finaleGame, hostView, loadFinale } from "@/lib/server/finale";
import { touchEvent } from "@/lib/server/vote";

const bad = (error: string, status = 400) => Response.json({ error }, { status });
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
const iso = (t: number) => new Date(t).toISOString();

export async function GET(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  return Response.json(await hostView());
}

// Each action sets a definite state, so a double tap changes nothing twice.
export async function POST(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  const a = await req.json().catch(() => null);
  if (!a || typeof a.type !== "string") return bad("Unknown action.");
  const db = admin();
  const f = await loadFinale();
  const game = f.game ?? (await finaleGame());
  const setConfig = async (patch: Record<string, unknown>, remove: string[] = []) => {
    if (!game) return;
    const c = { ...(game.config ?? {}), ...patch } as Record<string, unknown>;
    for (const k of remove) delete c[k];
    await db.from("games").update({ config: c }).eq("id", game.id);
  };

  switch (a.type) {
    case "start": {
      if (!game) return bad("There is no finale game. Add one in Games.");
      if (f.status === "done") return bad("The finale is over. Reset it to run it again.");
      if (f.status !== "idle") break; // already running or paused
      await db.from("games").update({ status: "done" }).eq("status", "live").neq("id", game.id);
      await db.from("games").update({ status: "live", show_to_players: true }).eq("id", game.id);
      const now = Date.now();
      await db.from("event").update({
        current_game_id: game.id, phase: "live", finale_status: "running", finale_started_at: iso(now),
        timer_ends_at: null, timer_paused_ms: null,
      }).eq("id", 1);
      await setConfig({}, ["finalePausedAt"]);
      const teams = await activeTeams();
      await db.from("finale_teams").upsert(teams.map((t) => ({ team_id: t.id })), { onConflict: "team_id", ignoreDuplicates: true });
      break;
    }
    case "pause":
      if (f.status === "running") {
        await db.from("event").update({ finale_status: "paused" }).eq("id", 1);
        await setConfig({ finalePausedAt: Date.now() });
      }
      break;
    case "resume":
      if (f.status === "paused") {
        const now = Date.now();
        // Slide the start forward by the time spent paused, so hint timers do not count it.
        const shifted = f.startedAt != null && f.pausedAt != null ? f.startedAt + (now - f.pausedAt) : (f.startedAt ?? now);
        await db.from("event").update({ finale_status: "running", finale_started_at: iso(shifted) }).eq("id", 1);
        await setConfig({}, ["finalePausedAt"]);
      }
      break;
    case "setAuto": {
      const m = a.minutes;
      if (m !== null && (typeof m !== "number" || !Number.isFinite(m) || m < 1 || m > 180)) return bad("Minutes: a number from 1 to 180, or off.");
      await db.from("event").update({ hint_auto_minutes: m === null ? null : Math.round(m) }).eq("id", 1);
      break;
    }
    case "releaseHint": {
      if (!uuid(a.riddleId) || !f.riddles.some((r) => r.id === a.riddleId)) return bad("Pick a riddle.");
      let ids: string[];
      if (a.teamId !== undefined && a.teamId !== null) {
        if (!uuid(a.teamId) || !f.teams.some((t) => t.id === a.teamId)) return bad("Unknown team.");
        ids = [a.teamId];
      } else ids = f.teams.map((t) => t.id);
      await db.from("riddle_progress").upsert(
        ids.map((team_id) => ({ team_id, riddle_id: a.riddleId, hint_released: true })),
        { onConflict: "team_id,riddle_id" },
      );
      break;
    }
    case "releaseClue":
      await db.from("event").update({ final_clue_released: a.value !== false }).eq("id", 1);
      break;
    case "confirmOrder": {
      if (!game) return bad("There is no finale game.");
      if (f.status === "idle") return bad("Start the finale first.");
      const order: unknown[] = Array.isArray(a.order) ? a.order : [];
      const ids = f.teams.map((t) => t.id);
      if (order.length !== ids.length || !ids.every((id) => order.includes(id))) return bad("The order must list every team once.");
      // Remember what was there so the results screen can undo this.
      const { data: before } = await db.from("results").select("*").eq("game_id", game.id);
      await db.from("audit_log").insert({ action: "results", undo: { gameId: game.id, rows: before ?? [], config: game.config ?? {} } });
      await db.from("results").delete().eq("game_id", game.id);
      await db.from("results").insert(order.map((team_id, i) => ({ game_id: game.id, team_id, raw: { place: i + 1 } })));
      await setConfig({ rankMode: "order" });
      await persistGame(game.id);
      await db.from("event").update({ finale_status: "done" }).eq("id", 1);
      break;
    }
    case "reset": {
      await db.from("riddle_progress").delete().not("team_id", "is", null);
      await db.from("finale_teams").delete().not("team_id", "is", null);
      if (game) await db.from("results").delete().eq("game_id", game.id);
      await db.from("event").update({ finale_status: "idle", finale_started_at: null, final_clue_released: false }).eq("id", 1);
      await setConfig({}, ["finalePausedAt"]);
      break;
    }
    case "saveRiddle": {
      if (!uuid(a.id)) return bad("Unknown riddle.");
      const patch: Record<string, unknown> = {};
      if (typeof a.text === "string") {
        if (!a.text.trim() || a.text.length > 600) return bad("The riddle needs some text (up to 600 characters).");
        patch.text = a.text.trim();
      }
      if (typeof a.hint === "string") {
        if (!a.hint.trim() || a.hint.length > 300) return bad("The hint needs some text (up to 300 characters).");
        patch.hint = a.hint.trim();
      }
      if (typeof a.letter === "string") {
        if (!/^[A-Za-z]$/.test(a.letter.trim())) return bad("The letter must be a single letter A to Z.");
        patch.letter = a.letter.trim().toUpperCase();
      }
      if (Array.isArray(a.answers)) {
        const answers = a.answers.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 20);
        if (!answers.length) return bad("Add at least one accepted answer.");
        patch.answers = answers;
      }
      if (Object.keys(patch).length) await db.from("riddles").update(patch).eq("id", a.id);
      break;
    }
    default:
      return bad("Unknown action.");
  }
  await touchEvent();
  return Response.json(await hostView());
}

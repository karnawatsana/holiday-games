import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { hostGames } from "@/lib/server/results";
import { SCORING_TYPES } from "@/lib/scoring";

const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  return Response.json(await hostGames());
}

// Edit the games list. Everything is data, so no code changes are needed.
export async function POST(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  const a = await req.json().catch(() => null);
  if (!a || typeof a.type !== "string") return bad("Unknown action.");
  const db = admin();
  const { data: all } = await db.from("games").select("id,position").order("position");
  const list = all ?? [];

  switch (a.type) {
    case "addGame": {
      const position = (list.at(-1)?.position ?? 0) + 1;
      await db.from("games").insert({
        position, name: "New game", rules: "", prepare: "", scoring_type: "points_high", multiplier: 1, is_finale: false, config: {},
      });
      break;
    }
    case "saveGame": {
      const f = a.fields ?? {};
      const patch: Record<string, unknown> = {};
      if (typeof f.name === "string") {
        if (!f.name.trim()) return bad("Give the game a name.");
        patch.name = f.name.trim().slice(0, 80);
      }
      if (typeof f.rules === "string") patch.rules = f.rules.slice(0, 1500);
      if (typeof f.prepare === "string") patch.prepare = f.prepare.slice(0, 500);
      if (f.scoringType !== undefined) {
        if (!SCORING_TYPES.includes(f.scoringType)) return bad("Unknown scoring type.");
        patch.scoring_type = f.scoringType;
      }
      if (f.multiplier !== undefined) {
        const m = Number(f.multiplier);
        if (!Number.isInteger(m) || m < 1 || m > 10) return bad("The multiplier must be a whole number from 1 to 10.");
        patch.multiplier = m;
      }
      if (f.timerSeconds !== undefined) {
        const t = f.timerSeconds === null || f.timerSeconds === "" ? null : Number(f.timerSeconds);
        if (t !== null && (!Number.isInteger(t) || t < 1 || t > 86400)) return bad("Timer: a whole number of seconds.");
        patch.timer_seconds = t;
      }
      if (typeof f.isFinale === "boolean") patch.is_finale = f.isFinale;
      if (typeof f.showToPlayers === "boolean") patch.show_to_players = f.showToPlayers;
      if (f.config && typeof f.config === "object") {
        const { data: g } = await db.from("games").select("config").eq("id", a.id).single();
        const c = f.config as Record<string, unknown>;
        const next = { ...(g?.config ?? {}) } as Record<string, unknown>;
        for (const k of ["penaltySeconds", "missSeconds"]) {
          if (c[k] !== undefined) {
            const n = Number(c[k]);
            if (!Number.isFinite(n) || n < 0 || n > 3600) return bad("Seconds must be between 0 and 3600.");
            next[k] = n;
          }
        }
        patch.config = next;
      }
      if (Object.keys(patch).length) await db.from("games").update(patch).eq("id", a.id);
      break;
    }
    case "moveGame": {
      const i = list.findIndex((g) => g.id === a.id);
      const j = i + (a.dir === "up" ? -1 : 1);
      if (i < 0 || j < 0 || j >= list.length) break;
      // swap positions (set, not toggle: repeating the same move is harmless once settled)
      await db.from("games").update({ position: list[j].position }).eq("id", list[i].id);
      await db.from("games").update({ position: list[i].position }).eq("id", list[j].id);
      break;
    }
    case "deleteGame":
      await db.from("games").delete().eq("id", a.id);
      break;
    default:
      return bad("Unknown action.");
  }
  return Response.json(await hostGames());
}

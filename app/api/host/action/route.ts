import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { hostState } from "@/lib/server/hostState";
import { cleanName, uniqueName } from "@/lib/server/names";
import { TEAM_COLOR_KEYS, type TeamColorKey } from "@/lib/config";

const bad = (error: string, status = 400) => Response.json({ error }, { status });
const isColor = (c: unknown): c is TeamColorKey => TEAM_COLOR_KEYS.includes(c as TeamColorKey);
const LOCKED = "Teams are locked. Unlock them first.";

// Every host change goes through here. Each action sets an absolute value
// (not "toggle"), so a double tap does nothing twice.
export async function POST(req: Request) {
  if (!isHost(req)) return bad("Enter the host PIN.", 401);
  const a = await req.json().catch(() => null);
  if (!a || typeof a.type !== "string") return bad("Unknown action.");
  const db = admin();
  const { data: ev } = await db.from("event").select("*").eq("id", 1).single();
  const locked = !!ev?.teams_locked;
  const { data: teams } = await db.from("teams").select("*").order("position");

  switch (a.type) {
    case "addPlayers": {
      const names: string[] = (Array.isArray(a.names) ? a.names : []).map((n: unknown) => cleanName(String(n))).filter(Boolean);
      if (!names.length) return bad("Type at least one name.");
      for (const n of names.slice(0, 60)) {
        await db.from("players").insert({ name: await uniqueName(n) });
      }
      break;
    }
    case "renamePlayer": {
      const name = cleanName(String(a.name ?? ""));
      if (!name) return bad("Type a name.");
      await db.from("players").update({ name: await uniqueName(name, a.id) }).eq("id", a.id);
      break;
    }
    case "removePlayer": {
      await db.storage.from("photos").remove([`${a.id}.jpg`]);
      await db.from("players").delete().eq("id", a.id);
      break;
    }
    case "movePlayer": {
      if (locked) return bad(LOCKED);
      const teamId = a.teamId ?? null;
      if (teamId && !(teams ?? []).some((t) => t.id === teamId)) return bad("Unknown team.");
      await db.from("players").update({ team_id: teamId, is_captain: false }).eq("id", a.id);
      break;
    }
    case "setCaptain": {
      const { data: p } = await db.from("players").select("team_id").eq("id", a.id).single();
      if (!p?.team_id) return bad("Put this person on a team first.");
      if (a.value) await db.from("players").update({ is_captain: false }).eq("team_id", p.team_id);
      await db.from("players").update({ is_captain: !!a.value }).eq("id", a.id);
      break;
    }
    case "removePhoto": {
      await db.storage.from("photos").remove([`${a.id}.jpg`]);
      await db.from("players").update({ photo_url: null }).eq("id", a.id);
      break;
    }
    case "unlinkDevice": {
      // Lets the person sign in again from a different phone.
      await db.from("players").update({ device_token_hash: null }).eq("id", a.id);
      break;
    }
    case "renameTeam": {
      if (locked) return bad(LOCKED);
      const name = cleanName(String(a.name ?? ""));
      if (!name) return bad("Type a team name.");
      await db.from("teams").update({ name }).eq("id", a.id);
      break;
    }
    case "setTeamColor": {
      if (locked) return bad(LOCKED);
      if (!isColor(a.color)) return bad("Unknown color.");
      const me = (teams ?? []).find((t) => t.id === a.id);
      if (!me) return bad("Unknown team.");
      const other = (teams ?? []).find((t) => t.color === a.color && t.id !== me.id);
      if (me.color === a.color) break;
      // Two teams cannot share a color, so the two teams swap.
      if (other) {
        await db.from("teams").update({ color: a.color }).eq("id", me.id);
        await db.from("teams").update({ color: me.color }).eq("id", other.id);
      } else {
        await db.from("teams").update({ color: a.color }).eq("id", me.id);
      }
      if (ev?.team_count === 3) {
        const act: string[] = ev.active_colors;
        if (act.includes(me.color) && !act.includes(a.color)) {
          await db.from("event").update({ active_colors: act.map((c) => (c === me.color ? a.color : c)) }).eq("id", 1);
        }
      }
      break;
    }
    case "setTeamCount": {
      if (locked) return bad(LOCKED);
      if (a.count === 4) {
        await db.from("event").update({ team_count: 4, active_colors: ["sky", "mustard", "pink", "pine"] }).eq("id", 1);
      } else if (a.count === 3) {
        const colors: unknown[] = Array.isArray(a.colors) ? a.colors : [];
        if (colors.length !== 3 || new Set(colors).size !== 3 || !colors.every(isColor)) return bad("Pick exactly three colors.");
        const dropped = (teams ?? []).filter((t) => !colors.includes(t.color)).map((t) => t.id);
        if (dropped.length) await db.from("players").update({ team_id: null, is_captain: false }).in("team_id", dropped);
        await db.from("event").update({ team_count: 3, active_colors: colors }).eq("id", 1);
      } else return bad("Choose 3 or 4 teams.");
      break;
    }
    case "setLock":
      await db.from("event").update({ teams_locked: !!a.value }).eq("id", 1);
      break;
    case "setHideTeams":
      await db.from("event").update({ hide_teams: !!a.value, teams_revealed: false }).eq("id", 1);
      break;
    case "revealTeams":
      await db.from("event").update({ teams_revealed: true }).eq("id", 1);
      break;
    default:
      return bad("Unknown action.");
  }
  return Response.json(await hostState());
}

import "server-only";
import { admin } from "@/lib/supabase/admin";
import type { TeamColorKey } from "@/lib/config";
import type { HostState } from "@/lib/types";

export async function hostState(): Promise<HostState> {
  const db = admin();
  const [{ data: ev }, { data: teams }, { data: players }] = await Promise.all([
    db.from("event").select("*").eq("id", 1).single(),
    db.from("teams").select("*").order("position"),
    db.from("players").select("*").eq("is_fake", false).order("name"),
  ]);
  const active = new Set<string>(ev?.team_count === 3 ? ev.active_colors : ["sky", "mustard", "pink", "pine"]);
  const hostTeams = (teams ?? []).map((t) => ({
    id: t.id as string,
    position: t.position as number,
    name: t.name as string,
    color: t.color as TeamColorKey,
    active: active.has(t.color),
  }));
  const activeIds = new Set(hostTeams.filter((t) => t.active).map((t) => t.id));
  return {
    event: {
      teamCount: ev?.team_count === 3 ? 3 : 4,
      activeColors: (ev?.active_colors ?? []) as TeamColorKey[],
      hideTeams: !!ev?.hide_teams,
      teamsRevealed: !!ev?.teams_revealed,
      teamsLocked: !!ev?.teams_locked,
      phase: ev?.phase ?? "before",
    },
    teams: hostTeams,
    players: (players ?? []).map((p) => ({
      id: p.id as string,
      name: p.name as string,
      photoUrl: (p.photo_url as string) ?? null,
      teamId: p.team_id && activeIds.has(p.team_id) ? (p.team_id as string) : null,
      isCaptain: !!p.is_captain,
      joined: !!p.joined_at,
      hasDevice: !!p.device_token_hash,
    })),
  };
}

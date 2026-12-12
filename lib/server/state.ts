import "server-only";
import { admin } from "@/lib/supabase/admin";
import type { PlayerRow } from "./auth";
import type { PlayerState } from "@/lib/types";
import type { TeamColorKey } from "@/lib/config";
import { freshAnnouncement } from "./play";

/** Everything one phone needs. Teams are withheld while the host hides them. */
export async function playerState(p: PlayerRow): Promise<PlayerState> {
  const db = admin();
  const [{ data: ev }, announcement] = await Promise.all([db.from("event").select("*").eq("id", 1).single(), freshAnnouncement()]);
  const hidden = !!ev?.hide_teams && !ev?.teams_revealed;
  const base = {
    announcement,
    me: { id: p.id, name: p.name, photoUrl: p.photo_url, isCaptain: p.is_captain },
    event: {
      phase: ev?.phase ?? "before",
      teamCount: ev?.team_count ?? 4,
      hideTeams: !!ev?.hide_teams,
      teamsRevealed: !!ev?.teams_revealed,
    },
  };
  if (!p.team_id) return { ...base, team: null, unassigned: true, teamHidden: false };
  if (hidden) return { ...base, team: null, unassigned: false, teamHidden: true };

  const [{ data: team }, { data: members }] = await Promise.all([
    db.from("teams").select("id,name,color").eq("id", p.team_id).single(),
    db.from("players").select("id,name,photo_url,is_captain").eq("team_id", p.team_id).order("name"),
  ]);
  return {
    ...base,
    unassigned: false,
    teamHidden: false,
    team: team && {
      id: team.id as string,
      name: team.name as string,
      color: team.color as TeamColorKey,
      members: (members ?? []).map((m) => ({
        id: m.id as string,
        name: m.name as string,
        photoUrl: (m.photo_url as string) ?? null,
        isCaptain: !!m.is_captain,
      })),
    },
  };
}

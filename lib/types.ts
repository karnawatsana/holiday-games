import type { TeamColorKey } from "./config";

export type Member = { id: string; name: string; photoUrl: string | null; isCaptain: boolean };

export type PlayerState = {
  me: { id: string; name: string; photoUrl: string | null; isCaptain: boolean };
  event: { phase: string; teamCount: number; hideTeams: boolean; teamsRevealed: boolean };
  /** null while the host hides teams, or while the player is Unassigned. */
  team: { id: string; name: string; color: TeamColorKey; members: Member[] } | null;
  unassigned: boolean;
  teamHidden: boolean;
};

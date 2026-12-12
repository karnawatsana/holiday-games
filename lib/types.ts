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

export type HostTeam = { id: string; position: number; name: string; color: TeamColorKey; active: boolean };
export type HostPlayer = {
  id: string;
  name: string;
  photoUrl: string | null;
  teamId: string | null;
  isCaptain: boolean;
  joined: boolean;
  hasDevice: boolean;
};
export type HostState = {
  event: {
    teamCount: 3 | 4;
    activeColors: TeamColorKey[];
    hideTeams: boolean;
    teamsRevealed: boolean;
    teamsLocked: boolean;
    phase: string;
  };
  teams: HostTeam[];
  players: HostPlayer[];
};

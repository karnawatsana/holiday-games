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

import type { GameConfig, Raw, ScoringType } from "./scoring";
export type { Standings } from "./standings";

export type GameRow = {
  id: string;
  position: number;
  name: string;
  rules: string;
  prepare: string;
  scoringType: ScoringType;
  multiplier: number;
  timerSeconds: number | null;
  isFinale: boolean;
  showToPlayers: boolean;
  status: "upcoming" | "live" | "done";
  config: GameConfig;
};
export type ResultEntryRow = { gameId: string; teamId: string; raw: Raw; overridePoints: number | null };
export type HostGamesState = { games: GameRow[]; results: ResultEntryRow[]; canUndo: boolean };

import type { Standings as _Standings } from "./standings";
export type BoardState = {
  serverNow: number; // ms since epoch on the server, so screens can fix clock drift
  phase: "before" | "live" | "finished";
  teamCount: number;
  players: { joined: number; total: number };
  teamsHidden: boolean;
  currentGame: { id: string; name: string; isFinale: boolean } | null;
  nextGame: string | null;
  timer: { endsAt: number | null; pausedMs: number | null } | null;
  announcement: { id: string; message: string } | null;
  standings: _Standings;
  finale: {
    status: "idle" | "running" | "paused" | "done";
    riddleCount: number;
    teams: { id: string; name: string; color: import("./config").TeamColorKey; solved: number; letters: number; finished: boolean; rank: number | null }[];
  } | null;
};

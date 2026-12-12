import type { TeamColorKey } from "./config";

export type Member = { id: string; name: string; photoUrl: string | null; isCaptain: boolean };

export type PlayerState = {
  me: { id: string; name: string; photoUrl: string | null; isCaptain: boolean };
  event: { phase: string; teamCount: number; hideTeams: boolean; teamsRevealed: boolean };
  /** null while the host hides teams, or while the player is Unassigned. */
  team: { id: string; name: string; color: TeamColorKey; members: Member[] } | null;
  unassigned: boolean;
  teamHidden: boolean;
  /** A banner from the host, while it is fresh. */
  announcement: { id: string; message: string } | null;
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
  gamesLeft: number;
  vote: VotePublic | null;
  timer: { endsAt: number | null; pausedMs: number | null } | null;
  announcement: { id: string; message: string } | null;
  standings: _Standings;
  finale: {
    status: "idle" | "running" | "paused" | "done";
    riddleCount: number;
    teams: { id: string; name: string; color: import("./config").TeamColorKey; solved: number; letters: number; finished: boolean; rank: number | null }[];
  } | null;
};

export type TimerState = { endsAt: number | null; pausedMs: number | null };
export type PlayState = {
  serverNow: number;
  phase: "before" | "live" | "finished";
  /** The live game, only while the host is showing it to players. */
  game: { id: string; name: string; rules: string; prepare: string; isFinale: boolean; isVote: boolean } | null;
  timer: TimerState | null;
  /** Name of the next game, when the host has made it visible. */
  nextGame: string | null;
  gamesLeft: number;
};
export type HostPlayState = {
  serverNow: number;
  phase: "before" | "live" | "finished";
  currentGameId: string | null;
  timer: TimerState | null;
  games: GameRow[];
  announcements: { id: string; message: string; createdAt: string }[];
};

// ---- Naughty or Nice Shots ------------------------------------------------
export type VoteTeam = { id: string; name: string; color: import("./config").TeamColorKey };
export type VoteCandidate = { id: string; name: string; photoUrl: string | null };
export type VoteTally = (VoteTeam & { points: number })[];

/** What a phone (or the big screen) may know about the current round. The
 *  lemon is only included once the host has revealed it. */
export type VoteRoundPublic = {
  id: string;
  status: "open" | "closed" | "revealed";
  drinking: VoteTeam;
  candidates: VoteCandidate[];
  votesIn: number;
  votesNeeded: number;
  lemonPlayerId: string | null;
  /** Revealed only: each guessing team and whether it was right. */
  outcome: (VoteTeam & { right: boolean })[] | null;
};
export type VotePublic = {
  round: VoteRoundPublic | null;
  tally: VoteTally;
  roundsDone: number;
  roundsTotal: number;
};
export type VotePhone = VotePublic & {
  /** This phone's team, or null while teams are hidden or the player is Unassigned. */
  myTeamId: string | null;
  myGuess: string | null;
};

export type HostVoteRound = {
  teamId: string;
  status: "none" | "pending" | "open" | "closed" | "revealed";
  lemonPlayerId: string | null;
  votes: { teamId: string; playerId: string }[];
  isCurrent: boolean;
};
export type HostVoteState = {
  gameId: string | null;
  teams: (VoteTeam & { players: VoteCandidate[] })[];
  rounds: HostVoteRound[];
  tally: VoteTally;
  complete: boolean;
};

// ---- Finale: Clue Chase ---------------------------------------------------
export type FinaleStatus = "idle" | "running" | "paused" | "done";
export type FinaleRiddlePhone = {
  id: string;
  n: number;
  /** Hidden until the finale starts. */
  text: string | null;
  state: "locked" | "open" | "hint" | "solved";
  /** Only once the hint is available to this team. */
  hint: string | null;
  /** Server time (ms) when a cooldown after misses ends. */
  lockedUntil: number | null;
};
/** Everything a phone may know. Never contains answers, aliases, letters or the final word. */
export type FinalePhone = {
  serverNow: number;
  status: FinaleStatus;
  teamId: string | null;
  riddles: FinaleRiddlePhone[];
  /** One character per riddle: A to Z, or "." for an empty slot. */
  letters: string;
  slots: number;
  clue: string | null;
  final: { lockedUntil: number | null; finishedAt: number | null; rank: number | null };
};

export type HostFinaleCell = { riddleId: string; solvedAt: number | null; hintReleased: boolean; hintOpen: boolean; misses: number };
export type HostFinale = {
  serverNow: number;
  gameId: string | null;
  status: FinaleStatus;
  startedAt: number | null;
  elapsedMs: number;
  autoHintMinutes: number | null;
  clueReleased: boolean;
  word: string;
  riddles: { id: string; position: number; text: string; answers: string[]; hint: string; letter: string }[];
  teams: {
    id: string;
    name: string;
    color: import("./config").TeamColorKey;
    letters: string;
    finishedAt: number | null;
    finishRank: number | null;
    lockedUntil: number | null;
    cells: HostFinaleCell[];
  }[];
  order: string[];
  confirmed: boolean;
};

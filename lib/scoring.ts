// Scoring rules. Pure functions, no database, so they can be tested by hand.
//
// A game's points: 1st place gets as many points as there are teams, down to
// 1 point for last. The finale multiplier (x2) doubles that. Ties share the
// better placing (1st, 1st, 3rd, 4th), so a tie for first gives both teams the
// top points and the next team is third.

export type ScoringType =
  | "count_then_time"
  | "time_with_penalty"
  | "combined_time"
  | "points_high"
  | "time_low"
  | "rounds_won"
  | "vote"
  | "finish_order";

export type Field = { key: string; label: string; kind: "int" | "seconds" | "flag"; optional?: boolean };

/** What the host types for each scoring type, and how it ranks. */
export const SCORING: Record<ScoringType, { label: string; summary: string; fields: Field[] }> = {
  count_then_time: {
    label: "Most, then fastest time",
    summary: "Most wins. A faster time breaks a tie.",
    fields: [
      { key: "count", label: "Count", kind: "int" },
      { key: "time", label: "Time (seconds)", kind: "seconds", optional: true },
    ],
  },
  time_with_penalty: {
    label: "Lowest time + penalty per mistake",
    summary: "Lowest total wins. Each mistake adds seconds.",
    fields: [
      { key: "time", label: "Time (seconds)", kind: "seconds" },
      { key: "torn", label: "Mistakes (torn sections)", kind: "int", optional: true },
    ],
  },
  combined_time: {
    label: "Lowest combined time (miss = fixed time)",
    summary: "Two times added up. A miss counts as a fixed time.",
    fields: [
      { key: "pair1", label: "Pair 1 time (seconds)", kind: "seconds" },
      { key: "pair1_miss", label: "Pair 1 missed", kind: "flag" },
      { key: "pair2", label: "Pair 2 time (seconds)", kind: "seconds" },
      { key: "pair2_miss", label: "Pair 2 missed", kind: "flag" },
    ],
  },
  points_high: {
    label: "Highest points",
    summary: "Most points wins.",
    fields: [{ key: "points", label: "Team points", kind: "int" }],
  },
  time_low: {
    label: "Fastest time",
    summary: "Lowest time wins.",
    fields: [{ key: "time", label: "Time (seconds)", kind: "seconds" }],
  },
  rounds_won: {
    label: "Most rounds won",
    summary: "Most rounds wins.",
    fields: [{ key: "rounds", label: "Rounds won", kind: "int" }],
  },
  vote: {
    label: "From the vote (automatic)",
    summary: "Points come from the Naughty or Nice vote.",
    fields: [{ key: "points", label: "Vote points", kind: "int" }],
  },
  finish_order: {
    label: "Finish order",
    summary: "Set by the order teams finish.",
    fields: [{ key: "place", label: "Finishing place", kind: "int" }],
  },
};
export const SCORING_TYPES = Object.keys(SCORING) as ScoringType[];

export type Raw = Record<string, unknown>;
export type GameConfig = { rankMode?: "values" | "order"; penaltySeconds?: number; missSeconds?: number };
export type GameRules = { scoring_type: ScoringType; multiplier: number; config: GameConfig | null };
export type Entry = { teamId: string; raw: Raw; overridePoints?: number | null };
export type Scored = {
  teamId: string;
  /** The value that decides the ranking, in words. e.g. "62.00 s". */
  label: string | null;
  rank: number | null;
  /** Points from the ranking (after the multiplier), ignoring any host override. */
  basePoints: number | null;
  /** What counts: the host's override if there is one, otherwise basePoints. */
  points: number | null;
};

const hundredths = (n: number) => Math.round(n * 100);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

/** Accepts 62.5, "62.5", "1:02.5". Returns seconds, or null if it is not a time. */
export function parseSeconds(input: string): number | null {
  const s = input.trim().replace(",", ".");
  if (!s) return null;
  const m = s.match(/^(\d+):([0-5]?\d(?:\.\d+)?)$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Sort key (lower is better, compared left to right) plus a readable label. */
export function entryKey(g: GameRules, raw: Raw): { key: number[]; label: string } | null {
  const cfg = g.config ?? {};
  if (cfg.rankMode === "order" || g.scoring_type === "finish_order") {
    const p = num(raw.place);
    return p != null && p >= 1 ? { key: [hundredths(p)], label: `Place ${p}` } : null;
  }
  switch (g.scoring_type) {
    case "count_then_time": {
      const c = num(raw.count);
      if (c == null) return null;
      const t = num(raw.time);
      return {
        key: [-hundredths(c), t == null ? Number.MAX_SAFE_INTEGER : hundredths(t)],
        label: t == null ? `${fmt(c)}` : `${fmt(c)}, ${fmt(t)} s`,
      };
    }
    case "time_with_penalty": {
      const t = num(raw.time);
      if (t == null) return null;
      const torn = num(raw.torn) ?? 0;
      const total = t + torn * (cfg.penaltySeconds ?? 10);
      return { key: [hundredths(total)], label: `${fmt(total)} s` };
    }
    case "combined_time": {
      const miss = cfg.missSeconds ?? 60;
      const one = (k: "pair1" | "pair2") => (raw[`${k}_miss`] === true ? miss : num(raw[k]));
      const a = one("pair1");
      const b = one("pair2");
      if (a == null || b == null) return null;
      return { key: [hundredths(a + b)], label: `${fmt(a + b)} s` };
    }
    case "time_low": {
      const t = num(raw.time);
      return t == null ? null : { key: [hundredths(t)], label: `${fmt(t)} s` };
    }
    case "points_high":
    case "vote":
    case "rounds_won": {
      const k = g.scoring_type === "rounds_won" ? "rounds" : "points";
      const v = num(raw[k]);
      return v == null ? null : { key: [-hundredths(v)], label: fmt(v) };
    }
  }
}

const cmp = (a: number[], b: number[]) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
};

/**
 * Ranks every team and awards points. Nothing is awarded until every team has a
 * result, so a half-entered game never shows misleading standings.
 */
export function scoreGame(g: GameRules, entries: Entry[]): { complete: boolean; rows: Scored[] } {
  const keyed = entries.map((e) => ({ e, k: entryKey(g, e.raw) }));
  const complete = keyed.length > 0 && keyed.every((x) => x.k !== null);
  const n = entries.length;
  const mult = g.multiplier || 1;
  const rows = keyed.map(({ e, k }) => {
    let rank: number | null = null;
    let base: number | null = null;
    if (complete && k) {
      rank = 1 + keyed.filter((o) => cmp(o.k!.key, k.key) < 0).length; // ties share the better placing
      base = (n - rank + 1) * mult;
    }
    const override = num(e.overridePoints);
    return {
      teamId: e.teamId,
      label: k?.label ?? null,
      rank,
      basePoints: base,
      points: complete ? (override ?? base) : null,
    };
  });
  return { complete, rows };
}

// Run with: npm test
// Every expected number below was worked out by hand.
import test from "node:test";
import assert from "node:assert/strict";
import { scoreGame, parseSeconds, type GameRules, type Raw } from "./scoring.ts";
import { computeStandings } from "./standings.ts";

const g = (scoring_type: GameRules["scoring_type"], extra: Partial<GameRules> = {}): GameRules => ({
  scoring_type, multiplier: 1, config: null, ...extra,
});
const run = (rules: GameRules, raws: Record<string, Raw>) => {
  const r = scoreGame(rules, Object.entries(raws).map(([teamId, raw]) => ({ teamId, raw })));
  return { complete: r.complete, ...Object.fromEntries(r.rows.map((x) => [x.teamId, [x.rank, x.points]])) } as unknown as { complete: boolean } & Record<string, (number | null)[]>;
};

test("most, then fastest time: a tie on both shares first place", () => {
  // B and D: 12 and 70s -> tied 1st (4 pts each). C: 10 in 45s -> 3rd (2). A: 10 in 50s -> 4th (1).
  const r = run(g("count_then_time"), {
    A: { count: 10, time: 50 }, B: { count: 12, time: 70 }, C: { count: 10, time: 45 }, D: { count: 12, time: 70 },
  });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[4, 1], [1, 4], [3, 2], [1, 4]]);
});

test("most, then fastest time: faster time breaks a tie on count", () => {
  // A and B both 12; A is faster -> A 1st (4), B 2nd (3). C 10 -> 3rd (2). D 9 -> 4th (1).
  const r = run(g("count_then_time"), {
    A: { count: 12, time: 60 }, B: { count: 12, time: 65 }, C: { count: 10, time: 30 }, D: { count: 9, time: 20 },
  });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[1, 4], [2, 3], [3, 2], [4, 1]]);
});

test("snowman wrap: 10 seconds per torn section", () => {
  // A 40+2*10=60, B 55, C 50+1*10=60, D 70. B 1st (4). A and C tie 2nd (3 each). D 4th (1).
  const r = run(g("time_with_penalty"), {
    A: { time: 40, torn: 2 }, B: { time: 55, torn: 0 }, C: { time: 50, torn: 1 }, D: { time: 70 },
  });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[2, 3], [1, 4], [2, 3], [4, 1]]);
});

test("chimney drop: a miss counts as 60 seconds", () => {
  // A 20+60(miss)=80, B 30+35=65, C 33+32=65, D 50+50=100. B,C tie 1st (4). A 3rd (2). D 4th (1).
  const r = run(g("combined_time"), {
    A: { pair1: 20, pair2: 0, pair2_miss: true }, B: { pair1: 30, pair2: 35 }, C: { pair1: 33, pair2: 32 }, D: { pair1: 50, pair2: 50 },
  });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[3, 2], [1, 4], [1, 4], [4, 1]]);
});

test("touchdown: highest points, ties share", () => {
  // A 14, B 9, C 14, D 3 -> A,C 1st (4), B 3rd (2), D 4th (1).
  const r = run(g("points_high"), { A: { points: 14 }, B: { points: 9 }, C: { points: 14 }, D: { points: 3 } });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[1, 4], [3, 2], [1, 4], [4, 1]]);
});

test("cup tree: fastest time, equal times tie (compared to the hundredth)", () => {
  // D 29 -> 1st (4). A 31.5 and B 31.50 tie 2nd (3 each). C 40 -> 4th (1).
  const r = run(g("time_low"), { A: { time: 31.5 }, B: { time: 31.5 }, C: { time: 40 }, D: { time: 29 } });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[2, 3], [2, 3], [4, 1], [1, 4]]);
});

test("cup crush: most rounds won", () => {
  const r = run(g("rounds_won"), { A: { rounds: 3 }, B: { rounds: 1 }, C: { rounds: 0 }, D: { rounds: 2 } });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[1, 4], [3, 2], [4, 1], [2, 3]]);
});

test("finale counts double: 8, 6, 4 and 2", () => {
  const r = run(g("finish_order", { multiplier: 2 }), { A: { place: 3 }, B: { place: 1 }, C: { place: 4 }, D: { place: 2 } });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[3, 4], [1, 8], [4, 2], [2, 6]]);
});

test("three teams: 3, 2, 1 and the finale 6, 4, 2", () => {
  const a = run(g("points_high"), { A: { points: 5 }, B: { points: 9 }, C: { points: 1 } });
  assert.deepEqual([a.A, a.B, a.C], [[2, 2], [1, 3], [3, 1]]);
  const f = run(g("finish_order", { multiplier: 2 }), { A: { place: 2 }, B: { place: 1 }, C: { place: 3 } });
  assert.deepEqual([f.A, f.B, f.C], [[2, 4], [1, 6], [3, 2]]);
});

test("a three-way tie for first gives everyone first-place points", () => {
  const r = run(g("points_high"), { A: { points: 7 }, B: { points: 7 }, C: { points: 7 }, D: { points: 2 } });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[1, 4], [1, 4], [1, 4], [4, 1]]);
});

test("drag-into-order mode ranks by the order given", () => {
  const rules = g("time_low", { config: { rankMode: "order" } });
  const r = run(rules, { A: { place: 2 }, B: { place: 1 }, C: { place: 4 }, D: { place: 3 } });
  assert.deepEqual([r.A, r.B, r.C, r.D], [[2, 3], [1, 4], [4, 1], [3, 2]]);
});

test("no points until every team has a result", () => {
  const r = run(g("time_low"), { A: { time: 30 }, B: {}, C: { time: 40 }, D: { time: 50 } });
  assert.equal(r.complete, false);
  assert.deepEqual(r.A, [null, null]);
});

test("host override replaces the points for that team only", () => {
  const out = scoreGame(g("points_high"), [
    { teamId: "A", raw: { points: 9 } }, { teamId: "B", raw: { points: 5 }, overridePoints: 4 },
    { teamId: "C", raw: { points: 1 } }, { teamId: "D", raw: { points: 0 } },
  ]);
  assert.deepEqual(out.rows.map((r) => [r.rank, r.points]), [[1, 4], [2, 4], [3, 2], [4, 1]]);
});

test("time entry accepts minutes and seconds", () => {
  assert.equal(parseSeconds("62.5"), 62.5);
  assert.equal(parseSeconds("1:02.5"), 62.5);
  assert.equal(parseSeconds("abc"), null);
  assert.equal(parseSeconds(""), null);
});

test("standings add up across games, and ties share the better rank", () => {
  const teams = ["A", "B", "C", "D"].map((id, i) => ({ id, name: id, color: "sky" as const, position: i + 1 }));
  const games = [
    { id: "g1", position: 1, name: "One", scoring_type: "points_high" as const, multiplier: 1, config: null },
    { id: "g2", position: 2, name: "Two", scoring_type: "finish_order" as const, multiplier: 2, config: null },
  ];
  const res = (g: string, vals: Record<string, Raw>) => Object.entries(vals).map(([t, raw]) => ({ game_id: g, team_id: t, raw, override_points: null }));
  const s = computeStandings(teams, games, [
    ...res("g1", { A: { points: 9 }, B: { points: 5 }, C: { points: 5 }, D: { points: 1 } }), // 4,2,2,1 (B,C tie 2nd -> 3 each): A4 B3 C3 D1
    ...res("g2", { A: { place: 2 }, B: { place: 1 }, C: { place: 3 }, D: { place: 4 } }),     // 6,8,4,2 -> A6 B8 C4 D2
  ]);
  const t = Object.fromEntries(s.teams.map((x) => [x.id, [x.total, x.rank]]));
  assert.deepEqual(t, { A: [10, 2], B: [11, 1], C: [7, 3], D: [3, 4] });
  const half = computeStandings(teams, games, res("g1", { A: { points: 9 } }));
  assert.equal(half.teams.every((x) => x.total === 0), true);
});

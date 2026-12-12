import test from "node:test";
import assert from "node:assert/strict";
import { tallyVotes } from "./voteScore.ts";

const teams = [{ id: "A" }, { id: "B" }, { id: "C" }, { id: "D" }];
const pts = (t: ReturnType<typeof tallyVotes<{ id: string }>>) => Object.fromEntries(t.map((x) => [x.id, x.points]));

test("everyone guesses right: guessers get 1 each, drinking team gets nothing", () => {
  const rounds = [{ id: "r1", drinking_team_id: "A", lemon_player_id: "p1", status: "revealed" }];
  const votes = ["B", "C", "D"].map((g) => ({ round_id: "r1", guessing_team_id: g, chosen_player_id: "p1" }));
  assert.deepEqual(pts(tallyVotes(teams, rounds, votes)), { A: 0, B: 1, C: 1, D: 1 });
});

test("two teams fooled: drinking team gets 2, the right team gets 1", () => {
  const rounds = [{ id: "r1", drinking_team_id: "A", lemon_player_id: "p1", status: "revealed" }];
  const votes = [
    { round_id: "r1", guessing_team_id: "B", chosen_player_id: "p1" },
    { round_id: "r1", guessing_team_id: "C", chosen_player_id: "p2" },
    { round_id: "r1", guessing_team_id: "D", chosen_player_id: "p3" },
  ];
  assert.deepEqual(pts(tallyVotes(teams, rounds, votes)), { A: 2, B: 1, C: 0, D: 0 });
});

test("a team that never guessed counts as fooled", () => {
  const rounds = [{ id: "r1", drinking_team_id: "A", lemon_player_id: "p1", status: "revealed" }];
  const votes = [{ round_id: "r1", guessing_team_id: "B", chosen_player_id: "p1" }];
  assert.deepEqual(pts(tallyVotes(teams, rounds, votes)), { A: 2, B: 1, C: 0, D: 0 });
});

test("unrevealed rounds score nothing; rounds add up across teams", () => {
  const rounds = [
    { id: "r1", drinking_team_id: "A", lemon_player_id: "p1", status: "revealed" },
    { id: "r2", drinking_team_id: "B", lemon_player_id: "q1", status: "revealed" },
    { id: "r3", drinking_team_id: "C", lemon_player_id: "z1", status: "open" },
  ];
  const votes = [
    { round_id: "r1", guessing_team_id: "B", chosen_player_id: "p1" }, // B right
    { round_id: "r1", guessing_team_id: "C", chosen_player_id: "p9" }, // fooled
    { round_id: "r1", guessing_team_id: "D", chosen_player_id: "p9" }, // fooled
    { round_id: "r2", guessing_team_id: "A", chosen_player_id: "q1" }, // A right
    { round_id: "r2", guessing_team_id: "C", chosen_player_id: "q1" }, // C right
    { round_id: "r2", guessing_team_id: "D", chosen_player_id: "q7" }, // fooled
    { round_id: "r3", guessing_team_id: "A", chosen_player_id: "z1" }, // not revealed
  ];
  // A: fooled 2 teams (r1) + right (r2) = 3. B: right (r1) + fooled 1 (r2) = 2. C: right (r2) = 1. D: 0.
  assert.deepEqual(pts(tallyVotes(teams, rounds, votes)), { A: 3, B: 2, C: 1, D: 0 });
});

test("three teams", () => {
  const t3 = [{ id: "A" }, { id: "B" }, { id: "C" }];
  const rounds = [{ id: "r1", drinking_team_id: "A", lemon_player_id: "p1", status: "revealed" }];
  const votes = [
    { round_id: "r1", guessing_team_id: "B", chosen_player_id: "p2" },
    { round_id: "r1", guessing_team_id: "C", chosen_player_id: "p1" },
  ];
  assert.deepEqual(pts(tallyVotes(t3, rounds, votes)), { A: 1, B: 0, C: 1 });
});

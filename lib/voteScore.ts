// Naughty or Nice Shots scoring. Pure, so it can be checked by hand.
export type VoteTeamLite = { id: string };
export type VoteRound = { id: string; drinking_team_id: string; lemon_player_id: string | null; status: string };
export type VoteGuess = { round_id: string; guessing_team_id: string; chosen_player_id: string };

/** Points so far. Each right guess earns its team 1; the drinking team earns
 *  1 for every other team that did not guess the lemon player. A team that
 *  did not vote at all counts as fooled. */
export function tallyVotes<T extends VoteTeamLite>(teams: T[], rounds: VoteRound[], votes: VoteGuess[]): (T & { points: number })[] {
  const pts = new Map(teams.map((t) => [t.id, 0]));
  for (const r of rounds) {
    if (r.status !== "revealed" || !r.lemon_player_id || !pts.has(r.drinking_team_id)) continue;
    for (const g of teams) {
      if (g.id === r.drinking_team_id) continue;
      const v = votes.find((x) => x.round_id === r.id && x.guessing_team_id === g.id);
      const right = v?.chosen_player_id === r.lemon_player_id;
      pts.set(right ? g.id : r.drinking_team_id, (pts.get(right ? g.id : r.drinking_team_id) ?? 0) + 1);
    }
  }
  return teams.map((t) => ({ ...t, points: pts.get(t.id) ?? 0 }));
}


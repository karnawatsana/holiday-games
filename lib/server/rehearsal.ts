import "server-only";
import { admin } from "@/lib/supabase/admin";
import { SCORING, type ScoringType } from "@/lib/scoring";
import { activeTeams, persistGame } from "./results";
import { syncResults } from "./vote";

const NAMES = ["Asha", "Ravi", "Meera", "Karan", "Neha", "Arjun", "Priya", "Vikram", "Sana", "Dev", "Isha", "Rohan", "Tara", "Nikhil"];
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = <T,>(x: T[]) => x.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

export async function rehearsalInfo() {
  const db = admin();
  const [{ count }, { data: games }] = await Promise.all([
    db.from("players").select("*", { count: "exact", head: true }).eq("is_fake", true),
    db.from("games").select("id,config"),
  ]);
  return { players: count ?? 0, games: (games ?? []).filter((g) => g.config?.rehearsal).length };
}

/** 14 practice players spread over the teams in play, already "joined". */
export async function addPracticePlayers() {
  const db = admin();
  const { count } = await db.from("players").select("*", { count: "exact", head: true }).eq("is_fake", true);
  if (count) return; // already added: a second tap does nothing
  const teams = await activeTeams();
  const now = new Date().toISOString();
  await db.from("players").insert(
    NAMES.map((n, i) => ({ name: `${n} (practice)`, team_id: teams[i % teams.length].id, is_captain: i < teams.length, is_fake: true, joined_at: now })),
  );
}

function randomRaw(type: ScoringType, key: string, kind: string) {
  if (kind === "seconds") return key.startsWith("pair") ? rnd(100, 600) / 10 : rnd(200, 1200) / 10;
  if (key === "count") return rnd(2, 15);
  if (key === "torn") return rnd(0, 3);
  if (key === "rounds") return rnd(0, 4);
  return rnd(5, 30);
}

/** Random results for every game that has none yet. Real results are never touched. */
export async function addRandomResults() {
  const db = admin();
  const teams = await activeTeams();
  const [{ data: games }, { data: existing }, { data: players }] = await Promise.all([
    db.from("games").select("*").order("position"),
    db.from("results").select("game_id"),
    db.from("players").select("id,team_id").in("team_id", teams.map((t) => t.id)),
  ]);
  const hasResults = new Set((existing ?? []).map((r) => r.game_id));
  const byTeam = (id: string) => (players ?? []).filter((p) => p.team_id === id);

  await Promise.all(
    (games ?? []).filter((g) => !hasResults.has(g.id)).map(async (g) => {
      const type = g.scoring_type as ScoringType;
      const flagged = { ...(g.config ?? {}), rehearsal: true };

      if (type === "vote") {
        if (teams.some((t) => byTeam(t.id).length === 0)) return; // every team needs a player to drink
        await db.from("vote_rounds").delete().eq("game_id", g.id);
        const { data: made } = await db
          .from("vote_rounds")
          .insert(teams.map((t) => ({ game_id: g.id, drinking_team_id: t.id, lemon_player_id: byTeam(t.id)[rnd(0, byTeam(t.id).length - 1)].id, status: "revealed" })))
          .select("id,drinking_team_id");
        const votes = (made ?? []).flatMap((r) =>
          teams.filter((o) => o.id !== r.drinking_team_id).map((o) => ({ round_id: r.id, guessing_team_id: o.id, chosen_player_id: byTeam(r.drinking_team_id)[rnd(0, byTeam(r.drinking_team_id).length - 1)].id })),
        );
        await db.from("votes").insert(votes);
        await db.from("games").update({ config: flagged }).eq("id", g.id);
        await syncResults(g.id);
        return;
      }

      const order = shuffle(teams);
      const rows = teams.map((t) => {
        const raw: Record<string, number | boolean> = {};
        if (type === "finish_order") raw.place = order.indexOf(t) + 1;
        else {
          for (const f of SCORING[type].fields) {
            if (f.kind === "flag") raw[f.key] = Math.random() < 0.15;
            else raw[f.key] = randomRaw(type, f.key, f.kind);
          }
          // a missed pair has no time
          for (const k of ["pair1", "pair2"]) if (raw[`${k}_miss`] === true) delete raw[k];
        }
        return { game_id: g.id, team_id: t.id, raw };
      });
      await db.from("results").insert(rows);
      await db.from("games").update({ config: flagged }).eq("id", g.id);
      await persistGame(g.id);
    }),
  );
}

/** Removes the practice players and only the results this rehearsal made. */
export async function wipeRehearsal() {
  const db = admin();
  const { data: games } = await db.from("games").select("id,scoring_type,config");
  await Promise.all(
    (games ?? []).filter((x) => x.config?.rehearsal).map(async (g) => {
      const c = { ...(g.config ?? {}) } as Record<string, unknown>;
      delete c.rehearsal;
      delete c.voteRound;
      delete c.rankMode;
      await Promise.all([
        db.from("results").delete().eq("game_id", g.id),
        g.scoring_type === "vote" ? db.from("vote_rounds").delete().eq("game_id", g.id) : null,
        db.from("games").update({ config: c }).eq("id", g.id),
      ]);
    }),
  );
  // A real round that used a practice player as the lemon would block the delete: clear those first.
  const { data: fakes } = await db.from("players").select("id").eq("is_fake", true);
  const ids = (fakes ?? []).map((p) => p.id);
  if (ids.length) {
    await db.from("vote_rounds").delete().in("lemon_player_id", ids);
    await db.from("players").delete().eq("is_fake", true);
  }
}

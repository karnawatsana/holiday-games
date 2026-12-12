import "server-only";
import { admin } from "@/lib/supabase/admin";
import { FINALE_CLUE } from "@/lib/config";
import { autoHintOpen, elapsedMs, finalWord, lettersFilled, suggestOrder } from "@/lib/finale";
import { activeTeams } from "./results";
import type { PlayerRow } from "./auth";
import type { FinalePhone, FinaleStatus, HostFinale } from "@/lib/types";

type Riddle = { id: string; position: number; text: string; answers: string[]; hint: string; letter: string };
type Progress = { team_id: string; riddle_id: string; solved_at: string | null; hint_released: boolean; misses: number; locked_until: string | null };
type FT = { team_id: string; letters: string; final_locked_until: string | null; finished_at: string | null; finish_rank: number | null };

const ms = (v: string | null | undefined) => (v ? new Date(v).getTime() : null);

/** The finale game, and when it was paused (stored on the game, not secret). */
export async function finaleGame() {
  const { data } = await admin().from("games").select("id,config,status,show_to_players").eq("is_finale", true).order("position").limit(1).maybeSingle();
  return data as { id: string; config: Record<string, unknown> | null; status: string; show_to_players: boolean } | null;
}

export async function loadFinale() {
  const db = admin();
  const [{ data: ev }, game, teams, { data: riddles }, { data: prog }, { data: ft }] = await Promise.all([
    db.from("event").select("*").eq("id", 1).single(),
    finaleGame(),
    activeTeams(),
    db.from("riddles").select("*").order("position"),
    db.from("riddle_progress").select("*"),
    db.from("finale_teams").select("*"),
  ]);
  const now = Date.now();
  const status = (ev?.finale_status ?? "idle") as FinaleStatus;
  const startedAt = ms(ev?.finale_started_at);
  const pausedAt = typeof game?.config?.finalePausedAt === "number" ? (game.config.finalePausedAt as number) : null;
  const elapsed = status === "idle" ? 0 : elapsedMs(startedAt, status === "paused" ? pausedAt : null, now);
  return {
    now, status, startedAt, pausedAt, elapsed, game, teams,
    autoMinutes: (ev?.hint_auto_minutes as number | null) ?? null,
    clueReleased: !!ev?.final_clue_released,
    riddles: (riddles ?? []) as Riddle[],
    prog: (prog ?? []) as Progress[],
    ft: (ft ?? []) as FT[],
  };
}
export type FinaleData = Awaited<ReturnType<typeof loadFinale>>;

const hintIsOpen = (f: FinaleData, p: Progress | undefined) =>
  f.status !== "idle" && !p?.solved_at && (!!p?.hint_released || autoHintOpen(f.elapsed, f.autoMinutes));

/** What one phone may see. Hints are included only once they are available to its team. */
export function phoneView(f: FinaleData, teamId: string | null): FinalePhone {
  const mine = teamId ? f.ft.find((x) => x.team_id === teamId) : undefined;
  const slots = f.riddles.length;
  const letters = (mine?.letters ?? "").padEnd(slots, ".").slice(0, slots);
  const clueOpen = f.clueReleased || lettersFilled(letters) >= slots;
  return {
    serverNow: f.now,
    status: f.status,
    teamId,
    slots,
    letters,
    clue: clueOpen && f.status !== "idle" && teamId ? FINALE_CLUE : null,
    riddles: f.riddles.map((r) => {
      const p = teamId ? f.prog.find((x) => x.team_id === teamId && x.riddle_id === r.id) : undefined;
      const solved = !!p?.solved_at;
      const open = hintIsOpen(f, p);
      const lockedUntil = ms(p?.locked_until);
      return {
        id: r.id,
        n: r.position,
        text: f.status === "idle" ? null : r.text,
        state: f.status === "idle" ? "locked" : solved ? "solved" : open ? "hint" : "open",
        hint: open ? r.hint : null,
        lockedUntil: lockedUntil && lockedUntil > f.now ? lockedUntil : null,
      };
    }),
    final: {
      lockedUntil: (() => { const t = ms(mine?.final_locked_until); return t && t > f.now ? t : null; })(),
      finishedAt: ms(mine?.finished_at),
      rank: mine?.finish_rank ?? null,
    },
  };
}

/** Teams hidden? Then a phone does not know its team, so it cannot play yet. */
export async function playerTeam(p: PlayerRow) {
  if (!p.team_id) return null;
  const { data: ev } = await admin().from("event").select("hide_teams,teams_revealed").eq("id", 1).single();
  return ev?.hide_teams && !ev?.teams_revealed ? null : p.team_id;
}

export async function hostView(): Promise<HostFinale> {
  const f = await loadFinale();
  const confirmed = f.game
    ? ((await admin().from("results").select("team_id").eq("game_id", f.game.id)).data ?? []).length > 0
    : false;
  const teams = f.teams.map((t) => {
    const x = f.ft.find((r) => r.team_id === t.id);
    return {
      id: t.id,
      name: t.name,
      color: t.color,
      letters: (x?.letters ?? "").padEnd(f.riddles.length, ".").slice(0, f.riddles.length),
      finishedAt: ms(x?.finished_at),
      finishRank: x?.finish_rank ?? null,
      lockedUntil: ms(x?.final_locked_until),
      cells: f.riddles.map((r) => {
        const p = f.prog.find((y) => y.team_id === t.id && y.riddle_id === r.id);
        return { riddleId: r.id, solvedAt: ms(p?.solved_at), hintReleased: !!p?.hint_released, hintOpen: hintIsOpen(f, p), misses: p?.misses ?? 0 };
      }),
    };
  });
  return {
    serverNow: f.now,
    gameId: f.game?.id ?? null,
    status: f.status,
    startedAt: f.startedAt,
    elapsedMs: f.elapsed,
    autoHintMinutes: f.autoMinutes,
    clueReleased: f.clueReleased,
    word: finalWord(f.riddles),
    riddles: f.riddles,
    teams,
    order: suggestOrder(
      teams.map((t, i) => ({
        id: t.id,
        finishedAt: t.finishedAt,
        solved: t.cells.filter((c) => c.solvedAt).length,
        letters: lettersFilled(t.letters),
        position: i,
      })),
    ),
    confirmed,
  };
}

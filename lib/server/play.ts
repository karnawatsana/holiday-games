import "server-only";
import { admin } from "@/lib/supabase/admin";
import { toGameRow } from "./results";
import { BANNER_SECONDS } from "./board";
import type { HostPlayState, PlayState, TimerState } from "@/lib/types";

type EventRow = { phase?: string; current_game_id?: string | null; timer_ends_at?: string | null; timer_paused_ms?: number | null };

export const timerOf = (ev: EventRow | null): TimerState | null =>
  ev?.timer_ends_at || ev?.timer_paused_ms != null
    ? { endsAt: ev.timer_ends_at ? new Date(ev.timer_ends_at).getTime() : null, pausedMs: ev.timer_paused_ms ?? null }
    : null;

/** The newest banner, if it is still fresh. */
export async function freshAnnouncement() {
  const { data } = await admin().from("announcements").select("id,message,created_at").order("created_at", { ascending: false }).limit(1);
  const a = data?.[0];
  return a && Date.now() - new Date(a.created_at).getTime() < BANNER_SECONDS * 1000 ? { id: a.id as string, message: a.message as string } : null;
}

/** What a phone shows on its Play tab. A game the host has hidden stays hidden. */
export async function playState(): Promise<PlayState> {
  const db = admin();
  const [{ data: ev }, { data: games }] = await Promise.all([
    db.from("event").select("*").eq("id", 1).single(),
    db.from("games").select("id,name,rules,prepare,is_finale,show_to_players,status,position,scoring_type").order("position"),
  ]);
  const cur = (games ?? []).find((g) => g.id === ev?.current_game_id && g.show_to_players) ?? null;
  const upcoming = (games ?? []).filter((g) => g.status === "upcoming" && g.id !== ev?.current_game_id);
  const next = upcoming.find((g) => g.show_to_players) ?? null;
  return {
    serverNow: Date.now(),
    phase: (ev?.phase ?? "before") as PlayState["phase"],
    game: cur ? { id: cur.id, name: cur.name, rules: cur.rules ?? "", prepare: cur.prepare ?? "", isFinale: !!cur.is_finale, isVote: cur.scoring_type === "vote" } : null,
    timer: cur ? timerOf(ev) : null,
    nextGame: next?.name ?? null,
    gamesLeft: upcoming.length,
  };
}

export async function hostPlay(): Promise<HostPlayState> {
  const db = admin();
  const [{ data: ev }, { data: games }, { data: ann }] = await Promise.all([
    db.from("event").select("*").eq("id", 1).single(),
    db.from("games").select("*").order("position"),
    db.from("announcements").select("id,message,created_at").order("created_at", { ascending: false }).limit(5),
  ]);
  return {
    serverNow: Date.now(),
    phase: (ev?.phase ?? "before") as HostPlayState["phase"],
    currentGameId: ev?.current_game_id ?? null,
    timer: timerOf(ev),
    games: (games ?? []).map(toGameRow),
    announcements: (ann ?? []).map((a) => ({ id: a.id, message: a.message, createdAt: a.created_at })),
  };
}

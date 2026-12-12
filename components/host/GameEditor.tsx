"use client";
import { useState } from "react";
import { gameAct } from "@/lib/client/hostApi";
import { SCORING, SCORING_TYPES } from "@/lib/scoring";
import type { GameRow } from "@/lib/types";
import { Switch } from "./Switch";

type Runner = (fn: () => Promise<import("@/lib/types").HostGamesState>) => Promise<boolean>;

const input = "w-full rounded-2xl border-2 border-navy/30 bg-cream px-4 py-2 text-lg";

/** Edit one game. Rules and scoring are data, so nothing here needs code changes. */
export function GameEditor({ game, run, busy, onClose }: { game: GameRow; run: Runner; busy: boolean; onClose: () => void }) {
  const [f, setF] = useState({
    name: game.name,
    rules: game.rules,
    prepare: game.prepare,
    scoringType: game.scoringType,
    multiplier: String(game.multiplier),
    timer: game.timerSeconds == null ? "" : String(game.timerSeconds),
    penalty: String(game.config.penaltySeconds ?? 10),
    miss: String(game.config.missSeconds ?? 60),
    isFinale: game.isFinale,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const [confirm, setConfirm] = useState(false);

  async function save() {
    const ok = await run(() =>
      gameAct({
        type: "saveGame",
        id: game.id,
        fields: {
          name: f.name,
          rules: f.rules,
          prepare: f.prepare,
          scoringType: f.scoringType,
          multiplier: Number(f.multiplier),
          timerSeconds: f.timer.trim() === "" ? null : Number(f.timer),
          isFinale: f.isFinale,
          config: { penaltySeconds: Number(f.penalty), missSeconds: Number(f.miss) },
        },
      }),
    );
    if (ok) onClose();
  }

  return (
    <div className="mt-4 flex flex-col gap-4 border-t border-navy/20 pt-4">
      <label className="flex flex-col gap-1 text-base">Name<input className={input} value={f.name} maxLength={80} onChange={(e) => set("name", e.target.value)} /></label>
      <label className="flex flex-col gap-1 text-base">Rules shown to players<textarea className={input} rows={4} value={f.rules} onChange={(e) => set("rules", e.target.value)} /></label>
      <label className="flex flex-col gap-1 text-base">What to prepare<input className={input} value={f.prepare} onChange={(e) => set("prepare", e.target.value)} /></label>
      <label className="flex flex-col gap-1 text-base">
        How it is scored
        <select className={input} value={f.scoringType} onChange={(e) => set("scoringType", e.target.value as GameRow["scoringType"])}>
          {SCORING_TYPES.map((t) => <option key={t} value={t}>{SCORING[t].label}</option>)}
        </select>
        <span className="text-sm opacity-80">{SCORING[f.scoringType].summary}</span>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-base">Points multiplier<input className={input} inputMode="numeric" value={f.multiplier} onChange={(e) => set("multiplier", e.target.value)} /></label>
        <label className="flex flex-col gap-1 text-base">Timer, seconds (optional)<input className={input} inputMode="numeric" value={f.timer} onChange={(e) => set("timer", e.target.value)} /></label>
        {f.scoringType === "time_with_penalty" && (
          <label className="flex flex-col gap-1 text-base">Seconds per mistake<input className={input} inputMode="decimal" value={f.penalty} onChange={(e) => set("penalty", e.target.value)} /></label>
        )}
        {f.scoringType === "combined_time" && (
          <label className="flex flex-col gap-1 text-base">Seconds for a miss<input className={input} inputMode="decimal" value={f.miss} onChange={(e) => set("miss", e.target.value)} /></label>
        )}
      </div>
      <Switch label="This is the finale" hint="The finale is the last game and runs on team screens." on={f.isFinale} onChange={(v) => set("isFinale", v)} />
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={save} className="btn label min-h-12 rounded-full bg-pine px-6 text-base text-cream disabled:opacity-50">Save game</button>
        <button onClick={onClose} className="btn label min-h-12 rounded-full border-2 border-navy px-6 text-base">Cancel</button>
        {!confirm ? (
          <button onClick={() => setConfirm(true)} className="btn label ml-auto min-h-12 rounded-full border-2 border-cranberry px-5 text-base text-cranberry">Delete game</button>
        ) : (
          <button disabled={busy} onClick={() => run(() => gameAct({ type: "deleteGame", id: game.id }))} className="btn label ml-auto min-h-12 rounded-full bg-cranberry px-5 text-base text-cream">
            Tap again: delete it and its results
          </button>
        )}
      </div>
    </div>
  );
}

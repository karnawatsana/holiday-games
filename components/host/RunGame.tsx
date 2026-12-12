"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Countdown } from "@/components/Countdown";
import { playAct } from "@/lib/client/hostApi";
import { useHostPlay } from "./useHostPlay";

const btn = "btn label min-h-12 rounded-full px-5 text-base disabled:opacity-50";

export function RunGame() {
  const p = useHostPlay();
  const d = p.data;
  const [pick, setPick] = useState("");
  const [mins, setMins] = useState<string | null>(null);
  const current = d?.games.find((g) => g.id === d.currentGameId) ?? null;
  const selected = d?.games.find((g) => g.id === (pick || d?.currentGameId || d?.games.find((g) => g.status !== "done")?.id));
  // Until the host types, show the game's own timer length.
  const minsShown = mins ?? (current?.timerSeconds ? String(Math.round((current.timerSeconds / 60) * 10) / 10) : "");

  if (!d) return <Card title="Run the game"><p className="text-lg">Loading…</p></Card>;
  const seconds = Math.round(parseFloat(minsShown) * 60);
  const timer = d.timer;
  const running = !!timer?.endsAt;
  const paused = timer?.pausedMs != null;

  return (
    <Card title="Run the game">
      <div className="flex flex-col gap-4">
        {current ? (
          <p className="text-xl">
            <span className="label text-sm">{current.isFinale ? "Finale is live" : "Now playing"}</span>
            <br />
            <strong className="display text-3xl">{current.name}</strong>
            {!current.showToPlayers && <span className="mt-1 block text-base">Hidden from players. Switch it on in Games.</span>}
          </p>
        ) : (
          <p className="text-xl">No game is live. Pick one and start it.</p>
        )}

        <label className="flex flex-col gap-1 text-lg">
          <span className="font-semibold">Game</span>
          <select
            className="min-h-12 rounded-xl border-2 border-navy bg-cream px-3 text-lg"
            value={selected?.id ?? ""}
            onChange={(e) => setPick(e.target.value)}
          >
            {d.games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.position}. {g.name}
                {g.status === "done" ? " (done)" : g.status === "live" ? " (live)" : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-3">
          <button
            className={`${btn} bg-pine text-cream`}
            disabled={p.busy || !selected || selected.id === d.currentGameId}
            onClick={() => p.run(() => playAct({ type: "startGame", id: selected!.id }))}
          >
            {selected?.id === d.currentGameId ? "Live now" : "Start game"}
          </button>
          {current && (
            <button className={`${btn} border-2 border-navy`} disabled={p.busy} onClick={() => p.run(() => playAct({ type: "finishGame", id: current.id }))}>
              Finish game
            </button>
          )}
        </div>

        {current && (
          <div className="flex flex-col gap-3 border-t-2 border-navy/20 pt-4">
            <p className="label text-sm">Timer</p>
            {timer ? (
              <div className="text-navy">
                <Countdown endsAt={timer.endsAt} pausedMs={timer.pausedMs} skew={p.skew} sizeClass="text-6xl" warnClass="text-cranberry" />
              </div>
            ) : (
              <label className="flex items-center gap-3 text-lg">
                <span className="font-semibold">Minutes</span>
                <input
                  inputMode="decimal"
                  className="min-h-12 w-24 rounded-xl border-2 border-navy bg-cream px-3 text-lg"
                  value={minsShown}
                  onChange={(e) => setMins(e.target.value)}
                  placeholder="5"
                />
              </label>
            )}
            <div className="flex flex-wrap gap-3">
              {!timer && (
                <button
                  className={`${btn} bg-pine text-cream`}
                  disabled={p.busy || !(seconds > 0)}
                  onClick={() => p.run(() => playAct({ type: "timerStart", seconds }))}
                >
                  Start timer
                </button>
              )}
              {running && (
                <button className={`${btn} bg-pine text-cream`} disabled={p.busy} onClick={() => p.run(() => playAct({ type: "timerPause" }))}>
                  Pause
                </button>
              )}
              {paused && (
                <button className={`${btn} bg-pine text-cream`} disabled={p.busy} onClick={() => p.run(() => playAct({ type: "timerResume" }))}>
                  Resume
                </button>
              )}
              {timer && (
                <>
                  <button className={`${btn} border-2 border-navy`} disabled={p.busy} onClick={() => p.run(() => playAct({ type: "timerAdd", seconds: 60 }))}>
                    +1 min
                  </button>
                  <button className={`${btn} border-2 border-navy`} disabled={p.busy} onClick={() => p.run(() => playAct({ type: "timerStop" }))}>
                    Stop timer
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        {p.error && <p role="alert" className="text-lg font-semibold text-cranberry">{p.error}</p>}
      </div>
    </Card>
  );
}

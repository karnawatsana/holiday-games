"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Switch } from "./Switch";
import { ApiError } from "@/lib/client/api";
import { eventAct, fetchHostEvent } from "@/lib/client/hostApi";
import { useLive } from "@/lib/client/useLive";

const TABLES = ["event", "players", "games", "results"];
const btn = "btn label inline-flex min-h-12 items-center rounded-full px-5 text-base disabled:opacity-50";
const link = `${btn} border-2 border-navy`;

export function EventConsole() {
  const live = useLive(fetchHostEvent, TABLES);
  const v = live.data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [word, setWord] = useState("");
  const [signOut, setSignOut] = useState(false);

  async function run(body: Record<string, unknown>) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      live.setData(await eventAct(body));
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (!v) return <p className="text-lg">Loading…</p>;
  const hasRehearsal = v.rehearsal.players > 0 || v.rehearsal.games > 0;

  return (
    <div className="flex flex-col gap-5">
      <Card title="The ending">
        <p className="text-lg">
          {v.phase === "finished"
            ? "The event is finished. Every phone and the big screen show the podium."
            : "When the last game is scored, finish the event. Every phone and the big screen switch to the podium with confetti."}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          {v.phase !== "finished" ? (
            <button
              className={`${btn} bg-pine text-cream`}
              disabled={busy}
              onClick={() => (confirmEnd ? (setConfirmEnd(false), run({ type: "endEvent" })) : setConfirmEnd(true))}
            >
              {confirmEnd ? "Tap again: show the podium" : "Finish the event"}
            </button>
          ) : (
            <button className={`${btn} border-2 border-navy`} disabled={busy} onClick={() => run({ type: "reopenEvent" })}>Go back to the games</button>
          )}
          <a className={link} href="/board" target="_blank" rel="noreferrer">Open big screen</a>
        </div>
      </Card>

      <Card title="Rehearsal">
        <p className="text-lg">
          Try the whole day first. Practice players are 14 made-up people on your teams. Random results fill every game that has no results yet.
          They never touch results you have entered yourself.
        </p>
        <p className="mt-2 text-lg font-semibold" role="status">
          {hasRehearsal ? `Rehearsal is on: ${v.rehearsal.players} practice players, random results in ${v.rehearsal.games} games.` : "No rehearsal data right now."}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button className={`${btn} bg-pine text-cream`} disabled={busy || v.rehearsal.players > 0} onClick={() => run({ type: "rehearsalPlayers" })}>Add 14 practice players</button>
          <button className={`${btn} border-2 border-navy`} disabled={busy} onClick={() => run({ type: "rehearsalResults" })}>Add random results</button>
          <button
            className={`${btn} border-2 border-navy`}
            disabled={busy || !hasRehearsal}
            onClick={() => (confirmWipe ? (setConfirmWipe(false), run({ type: "rehearsalWipe" })) : setConfirmWipe(true))}
          >
            {confirmWipe ? "Tap again: wipe rehearsal" : "Wipe rehearsal"}
          </button>
        </div>
      </Card>

      <Card title="Export">
        <p className="text-lg">Download the results when the day is done.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a className={link} href="/api/host/export?kind=results" download>Results (CSV)</a>
          <a className={link} href="/api/host/export?kind=standings" download>Scoreboard (CSV)</a>
          <a className={link} href="/api/host/export?kind=players" download>People (CSV)</a>
          <a className={link} href="/api/host/export?kind=json" download>Everything (JSON)</a>
        </div>
      </Card>

      <Card title="Reset the event">
        <p className="text-lg">
          Clears every score, vote, finale answer, banner and practice player, and puts all games back to waiting. Your roster, teams and riddles stay.
          This cannot be undone, so export first.
        </p>
        <div className="mt-3 flex flex-col gap-3">
          <Switch label="Also sign everyone out" hint="They will rejoin by name on their phones." on={signOut} onChange={setSignOut} />
          <label className="flex flex-col gap-1 text-lg">
            <span className="font-semibold">Type RESET to confirm</span>
            <input className="min-h-12 w-40 rounded-xl border-2 border-navy bg-cream px-3 text-lg" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
          </label>
          <button
            className={`${btn} self-start border-2 border-navy`}
            disabled={busy || word !== "RESET"}
            onClick={async () => { if (await run({ type: "resetEvent", confirm: word, signOut })) setWord(""); }}
          >
            Reset the event
          </button>
        </div>
      </Card>
      {error && <p role="alert" className="rounded-2xl bg-cream px-4 py-3 text-lg font-semibold text-cranberry">{error}</p>}
    </div>
  );
}

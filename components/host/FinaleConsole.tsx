"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Switch } from "./Switch";
import { ApiError } from "@/lib/client/api";
import { fetchHostFinale, finaleAct } from "@/lib/client/hostApi";
import { useLive } from "@/lib/client/useLive";
import { colorVar, onColor } from "@/lib/teamColor";
import type { HostFinale } from "@/lib/types";

type View = HostFinale & { skew: number };
const fetchView = async (): Promise<View> => {
  const d = await fetchHostFinale();
  return { ...d, skew: d.serverNow - Date.now() };
};
const TABLES = ["event", "riddle_progress", "finale_teams", "games", "results"];
const btn = "btn label min-h-12 rounded-full px-5 text-base disabled:opacity-50";
const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const STATUS = { idle: "Not started", running: "Running", paused: "Paused", done: "Finished" } as const;

export function FinaleConsole() {
  const live = useLive(fetchView, TABLES);
  const v = live.data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [minutes, setMinutes] = useState("5");
  const [custom, setCustom] = useState<string[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  async function run(body: Record<string, unknown>) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      const d = await finaleAct(body);
      live.setData({ ...d, skew: d.serverNow - Date.now() });
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (!v) return <p className="text-lg">Loading the finale…</p>;
  if (!v.gameId) return <p className="text-lg">There is no finale game. Add one in Games and tick &quot;finale&quot;.</p>;

  const elapsed = v.status === "running" && v.startedAt ? now + v.skew - v.startedAt : v.elapsedMs;
  const order = custom && custom.length === v.teams.length && v.teams.every((t) => custom.includes(t.id)) ? custom : v.order;
  const team = (id: string) => v.teams.find((t) => t.id === id)!;
  const move = (i: number, d: number) => {
    const next = [...order];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setCustom(next);
  };
  const autoOn = v.autoHintMinutes != null;

  return (
    <div className="flex flex-col gap-5">
      <Card title="Clue Chase">
        <div className="flex flex-col gap-4">
          <p className="text-xl">
            <span className="label text-sm">{STATUS[v.status]}</span>
            <br />
            <strong className="display text-5xl tabular-nums">{clock(elapsed)}</strong>
          </p>
          <div className="flex flex-wrap gap-3">
            {v.status === "idle" && <button className={`${btn} bg-pine text-cream`} disabled={busy} onClick={() => run({ type: "start" })}>Start the finale</button>}
            {v.status === "running" && <button className={`${btn} bg-pine text-cream`} disabled={busy} onClick={() => run({ type: "pause" })}>Pause</button>}
            {v.status === "paused" && <button className={`${btn} bg-pine text-cream`} disabled={busy} onClick={() => run({ type: "resume" })}>Resume</button>}
            {v.status !== "idle" && (
              <button
                className={`${btn} border-2 border-navy`}
                disabled={busy}
                onClick={() => (confirmReset ? (setConfirmReset(false), run({ type: "reset" })) : setConfirmReset(true))}
              >
                {confirmReset ? "Tap again: erase progress" : "Reset finale"}
              </button>
            )}
          </div>
          <p className="text-base">Starting also puts the Clue Chase on every phone and the big screen.</p>
        </div>
      </Card>

      <Card title="Hints and final clue">
        <div className="flex flex-col gap-4">
          <Switch
            label="Release hints automatically"
            hint={autoOn ? `After ${v.autoHintMinutes} minutes of play (pauses do not count).` : "Off. Release hints yourself in the grid."}
            on={autoOn}
            disabled={busy}
            onChange={(on) => run({ type: "setAuto", minutes: on ? Math.max(1, Math.round(parseFloat(minutes)) || 5) : null })}
          />
          <label className="flex items-center gap-3 text-lg">
            <span className="font-semibold">Minutes</span>
            <input
              inputMode="numeric"
              className="min-h-12 w-24 rounded-xl border-2 border-navy bg-cream px-3 text-lg"
              value={autoOn ? String(v.autoHintMinutes) : minutes}
              onChange={(e) => {
                setMinutes(e.target.value);
                const n = Math.round(parseFloat(e.target.value));
                if (autoOn && n >= 1) run({ type: "setAuto", minutes: n });
              }}
            />
          </label>
          <Switch
            label="Release the final clue to every team"
            hint="Teams see it anyway once their word board is full."
            on={v.clueReleased}
            disabled={busy}
            onChange={(on) => run({ type: "releaseClue", value: on })}
          />
        </div>
      </Card>

      <Card title="Teams by riddle">
        <p className="mb-2 text-base">Tap a team&apos;s box to release that hint to that team. Use a column&apos;s button to release it to everyone.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-lg">
            <thead>
              <tr>
                <th className="p-1 text-left"><span className="label text-sm">Team</span></th>
                {v.riddles.map((r) => (
                  <th key={r.id} className="p-1 text-center">
                    <span className="display text-2xl">{r.position}</span>
                    <button
                      className="btn label mt-1 block min-h-12 w-full rounded-full border-2 border-navy px-1 text-xs"
                      disabled={busy || v.status === "idle"}
                      onClick={() => run({ type: "releaseHint", riddleId: r.id })}
                    >
                      Hint all
                    </button>
                  </th>
                ))}
                <th className="p-1 text-left"><span className="label text-sm">Word</span></th>
              </tr>
            </thead>
            <tbody>
              {v.teams.map((t) => (
                <tr key={t.id} className="border-t-2 border-navy/20 align-middle">
                  <td className="p-1">
                    <span className="label inline-block rounded-full border-2 border-navy px-2 py-1 text-xs" style={{ background: colorVar(t.color), color: onColor(t.color) }}>{t.name}</span>
                  </td>
                  {t.cells.map((c) => (
                    <td key={c.riddleId} className="p-1 text-center">
                      {c.solvedAt ? (
                        <span className="inline-block min-h-12 min-w-12 rounded-xl bg-pine px-1 py-2 text-base font-bold text-cream" aria-label="Solved">
                          ✓ {v.startedAt ? clock(c.solvedAt - v.startedAt) : ""}
                        </span>
                      ) : (
                        <button
                          className={`min-h-12 min-w-12 rounded-xl border-2 px-1 text-base ${c.hintOpen ? "border-navy bg-mustard font-semibold" : "border-navy/30"}`}
                          disabled={busy || v.status === "idle" || c.hintOpen}
                          aria-label={c.hintOpen ? "Hint released" : "Release hint to this team"}
                          onClick={() => run({ type: "releaseHint", riddleId: c.riddleId, teamId: t.id })}
                        >
                          {c.hintOpen ? "Hint" : c.misses ? `${c.misses}✗` : "·"}
                        </button>
                      )}
                    </td>
                  ))}
                  <td className="p-1 text-base">
                    <span className="display text-xl tracking-widest">{t.letters.split("").join(" ").replace(/\./g, "_")}</span>
                    <br />
                    {t.finishedAt ? (
                      <strong>Finished{t.finishRank ? ` #${t.finishRank}` : ""}{v.startedAt ? ` · ${clock(t.finishedAt - v.startedAt)}` : ""}</strong>
                    ) : t.lockedUntil && t.lockedUntil > now + v.skew ? (
                      <span>Locked out</span>
                    ) : (
                      <span className="opacity-70">Not finished</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Finish order">
        <p className="text-lg">First to lock in the final word is first. Fix the order if you need to, then confirm. This awards the double points.</p>
        <ol className="mt-3 flex flex-col gap-2">
          {order.map((id, i) => {
            const t = team(id);
            return (
              <li key={id} className="flex items-center gap-2 text-lg">
                <span className="display w-8 text-2xl">{i + 1}</span>
                <span className="label flex-1 rounded-full border-2 border-navy px-3 py-1 text-sm" style={{ background: colorVar(t.color), color: onColor(t.color) }}>{t.name}</span>
                <span className="w-24 text-base">{t.finishedAt && v.startedAt ? clock(t.finishedAt - v.startedAt) : "not yet"}</span>
                <button aria-label="Move up" className="min-h-12 min-w-12 text-2xl disabled:opacity-30" disabled={busy || i === 0} onClick={() => move(i, -1)}>↑</button>
                <button aria-label="Move down" className="min-h-12 min-w-12 text-2xl disabled:opacity-30" disabled={busy || i === order.length - 1} onClick={() => move(i, 1)}>↓</button>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className={`${btn} bg-pine text-cream`} disabled={busy || v.status === "idle"} onClick={async () => { if (await run({ type: "confirmOrder", order })) setCustom(null); }}>
            {v.confirmed ? "Confirm again" : "Confirm finish order"}
          </button>
          {v.confirmed && <span role="status" className="text-lg font-semibold">Points awarded.</span>}
        </div>
      </Card>

      <Card title="Riddles">
        <p className="mb-3 text-lg">Final word (host only): <strong className="display text-2xl tracking-widest">{v.word}</strong></p>
        <ul className="flex flex-col gap-4">
          {v.riddles.map((r) => (
            <RiddleEditor key={`${r.id}-${r.text}-${r.answers.join()}-${r.hint}-${r.letter}`} r={r} busy={busy} save={(f) => run({ type: "saveRiddle", id: r.id, ...f })} />
          ))}
        </ul>
      </Card>
      {error && <p role="alert" className="rounded-2xl bg-cream px-4 py-3 text-lg font-semibold text-cranberry">{error}</p>}
    </div>
  );
}

function RiddleEditor({ r, busy, save }: { r: HostFinale["riddles"][number]; busy: boolean; save: (f: Record<string, unknown>) => Promise<boolean> }) {
  const [text, setText] = useState(r.text);
  const [answers, setAnswers] = useState(r.answers.join(", "));
  const [hint, setHint] = useState(r.hint);
  const [letter, setLetter] = useState(r.letter);
  const f = "w-full rounded-xl border-2 border-navy/40 bg-cream px-3 py-2 text-lg";
  return (
    <li className="flex flex-col gap-2 border-t-2 border-navy/20 pt-3">
      <p className="label text-sm">Riddle {r.position}</p>
      <label className="text-base font-semibold">Riddle<textarea rows={3} className={f} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <label className="text-base font-semibold">Accepted answers (commas between)<input className={f} value={answers} onChange={(e) => setAnswers(e.target.value)} /></label>
      <label className="text-base font-semibold">Hint<input className={f} value={hint} onChange={(e) => setHint(e.target.value)} /></label>
      <label className="flex items-center gap-3 text-base font-semibold">Letter on the prop
        <input className="min-h-12 w-16 rounded-xl border-2 border-navy/40 bg-cream text-center text-xl uppercase" maxLength={1} value={letter} onChange={(e) => setLetter(e.target.value)} />
      </label>
      <button className={`${btn} self-start border-2 border-navy`} disabled={busy} onClick={() => save({ text, answers: answers.split(","), hint, letter })}>Save riddle {r.position}</button>
    </li>
  );
}

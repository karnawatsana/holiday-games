"use client";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { ApiError } from "@/lib/client/api";
import { fetchHostVote, voteAct } from "@/lib/client/hostApi";
import { useLive } from "@/lib/client/useLive";

const TABLES = ["event", "games", "teams", "players"];
const btn = "btn label min-h-12 rounded-full px-5 text-base disabled:opacity-50";
const STATUS: Record<string, string> = { none: "Not started", pending: "Lemon chosen", open: "Voting open", closed: "Voting closed", revealed: "Revealed" };

export function VoteConsole() {
  const live = useLive(fetchHostVote, TABLES);
  const v = live.data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState<string | null>(null);

  async function run(body: Record<string, unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      live.setData(await voteAct(body));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (!v) return <p className="text-lg">Loading the vote…</p>;
  if (!v.gameId) return <p className="text-lg">There is no Naughty or Nice game.</p>;
  const teamName = (id: string) => v.teams.find((t) => t.id === id)?.name ?? "";
  const playerName = (id: string) => v.teams.flatMap((t) => t.players).find((p) => p.id === id)?.name ?? "?";

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-2xl bg-mustard px-4 py-3 text-lg text-navy">
        Each team takes a turn drinking. Choose the lemon drinker, open voting, close it, then reveal. Points feed this game once every team has drunk. {v.complete ? "All rounds are done." : ""}
      </p>
      {v.teams.map((t) => {
        const r = v.rounds.find((x) => x.teamId === t.id);
        const status = r?.status ?? "none";
        const revealed = status === "revealed";
        const others = v.teams.filter((o) => o.id !== t.id);
        return (
          <Card key={t.id} color={t.color}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="display text-2xl">{t.name}</h3>
              <span className="label rounded-full border-2 border-navy px-3 py-1 text-sm">{STATUS[status]}{r?.isCurrent && status !== "revealed" ? " · on screen" : ""}</span>
            </div>
            {t.players.length === 0 ? (
              <p className="mt-2 text-lg">No players on this team yet.</p>
            ) : (
              <>
                <p className="label mt-3 text-sm">{revealed ? "The lemon was" : "Who got the lemon? (secret)"}</p>
                <ul className="mt-2 grid grid-cols-2 gap-2">
                  {t.players.map((p) => {
                    const on = r?.lemonPlayerId === p.id;
                    return (
                      <li key={p.id}>
                        <button
                          disabled={busy || revealed}
                          aria-pressed={on}
                          onClick={() => run({ type: "setLemon", teamId: t.id, playerId: p.id })}
                          className={`flex min-h-14 w-full items-center gap-2 rounded-2xl border-4 p-2 text-left text-lg font-semibold ${on ? "border-mustard bg-mustard/30" : "border-navy/20"}`}
                        >
                          <Avatar name={p.name} src={p.photoUrl} color={t.color} size={40} />
                          <span>{p.name}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            {(status === "open" || status === "closed" || revealed) && (
              <div className="mt-3">
                <p className="label text-sm">Guesses ({r!.votes.length} of {others.length})</p>
                <ul className="mt-1 text-lg">
                  {others.map((o) => {
                    const g = r!.votes.find((x) => x.teamId === o.id);
                    const right = g && g.playerId === r!.lemonPlayerId;
                    return (
                      <li key={o.id}>
                        {o.name}: {g ? playerName(g.playerId) : "no guess yet"}
                        {revealed && <strong>{right ? " · right" : " · fooled"}</strong>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-3">
              {!revealed && status !== "open" && (
                <button className={`${btn} bg-pine text-cream`} disabled={busy || !r?.lemonPlayerId} onClick={() => run({ type: "open", teamId: t.id })}>
                  {status === "closed" ? "Reopen voting" : "Open voting"}
                </button>
              )}
              {status === "open" && (
                <button className={`${btn} border-2 border-navy`} disabled={busy} onClick={() => run({ type: "close", teamId: t.id })}>Close voting</button>
              )}
              {(status === "open" || status === "closed") && (
                <button className={`${btn} bg-pine text-cream`} disabled={busy} onClick={() => run({ type: "reveal", teamId: t.id })}>Reveal</button>
              )}
              {revealed && (
                <button className={`${btn} border-2 border-navy`} disabled={busy} onClick={() => run({ type: "undoReveal", teamId: t.id })}>Undo reveal</button>
              )}
              {status !== "none" && (
                <button
                  className={`${btn} border-2 border-navy`}
                  disabled={busy}
                  onClick={() => (confirmReset === t.id ? (setConfirmReset(null), run({ type: "reset", teamId: t.id })) : setConfirmReset(t.id))}
                >
                  {confirmReset === t.id ? "Tap again to clear" : "Clear round"}
                </button>
              )}
            </div>
          </Card>
        );
      })}
      {error && <p role="alert" className="text-lg font-semibold">{error}</p>}
      <Card title="Vote points so far">
        <ul className="text-xl">
          {v.tally.map((t) => (
            <li key={t.id} className="flex justify-between"><span>{teamName(t.id)}</span><strong className="display text-2xl">{t.points}</strong></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

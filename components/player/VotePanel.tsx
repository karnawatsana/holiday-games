"use client";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Confetti } from "@/components/svg/Confetti";
import { api, ApiError } from "@/lib/client/api";
import { useLive } from "@/lib/client/useLive";
import { colorVar, onColor } from "@/lib/teamColor";
import type { VotePhone, VoteRoundPublic, VoteTally } from "@/lib/types";

const fetchVote = async () => (await api<{ vote: VotePhone | null }>("/api/vote")).vote;
const TABLES = ["event", "games"];

function Chip({ color, name }: { color: VoteRoundPublic["drinking"]["color"]; name: string }) {
  return (
    <span className="label inline-block rounded-full border-2 border-navy px-3 py-1 text-sm" style={{ background: colorVar(color), color: onColor(color) }}>
      {name}
    </span>
  );
}

function Tally({ tally, done, total }: { tally: VoteTally; done: number; total: number }) {
  if (done === 0) return null;
  return (
    <section>
      <h2 className="label text-sm">Vote points so far · {done} of {total} rounds</h2>
      <ul className="mt-2 flex flex-col gap-2">
        {[...tally].sort((a, b) => b.points - a.points).map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 text-xl">
            <Chip color={t.color} name={t.name} />
            <strong className="display text-3xl">{t.points}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The Naughty or Nice vote, shown inside the game card while that game is live. */
export function VotePanel() {
  const { data: v, setData } = useLive(fetchVote, TABLES);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  if (!v) return null;
  const r = v.round;

  async function guess(round: VoteRoundPublic, playerId: string) {
    if (busy || v?.myGuess === playerId) return;
    setBusy(playerId);
    setError("");
    try {
      const res = await api<{ vote: VotePhone | null }>("/api/vote", { method: "POST", body: JSON.stringify({ roundId: round.id, playerId }) });
      setData(res.vote);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (!r) {
    return (
      <div className="flex flex-col gap-4 text-navy">
        <p className="text-xl">The host will pick which team drinks first. Watch closely.</p>
        <Tally tally={v.tally} done={v.roundsDone} total={v.roundsTotal} />
      </div>
    );
  }

  const iDrink = v.myTeamId === r.drinking.id;
  const lemon = r.candidates.find((c) => c.id === r.lemonPlayerId);
  const canVote = r.status === "open" && !!v.myTeamId && !iDrink;
  const myRight = r.outcome?.find((o) => o.id === v.myTeamId)?.right;

  return (
    <div className="flex flex-col gap-4 text-navy">
      {r.status === "revealed" && myRight && <Confetti count={60} burstKey={1} />}
      <div>
        <p className="label text-sm">Drinking team</p>
        <p className="mt-1"><Chip color={r.drinking.color} name={r.drinking.name} /></p>
      </div>

      {r.status === "revealed" && lemon ? (
        <section role="status" className="flex flex-col items-center gap-2 rounded-[20px] border-4 border-mustard p-4 text-center">
          <Avatar name={lemon.name} src={lemon.photoUrl} color={r.drinking.color} size={96} />
          <p className="display text-3xl">{lemon.name}</p>
          <p className="text-xl font-semibold">got the lemon!</p>
        </section>
      ) : (
        <p className="text-xl">
          {iDrink
            ? "Your team is drinking. Keep a straight face!"
            : !v.myTeamId
              ? "You can vote once you are on a team."
              : r.status === "open"
                ? "Who got the lemon? Pick one drinker for your team. Any teammate can change it until voting closes."
                : "Voting is closed. The reveal is coming."}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-3">
        {r.candidates.map((c) => {
          const mine = v.myGuess === c.id;
          const isLemon = r.status === "revealed" && c.id === r.lemonPlayerId;
          return (
            <li key={c.id}>
              <button
                disabled={!canVote || !!busy}
                aria-pressed={mine}
                onClick={() => guess(r, c.id)}
                className={`flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-[20px] border-4 p-2 text-lg font-semibold ${
                  isLemon ? "border-mustard bg-mustard/30" : mine ? "border-pine bg-pine/10" : "border-navy/20"
                } disabled:opacity-100`}
              >
                <Avatar name={c.name} src={c.photoUrl} color={r.drinking.color} size={64} />
                <span>{c.name}</span>
                {mine && <span className="label text-xs text-pine">Your team&apos;s guess</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {r.status !== "revealed" && (
        <p className="text-lg" role="status">
          {r.votesIn} of {r.votesNeeded} teams have guessed.
        </p>
      )}
      {r.outcome && (
        <section>
          <h2 className="label text-sm">Who guessed right</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {r.outcome.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 text-xl">
                <Chip color={o.color} name={o.name} />
                <span className={o.right ? "font-bold text-pine" : ""}>{o.right ? "Right! +1" : "Fooled"}</span>
              </li>
            ))}
          </ul>
          {r.outcome.some((o) => !o.right) && (
            <p className="mt-2 text-lg">{r.drinking.name} gets +{r.outcome.filter((o) => !o.right).length} for fooling.</p>
          )}
        </section>
      )}
      {error && <p role="alert" className="text-lg font-semibold text-cranberry">{error}</p>}
      <Tally tally={v.tally} done={v.roundsDone} total={v.roundsTotal} />
    </div>
  );
}

"use client";
import { useState } from "react";
import { useStandings, ordinal } from "@/lib/client/useStandings";
import { usePlayerCtx } from "@/components/player/PlayerShell";
import { ScoreRow } from "@/components/ui/ScoreRow";
import { Mug } from "@/components/svg/Mug";

export default function ScoreboardPage() {
  const { data } = useStandings();
  const me = usePlayerCtx().data;
  const [open, setOpen] = useState<string | null>(null);

  if (!data) return <p className="py-10 text-center text-lg">One moment…</p>;
  const max = Math.max(1, ...data.teams.map((t) => t.total));
  const played = data.games.filter((g) => g.complete).length;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <h1 className="display text-4xl">
        Score<em className="text-mustard">board</em>
      </h1>
      <p className="label text-sm">{played === 0 ? "No games scored yet" : `${played} of ${data.games.length} games scored`}</p>

      {played === 0 && (
        <div className="flex items-center gap-4">
          <Mug size={64} />
          <p className="text-lg">Everyone starts level. Points appear here after the first game.</p>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {data.teams.map((t) => {
          const isOpen = open === t.id;
          const mine = me?.team?.id === t.id;
          return (
            <li key={t.id} className="rounded-[20px] border-2 border-transparent p-2" style={mine ? { borderColor: "var(--cream)" } : undefined}>
              <button
                aria-expanded={isOpen}
                aria-controls={`bd-${t.id}`}
                onClick={() => setOpen(isOpen ? null : t.id)}
                className="block min-h-14 w-full text-left"
              >
                <ScoreRow rank={t.rank} name={t.name} color={t.color} points={t.total} max={max} />
                {mine && <span className="label ml-12 block text-xs">Your team</span>}
              </button>
              {isOpen && (
                <ul id={`bd-${t.id}`} className="mt-2 flex flex-col gap-1 rounded-2xl bg-cream p-3 text-navy">
                  {t.breakdown.map((b) => (
                    <li key={b.gameId} className="flex items-baseline justify-between gap-3 text-lg">
                      <span className="min-w-0 flex-1 break-words">{b.name}</span>
                      <span className="label shrink-0 text-xs">{b.rank != null ? `${ordinal(b.rank)} · ${b.points} pts` : "Not scored yet"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-base opacity-90">Tap a team to see its points game by game.</p>
    </div>
  );
}

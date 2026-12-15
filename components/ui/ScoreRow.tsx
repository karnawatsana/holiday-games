"use client";
import { useEffect, useState } from "react";
import type { TeamColorKey } from "@/lib/config";
import { colorVar } from "@/lib/teamColor";

// Team chip, name, animated bar, total in the serif. The bar grows in on first
// show and slides to its new length whenever the points change.
// Phone layout: rank badge, name and total on top, a full-width bar underneath.
// Big layout (TV): one row.
export function ScoreRow({
  rank,
  name,
  color,
  points,
  max,
  big = false,
}: {
  rank: number;
  name: string;
  color: TeamColorKey;
  points: number;
  max: number;
  /** Larger type, for the big screen. */
  big?: boolean;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const pct = shown && max > 0 && points > 0 ? Math.max(4, Math.round((points / max) * 100)) : 4;

  if (!big) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span
            className="display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream text-2xl text-cranberry"
            aria-label={`Rank ${rank}`}
          >
            {rank}
          </span>
          <span className="h-4 w-4 shrink-0 rounded-full ring-[3px] ring-cream" style={{ background: colorVar(color) }} aria-hidden="true" />
          <span className="label min-w-0 flex-1 truncate text-lg">{name}</span>
          <span className="display text-4xl leading-none">{points}</span>
        </div>
        <div className="h-3.5 rounded-full bg-cream/20">
          <div className="bar-fill h-3.5 rounded-full ring-2 ring-cream" style={{ width: `${pct}%`, background: colorVar(color) }} />
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <span className="display w-16 text-center text-6xl" aria-label={`Rank ${rank}`}>
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 shrink-0 rounded-full ring-[3px] ring-cream" style={{ background: colorVar(color) }} aria-hidden="true" />
          <span className="label text-4xl leading-tight">{name}</span>
        </div>
        <div className="mt-1 h-8 rounded-full bg-cream/25">
          <div className="bar-fill h-8 rounded-full ring-2 ring-cream" style={{ width: `${pct}%`, background: colorVar(color) }} />
        </div>
      </div>
      <span className="display w-32 text-right text-8xl">{points}</span>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import type { TeamColorKey } from "@/lib/config";
import { colorVar } from "@/lib/teamColor";

// Team chip, name, animated bar, total in the serif. The bar grows in on first
// show and slides to its new length whenever the points change.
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
  return (
    <div className="flex items-center gap-3">
      <span className={`display text-center ${big ? "w-16 text-6xl" : "w-9 text-3xl"}`} aria-label={`Rank ${rank}`}>
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`shrink-0 rounded-full ring-[3px] ring-cream ${big ? "h-9 w-9" : "h-5 w-5"}`}
            style={{ background: colorVar(color) }}
            aria-hidden="true"
          />
          <span className={`label leading-tight ${big ? "text-4xl" : "text-base"}`}>{name}</span>
        </div>
        <div className={`mt-1 rounded-full bg-cream/25 ${big ? "h-8" : "h-4"}`}>
          <div
            className={`bar-fill rounded-full ring-2 ring-cream ${big ? "h-8" : "h-4"}`}
            style={{ width: `${pct}%`, background: colorVar(color) }}
          />
        </div>
      </div>
      <span className={`display text-right ${big ? "w-32 text-8xl" : "w-16 text-4xl"}`}>{points}</span>
    </div>
  );
}

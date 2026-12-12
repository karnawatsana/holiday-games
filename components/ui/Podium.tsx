"use client";
import { useEffect, useState } from "react";
import type { TeamColorKey } from "@/lib/config";
import { colorVar } from "@/lib/teamColor";
import { ordinal } from "@/lib/client/useStandings";

type PodiumTeam = { id: string; name: string; color: TeamColorKey; total: number; rank: number };

const MEDAL: Record<number, { fill: string; label: string; height: number }> = {
  1: { fill: "var(--mustard)", label: "Gold", height: 13 },
  2: { fill: "var(--cream)", label: "Silver", height: 9.5 },
  3: { fill: "var(--orange)", label: "Bronze", height: 6.5 },
};

/**
 * Gold, silver and bronze. Sized in em, so the parent sets the scale
 * (the big screen uses a large font size, phones a smaller one).
 * Ties share a step: two teams tied for first both stand on gold.
 */
export function Podium({ teams, compact = false }: { teams: PodiumTeam[]; compact?: boolean }) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setUp(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const top = [...teams].filter((t) => t.rank <= 3).sort((a, b) => a.rank - b.rank);
  // classic podium order: 2nd on the left, 1st in the middle, 3rd on the right
  const arranged: PodiumTeam[] = [];
  top.forEach((t, i) => (i % 2 === 1 ? arranged.unshift(t) : arranged.push(t)));
  const rest = teams.filter((t) => t.rank > 3).sort((a, b) => a.rank - b.rank);

  return (
    <div className="flex flex-col items-center gap-[1.2em]">
      <ol className={`flex items-end justify-center ${compact ? "gap-[0.6em]" : "gap-[0.8em]"}`} aria-label="Final podium">
        {arranged.map((t) => {
          const m = MEDAL[t.rank];
          return (
            <li key={t.id} className={`flex flex-col items-center text-center ${compact ? "w-[5.6em]" : "w-[11em]"}`}>
              <span className="mb-[0.4em] h-[1.6em] w-[1.6em] rounded-full ring-[0.2em] ring-cream" style={{ background: colorVar(t.color) }} aria-hidden="true" />
              <span className={`display leading-tight ${compact ? "text-[1em]" : "text-[1.5em]"}`}>{t.name}</span>
              <span className="label mb-[0.4em] text-[1em]">{t.total} points</span>
              <div
                className="podium-block flex w-full items-start justify-center rounded-t-[0.8em] pt-[0.4em] text-navy"
                style={{ background: m.fill, height: up ? `${m.height * (compact ? 0.6 : 1)}em` : "0.5em", transitionDelay: `${(3 - t.rank) * 0.35}s` }}
              >
                <span className={`display leading-none ${compact ? "text-[2.2em]" : "text-[3.4em]"}`}>{t.rank}</span>
                <span className="sr-only">{m.label}</span>
              </div>
            </li>
          );
        })}
      </ol>
      {rest.length > 0 && (
        <ul className={`label flex ${compact ? "flex-col gap-[0.4em] text-[1em]" : "gap-[2em] text-[1.1em]"}`}>
          {rest.map((t) => (
            <li key={t.id} className="flex items-center gap-[0.5em]">
              <span className="h-[1em] w-[1em] rounded-full ring-[0.15em] ring-cream" style={{ background: colorVar(t.color) }} aria-hidden="true" />
              {ordinal(t.rank)} · {t.name} · {t.total}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

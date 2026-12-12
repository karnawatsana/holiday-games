import type { TeamColorKey } from "@/lib/config";
import { colorVar } from "@/lib/teamColor";

// Team chip, name, animated bar, total in the serif.
export function ScoreRow({
  rank,
  name,
  color,
  points,
  max,
}: {
  rank: number;
  name: string;
  color: TeamColorKey;
  points: number;
  max: number;
}) {
  const pct = max > 0 ? Math.max(4, Math.round((points / max) * 100)) : 4;
  return (
    <div className="flex items-center gap-3">
      <span className="display w-7 text-2xl" aria-label={`Rank ${rank}`}>
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className="h-5 w-5 shrink-0 rounded-full ring-[3px] ring-cream"
            style={{ background: colorVar(color) }}
            aria-hidden="true"
          />
          <span className="label text-base leading-tight">{name}</span>
        </div>
        <div className="mt-1 h-4 rounded-full bg-cream/25">
          <div
            className="bar-fill h-4 rounded-full ring-2 ring-cream"
            style={{ width: `${pct}%`, background: colorVar(color) }}
          />
        </div>
      </div>
      <span className="display w-14 text-right text-4xl">{points}</span>
    </div>
  );
}

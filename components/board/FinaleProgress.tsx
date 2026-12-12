import type { BoardState } from "@/lib/types";
import { colorVar } from "@/lib/teamColor";
import { ordinal } from "@/lib/client/useStandings";

/** Each team's riddles solved (a dot each), letters found, and finish. No answers shown. */
export function FinaleProgress({ finale }: { finale: NonNullable<BoardState["finale"]> }) {
  return (
    <section aria-label="Finale progress" className="flex flex-col gap-[0.8em]">
      {(finale.status === "paused" || finale.status === "done") && (
        <h2 className="label text-[1.1em]">{finale.status === "paused" ? "Paused" : "Finished"}</h2>
      )}
      <ul className="flex flex-col gap-[0.9em]">
        {finale.teams.map((t) => (
          <li key={t.id} className="flex flex-col gap-[0.35em]">
            <div className="flex items-center gap-[0.7em]">
              <span className="h-[1.3em] w-[1.3em] shrink-0 rounded-full ring-[0.17em] ring-cream" style={{ background: colorVar(t.color) }} aria-hidden="true" />
              <span className="label flex-1 text-[1.3em] leading-tight">{t.name}</span>
              <span className="label whitespace-nowrap text-[1.1em]">
                {t.finished ? `Finished ${t.rank ? ordinal(t.rank) : ""}` : `${t.letters}/${finale.riddleCount} letters`}
              </span>
            </div>
            <span className="ml-[2.1em] flex gap-[0.5em]" aria-label={`${t.solved} of ${finale.riddleCount} riddles solved`}>
              {Array.from({ length: finale.riddleCount }, (_, i) => (
                <span
                  key={i}
                  className="h-[1.3em] w-[1.3em] rounded-full ring-[0.15em] ring-cream"
                  style={i < t.solved ? { background: colorVar(t.color) } : undefined}
                />
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

import { Avatar } from "@/components/ui/Avatar";
import { colorVar, onColor } from "@/lib/teamColor";
import type { VotePublic } from "@/lib/types";

// The Naughty or Nice vote on the big screen. Sized in em like the rest of the board.
export function VoteBoard({ vote }: { vote: VotePublic }) {
  const r = vote.round;
  if (!r) {
    return <p className="text-[1.6em] font-semibold">Watch the drinkers closely. The host picks who is up next.</p>;
  }
  const lemon = r.candidates.find((c) => c.id === r.lemonPlayerId);
  const revealed = r.status === "revealed";
  return (
    <div className="flex flex-col gap-[0.7em]">
      <p className="flex items-center gap-[0.6em]">
        <span className="label text-[1.1em]">Drinking</span>
        <span className="label rounded-full border-[0.12em] border-cream px-[0.8em] py-[0.15em] text-[1.3em]" style={{ background: colorVar(r.drinking.color), color: onColor(r.drinking.color) }}>
          {r.drinking.name}
        </span>
      </p>
      <ul className="flex flex-wrap gap-[0.8em]">
        {r.candidates.map((c) => {
          const isLemon = revealed && c.id === r.lemonPlayerId;
          return (
            <li key={c.id} className={`flex flex-col items-center gap-[0.2em] rounded-[0.8em] p-[0.4em] ${isLemon ? "bg-mustard text-navy" : revealed ? "opacity-50" : ""}`}>
              <Avatar name={c.name} src={c.photoUrl} color={r.drinking.color} size={72} />
              <span className="text-[1.1em] font-semibold">{c.name}</span>
            </li>
          );
        })}
      </ul>
      {revealed && lemon ? (
        <p className="display text-[1.9em] leading-none">
          <em className="text-mustard">{lemon.name}</em> got the lemon!
        </p>
      ) : (
        <p className="label text-[1.3em]">
          {r.status === "open" ? `${r.votesIn} of ${r.votesNeeded} teams have guessed` : "Voting closed. Reveal coming…"}
        </p>
      )}
      {r.outcome && (
        <ul className="flex flex-wrap gap-[0.6em]">
          {r.outcome.map((o) => (
            <li key={o.id} className="label rounded-full border-[0.12em] border-cream px-[0.8em] py-[0.15em] text-[1em]" style={{ background: colorVar(o.color), color: onColor(o.color) }}>
              {o.name} · {o.right ? "Right" : "Fooled"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

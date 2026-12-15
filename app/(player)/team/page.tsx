"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePlayerCtx } from "@/components/player/PlayerShell";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { SnowGlobe } from "@/components/svg/SnowGlobe";
import { Confetti } from "@/components/svg/Confetti";
import { Star } from "@/components/svg/Stars";
import { colorVar } from "@/lib/teamColor";
import { useStandings, ordinal } from "@/lib/client/useStandings";

export default function TeamPage() {
  const { data } = usePlayerCtx();
  const standings = useStandings().data;
  const [burst, setBurst] = useState(0);
  const [reveal, setReveal] = useState(false);
  const wasHidden = useRef(false);

  // When the host reveals teams while this screen is open: pop in + confetti.
  useEffect(() => {
    if (!data) return;
    if (data.teamHidden) wasHidden.current = true;
    else if (wasHidden.current && data.team) {
      wasHidden.current = false;
      setReveal(true);
      setBurst((b) => b + 1);
    }
  }, [data]);

  if (!data) return <p className="py-10 text-center text-lg">One moment…</p>;

  if (data.unassigned) {
    return (
      <Waiting
        title="You are in"
        accent="!"
        text="The host will place you on a team soon. This screen will update by itself."
      />
    );
  }
  if (data.teamHidden || !data.team) {
    return (
      <Waiting
        title="Teams are a"
        accent="secret"
        text="The host will reveal them in a moment. Keep this screen open."
      />
    );
  }

  const t = data.team;
  return (
    <div className={`flex flex-col gap-5 ${reveal ? "reveal-pop" : ""}`}>
      {reveal && <Confetti burstKey={burst} count={60} />}
      <Link href="/scoreboard" className="glass flex min-h-16 items-center gap-3 rounded-full py-2 pl-3 pr-4">
        <span className="flex -space-x-2">
          {t.members.slice(0, 4).map((m) => (
            <Avatar key={m.id} name={m.name} src={m.photoUrl} color={t.color} size={40} />
          ))}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="label block truncate text-base">{t.name}</span>
          <span className="block text-sm opacity-90">{t.members.length} {t.members.length === 1 ? "player" : "players"}</span>
        </span>
        <span aria-hidden="true" className="text-2xl">›</span>
      </Link>
      <p className="label text-center text-base">{reveal ? "Your team is" : "You are on"}</p>
      <Card color={t.color}>
        <div className="flex items-center gap-3">
          <span
            className="h-9 w-9 shrink-0 rounded-full ring-4 ring-navy/20"
            style={{ background: colorVar(t.color) }}
            aria-hidden="true"
          />
          <div>
            <h1 className="display-soft text-3xl leading-none">{t.name}</h1>
          </div>
        </div>
        {(() => {
          const row = standings?.teams.find((x) => x.id === t.id);
          const played = standings?.games.some((g) => g.complete);
          return row && played ? (
            <p className="mt-4 text-lg">
              <span className="display text-4xl">{row.total}</span> points · <strong>{ordinal(row.rank)}</strong> place
            </p>
          ) : (
            <p className="mt-4 text-lg">Points and rank will show here once the games begin.</p>
          );
        })()}
      </Card>

      <section aria-labelledby="mates">
        <h2 id="mates" className="label mb-3 text-sm">Your teammates ({t.members.length})</h2>
        <ul className="flex flex-col gap-3">
          {t.members.map((m) => (
            <li key={m.id} className="flex items-center gap-4 rounded-2xl bg-cream p-3 text-navy">
              <Avatar name={m.name} src={m.photoUrl} color={t.color} size={64} />
              <span className="min-w-0">
                <span className="block break-words text-xl leading-tight">{m.name}</span>
                {m.id === data.me.id && <span className="label block text-xs">You</span>}
                {m.isCaptain && (
                  <span className="label flex items-center gap-1 text-xs">
                    <Star size={14} color="var(--orange)" /> Captain
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Waiting({ title, accent, text }: { title: string; accent: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-5 pt-6 text-center">
      <SnowGlobe className="w-3/5 max-w-[15rem]" />
      <h1 className="display-soft text-4xl">
        {title}{/^[!?.]/.test(accent) ? "" : " "}<em className="text-mustard">{accent}</em>
      </h1>
      <p className="max-w-xs text-xl">{text}</p>
      <p role="status" className="glass label inline-flex min-h-12 items-center gap-3 rounded-full px-5 text-base">
        <span className="bulb h-3 w-3 rounded-full bg-mustard" aria-hidden="true" />
        Waiting for the host
      </p>
    </div>
  );
}

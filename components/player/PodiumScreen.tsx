"use client";
import { Confetti } from "@/components/svg/Confetti";
import { Garland } from "@/components/svg/Garland";
import { Podium } from "@/components/ui/Podium";
import { useStandings } from "@/lib/client/useStandings";

/** The end of the day, on a phone. */
export function PodiumScreen({ myTeamId }: { myTeamId: string | null }) {
  const { data } = useStandings();
  if (!data) return <p className="pt-10 text-center text-xl">One moment…</p>;
  const mine = data.teams.find((t) => t.id === myTeamId);
  return (
    <div className="flex flex-col items-center gap-5 pt-2 text-center">
      <Confetti count={80} burstKey={1} />
      <h1 className="display text-5xl">The <em className="text-mustard">winners</em></h1>
      <div className="w-full text-lg">
        <Podium teams={data.teams} compact />
      </div>
      {mine && (
        <p role="status" className="rounded-2xl bg-cream px-5 py-3 text-xl font-semibold text-navy">
          {mine.name} finished in place {mine.rank} with {mine.total} points.
        </p>
      )}
      <Garland swags={6} className="h-9 w-full" />
      <p className="text-xl">Thank you for playing. See you next year.</p>
    </div>
  );
}

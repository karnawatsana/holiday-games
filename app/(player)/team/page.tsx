"use client";
import { usePlayerCtx } from "@/components/player/PlayerShell";
import { PlayView } from "@/components/player/PlayView";
import { TeamView } from "@/components/player/TeamView";
import { ScoreView } from "@/components/player/ScoreView";

// One screen, no tabs: what is happening now at the top, then your team, then the scores.
export default function Home() {
  const { data } = usePlayerCtx();
  if (!data) return <p className="py-10 text-center text-lg">One moment…</p>;
  // Waiting screens (not placed yet, or teams hidden) stand alone.
  if (data.unassigned || data.teamHidden || !data.team) return <TeamView />;
  return (
    <div className="flex flex-col gap-8 pt-2">
      <PlayView />
      <TeamView />
      <ScoreView />
    </div>
  );
}

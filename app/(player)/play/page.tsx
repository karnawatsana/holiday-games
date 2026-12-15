"use client";
import { Card } from "@/components/ui/Card";
import { Countdown } from "@/components/Countdown";
import { FinalePanel } from "@/components/player/FinalePanel";
import { VotePanel } from "@/components/player/VotePanel";
import { Mug } from "@/components/svg/Mug";
import { api } from "@/lib/client/api";
import { useLive } from "@/lib/client/useLive";
import type { PlayState } from "@/lib/types";

const fetchPlay = async () => {
  const d = await api<PlayState>("/api/play");
  return { ...d, skew: d.serverNow - Date.now() };
};
const TABLES = ["event", "games"];

export default function Page() {
  const { data } = useLive(fetchPlay, TABLES);
  if (!data) return <p className="pt-10 text-center text-xl">Loading…</p>;
  const g = data.game;

  if (g) {
    return (
      <div className="flex flex-col gap-5 pt-2">
        <p className="label text-center text-sm">{g.isFinale ? "The finale" : "Now playing"}</p>
        <Card title={g.name}>
          <div className="flex flex-col gap-4 text-navy">
            {data.timer && (
              <div className="flex justify-center">
                <Countdown endsAt={data.timer.endsAt} pausedMs={data.timer.pausedMs} skew={data.skew} sizeClass="text-7xl" warnClass="text-cranberry" />
              </div>
            )}
            {g.isVote && <VotePanel />}
            {g.isFinale && <FinalePanel />}
            {g.rules && (
              <section>
                <h2 className="label text-sm">The rules</h2>
                <p className="whitespace-pre-line text-xl">{g.rules}</p>
              </section>
            )}
            {g.prepare && (
              <section>
                <h2 className="label text-sm">Get ready</h2>
                <p className="whitespace-pre-line text-xl">{g.prepare}</p>
              </section>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 pt-10 text-center">
      <Mug size={88} />
      <h1 className="display-soft text-4xl">Next up</h1>
      {data.phase === "finished" ? (
        <p className="max-w-xs text-xl">That is all, folks. Thank you for playing.</p>
      ) : data.nextGame ? (
        <p className="max-w-xs text-2xl font-semibold">{data.nextGame}</p>
      ) : (
        <p className="max-w-xs text-xl">
          {data.gamesLeft > 0 || data.phase === "before" ? "The next game starts soon. Its rules will show up here." : "That is all, folks."}
        </p>
      )}
    </div>
  );
}

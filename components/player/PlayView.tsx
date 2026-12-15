"use client";
import { Card } from "@/components/ui/Card";
import { Countdown } from "@/components/Countdown";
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

export function PlayView() {
  const { data } = useLive(fetchPlay, TABLES);
  if (!data) return null;
  const g = data.game;

  if (g) {
    return (
      <div className="flex flex-col gap-4">
        <p className="label text-center text-base">{g.isFinale ? "The finale" : "Now playing"}</p>
        <Card title={g.name}>
          <div className="flex flex-col gap-4 text-navy">
            {data.timer && (
              <div className="flex justify-center">
                <Countdown endsAt={data.timer.endsAt} pausedMs={data.timer.pausedMs} skew={data.skew} sizeClass="text-7xl" warnClass="text-cranberry" />
              </div>
            )}
            {g.isVote && <VotePanel />}
            {g.rules && (
              <section>
                <h2 className="label text-base">The rules</h2>
                <p className="whitespace-pre-line text-xl">{g.rules}</p>
              </section>
            )}
            {g.prepare && (
              <section>
                <h2 className="label text-base">Get ready</h2>
                <p className="whitespace-pre-line text-xl">{g.prepare}</p>
              </section>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="glass flex items-center gap-4 rounded-[24px] p-4">
      <Mug size={56} />
      <div className="min-w-0">
        <p className="label text-base">Next up</p>
        {data.phase === "finished" ? (
          <p className="text-lg">That is all, folks. Thank you for playing.</p>
        ) : data.nextGame ? (
          <p className="text-xl font-semibold leading-tight">{data.nextGame}</p>
        ) : (
          <p className="text-lg leading-snug">
            {data.gamesLeft > 0 || data.phase === "before" ? "The next game starts soon. Its rules will show up here." : "That is all, folks."}
          </p>
        )}
      </div>
    </div>
  );
}

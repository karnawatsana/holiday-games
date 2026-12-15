"use client";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { EVENT } from "@/lib/config";
import { Garland } from "@/components/svg/Garland";
import { usePlayer } from "@/lib/client/usePlayer";
import { SelfieGate } from "./SelfieGate";
import { PodiumScreen } from "./PodiumScreen";

type Ctx = ReturnType<typeof usePlayer>;
const PlayerCtx = createContext<Ctx | null>(null);
export const usePlayerCtx = () => useContext(PlayerCtx)!;


// Header and the "reconnecting" pill for every player screen.
export function PlayerShell({ children }: { children: React.ReactNode }) {
  const player = usePlayer();
  const path = usePathname();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const banner = player.data?.announcement;
  const finished = player.data?.event.phase === "finished";
  return (
    <PlayerCtx.Provider value={player}>
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
        <header className="relative">
          <Garland swags={6} className="h-9 w-full" />
          <p className="label -mt-1 px-16 pb-1 text-center text-base">{EVENT.name}</p>
          {player.data && path !== "/profile" && (
            <Link href="/profile" aria-label="My profile" className="absolute right-3 top-9 flex min-h-12 min-w-12 items-center justify-center">
              <Avatar name={player.data.me.name} src={player.data.me.photoUrl} color={player.data.team?.color ?? "pink"} size={44} />
            </Link>
          )}
        </header>
        {player.reconnecting && (
          <p role="status" className="label mx-auto mb-2 rounded-full bg-cream px-4 py-1 text-sm text-cranberry">
            Reconnecting…
          </p>
        )}
        {banner && banner.id !== dismissed && (
          <div role="alert" className="mx-4 mb-2 flex items-center gap-3 rounded-[20px] border-4 border-mustard bg-cream p-4 text-navy">
            <p className="flex-1 text-xl font-semibold">{banner.message}</p>
            <button className="btn label min-h-12 shrink-0 rounded-full bg-pine px-5 text-base text-cream" onClick={() => setDismissed(banner.id)}>
              OK
            </button>
          </div>
        )}
        <main className="flex-1 px-5 pb-12 pt-2">
          {player.data && path === "/profile" && (
            <Link href="/team" className="label -ml-3 mb-1 flex min-h-12 w-fit items-center rounded-full px-3 text-base underline underline-offset-4">
              ← Back
            </Link>
          )}
          {finished && path === "/team" ? <PodiumScreen myTeamId={player.data?.team?.id ?? null} /> : children}
        </main>
        {player.data && !player.data.me.photoUrl && <SelfieGate onDone={player.setData} />}
      </div>
    </PlayerCtx.Provider>
  );
}

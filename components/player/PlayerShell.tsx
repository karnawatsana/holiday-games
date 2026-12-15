"use client";
import Link from "next/link";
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

const TABS = [
  { href: "/team", label: "Team" },
  { href: "/play", label: "Play" },
  { href: "/scoreboard", label: "Scores" },
  { href: "/profile", label: "Me" },
];

// Header, bottom tabs and the "reconnecting" pill for every player screen.
export function PlayerShell({ children }: { children: React.ReactNode }) {
  const player = usePlayer();
  const path = usePathname();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const banner = player.data?.announcement;
  const finished = player.data?.event.phase === "finished";
  return (
    <PlayerCtx.Provider value={player}>
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
        <header>
          <Garland swags={6} className="h-9 w-full" />
          <p className="label -mt-1 px-5 pb-1 text-center text-sm">{EVENT.name}</p>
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
        <main className="flex-1 px-5 pb-32 pt-2">
          {finished && (path === "/team" || path === "/play") ? <PodiumScreen myTeamId={player.data?.team?.id ?? null} /> : children}
        </main>
        {player.data && !player.data.me.photoUrl && <SelfieGate onDone={player.setData} />}
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <ul className="glass mx-auto flex max-w-xl gap-1 rounded-full p-1.5" style={{ background: "rgba(150, 17, 12, 0.94)" }}>
            {TABS.map((t) => {
              const on = path === t.href;
              return (
                <li key={t.href} className="flex-1">
                  <Link
                    href={t.href}
                    aria-current={on ? "page" : undefined}
                    className={`label flex min-h-12 items-center justify-center rounded-full text-base ${
                      on ? "bg-cream text-cranberry" : ""
                    }`}
                  >
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </PlayerCtx.Provider>
  );
}

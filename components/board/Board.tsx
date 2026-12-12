"use client";
import { useEffect, useState } from "react";
import { EVENT } from "@/lib/config";
import { useLive } from "@/lib/client/useLive";
import type { BoardState } from "@/lib/types";
import { QrCode, useJoinUrl } from "@/components/QrCode";
import { ScoreRow } from "@/components/ui/ScoreRow";
import { Podium } from "@/components/ui/Podium";
import { Confetti } from "@/components/svg/Confetti";
import { Garland } from "@/components/svg/Garland";
import { Figures } from "@/components/svg/Figures";
import { Countdown } from "@/components/Countdown";
import { VoteBoard } from "./VoteBoard";
import { FinaleProgress } from "./FinaleProgress";

type Data = BoardState & { skew: number };
const TABLES = ["event", "results", "games", "teams", "announcements", "riddle_progress", "finale_teams", "players"];

async function fetchBoard(): Promise<Data> {
  const res = await fetch("/api/board", { cache: "no-store" });
  if (!res.ok) throw new Error("board");
  const d: BoardState = await res.json();
  return { ...d, skew: d.serverNow - Date.now() };
}

/** Keeps the TV awake while the board is open. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const ask = async () => {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {}
    };
    ask();
    const vis = () => document.visibilityState === "visible" && ask();
    document.addEventListener("visibilitychange", vis);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      lock?.release?.().catch(() => {});
    };
  }, []);
}

export function Board() {
  const { data, reconnecting } = useLive(fetchBoard, TABLES);
  useWakeLock();

  if (!data) return <main className="board flex min-h-dvh items-center justify-center"><p className="label text-[1.4em]">Loading the board…</p></main>;

  return (
    <main className="board relative flex min-h-dvh flex-col overflow-hidden p-[1.2em] pb-[1em]">
      {data.announcement && (
        <div role="alert" key={data.announcement.id} className="banner-in fixed inset-x-[1.2em] top-[1.2em] z-40 rounded-[1em] bg-cream px-[1.5em] py-[1em] text-navy">
          <p className="label text-[0.8em]">Announcement</p>
          <p className="display text-[2.6em] leading-tight">{data.announcement.message}</p>
        </div>
      )}
      {reconnecting && <p role="status" className="label fixed bottom-[0.8em] right-[1em] z-30 rounded-full bg-cream px-[1em] py-[0.3em] text-[0.8em] text-cranberry">Reconnecting…</p>}

      {data.phase === "before" && <Before data={data} />}
      {data.phase === "live" && <Live data={data} />}
      {data.phase === "finished" && <Finished data={data} />}
    </main>
  );
}

function Header({ data }: { data: Data }) {
  return (
    <header className="label flex items-center justify-between border-b border-cream/40 pb-[0.6em] text-[1em]">
      <span>{EVENT.name}</span>
      <span>{EVENT.dateLabel}</span>
      <span>At the {EVENT.venue}</span>
      <span>{data.players.joined} of {data.players.total} here</span>
    </header>
  );
}

function Before({ data }: { data: Data }) {
  const url = useJoinUrl();
  return (
    <>
      <Header data={data} />
      <section className="grid flex-1 grid-cols-2 items-center gap-[3em] px-[2em]">
        <div className="flex flex-col gap-[1em]">
          <h1 className="display text-[6.4em] leading-[0.9]">
            <span className="label block text-[0.35em] tracking-[0.2em]">The</span>
            Family
            <br />
            <em className="text-mustard">Holiday</em>
            <br />
            Games
          </h1>
          <p className="label text-[1.5em]">{EVENT.dateLabel} · {EVENT.venue}</p>
          <Figures className="mt-[1em] w-[22em]" />
        </div>
        <div className="flex flex-col items-center gap-[0.8em]">
          <p className="display text-[3em]">Scan to <em className="text-mustard">join</em></p>
          <div className="w-[min(30em,60vh)]">{url && <QrCode url={url} />}</div>
          <p className="label break-all text-center text-[1.3em]">{url}</p>
        </div>
      </section>
    </>
  );
}

function Live({ data }: { data: Data }) {
  const url = useJoinUrl();
  const s = data.standings;
  const max = Math.max(1, ...s.teams.map((t) => t.total));
  const played = s.games.filter((g) => g.complete).length;

  return (
    <>
      <Header data={data} />
      <Garland swags={10} className="h-[2.6em] w-full" />
      <section className="grid flex-1 grid-cols-[1fr_1.5fr] gap-[2.5em] px-[1em] pt-[0.5em]">
        <div className="flex flex-col gap-[1.2em]">
          {data.currentGame ? (
            <>
              <p className="label text-[1.2em]">{data.currentGame.isFinale ? "The finale" : "Now playing"}</p>
              <h1 className="display text-[3.6em] leading-[0.95]">{data.currentGame.name}</h1>
              {data.vote && <VoteBoard vote={data.vote} />}
              {data.timer && <Countdown endsAt={data.timer.endsAt} pausedMs={data.timer.pausedMs} skew={data.skew} />}
            </>
          ) : (
            <>
              <p className="label text-[1.2em]">Next up</p>
              <h1 className="display text-[3.6em] leading-[0.95]">{data.nextGame ?? (data.gamesLeft > 0 ? "Get ready for the next game" : "That is all, folks")}</h1>
            </>
          )}
          {data.finale && <FinaleProgress finale={data.finale} />}
          <div className="mt-auto flex items-center gap-[1em]">
            <div className={data.vote ? "w-[5em]" : "w-[7em]"}>{url && <QrCode url={url} />}</div>
            <p className="label text-[0.9em]">Late? Scan to join.</p>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-[1.4em]">
          <p className="label text-[1.1em]">{played === 0 ? "Everyone starts level" : `Scoreboard · ${played} of ${s.games.length} games scored`}</p>
          {data.teamsHidden ? (
            <p className="display text-[3em]">Teams will be revealed <em className="text-mustard">soon</em></p>
          ) : (
            s.teams.map((t) => <ScoreRow key={t.id} big rank={t.rank} name={t.name} color={t.color} points={t.total} max={max} />)
          )}
        </div>
      </section>
    </>
  );
}

function Finished({ data }: { data: Data }) {
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setBurst((b) => b + 1), 9000);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <Confetti burstKey={burst} count={90} />
      <Header data={data} />
      <section className="flex flex-1 flex-col items-center justify-center gap-[1.5em]">
        <h1 className="display text-[5em]">
          The <em className="text-mustard">winners</em>
        </h1>
        <Podium teams={data.standings.teams} />
      </section>
      <Garland swags={10} className="h-[2.6em] w-full" />
    </>
  );
}

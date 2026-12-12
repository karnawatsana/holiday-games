"use client";
import Link from "next/link";
import { useState } from "react";
import { gameAct } from "@/lib/client/hostApi";
import { SCORING } from "@/lib/scoring";
import { useHost } from "@/components/host/HostShell";
import { useHostGames } from "@/components/host/useHostGames";
import { GameEditor } from "@/components/host/GameEditor";
import { Switch } from "@/components/host/Switch";
import { Title } from "@/components/ui/Title";
import { Card } from "@/components/ui/Card";

export default function GamesPage() {
  const { data: host } = useHost();
  const g = useHostGames();
  const [editing, setEditing] = useState<string | null>(null);
  const teams = host.teams.filter((t) => t.active);

  if (!g.data) return <p className="py-10 text-center text-lg">One moment…</p>;
  const { games, results } = g.data;

  return (
    <div className="flex flex-col gap-5">
      <Title before="Games &" accent="results" className="text-4xl" />
      <p className="text-lg">Tap Enter results after each game. Edit rules, order and scoring any time.</p>
      {g.error && <p role="alert" className="rounded-2xl bg-cream px-4 py-3 text-cranberry">{g.error}</p>}

      <ol className="flex flex-col gap-4">
        {games.map((game, i) => {
          const entered = results.filter((r) => r.gameId === game.id && teams.some((t) => t.id === r.teamId) && Object.keys(r.raw).length > 0).length;
          const done = entered >= teams.length && teams.length > 0;
          return (
            <li key={game.id}>
              <Card color={done ? "pine" : "mustard"}>
                <div className="flex items-start gap-3">
                  <span className="display text-3xl">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="display text-2xl leading-tight">{game.name}</h2>
                    <p className="label mt-1 text-xs">
                      {game.isFinale ? "Finale · " : ""}x{game.multiplier} · {SCORING[game.scoringType].label}
                    </p>
                    {game.status !== "upcoming" && (
                      <p className={`label mt-1 inline-block rounded-full px-3 py-1 text-sm ${game.status === "live" ? "bg-pine text-cream" : "border-2 border-navy"}`}>
                        {game.status === "live" ? "Live now" : "Played"}
                      </p>
                    )}
                    <p className="mt-1 text-base">{done ? "All results entered" : `${entered} of ${teams.length} teams entered`}</p>
                  </div>
                  <div className="flex flex-col">
                    <button aria-label="Move up" disabled={g.busy || i === 0} onClick={() => g.run(() => gameAct({ type: "moveGame", id: game.id, dir: "up" }))} className="min-h-12 min-w-12 text-2xl disabled:opacity-30">↑</button>
                    <button aria-label="Move down" disabled={g.busy || i === games.length - 1} onClick={() => g.run(() => gameAct({ type: "moveGame", id: game.id, dir: "down" }))} className="min-h-12 min-w-12 text-2xl disabled:opacity-30">↓</button>
                  </div>
                </div>
                <div className="mt-3">
                  <Switch
                    label="Show to players"
                    on={game.showToPlayers}
                    disabled={g.busy}
                    onChange={(v) => g.run(() => gameAct({ type: "saveGame", id: game.id, fields: { showToPlayers: v } }))}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/host/games/${game.id}`} className="btn label inline-flex min-h-12 items-center rounded-full bg-pine px-6 text-base text-cream">{game.scoringType === "vote" ? "Run the vote" : "Enter results"}</Link>
                  <button onClick={() => setEditing(editing === game.id ? null : game.id)} className="btn label min-h-12 rounded-full border-2 border-navy px-6 text-base">
                    {editing === game.id ? "Close" : "Edit"}
                  </button>
                </div>
                {editing === game.id && <GameEditor key={game.id} game={game} run={g.run} busy={g.busy} onClose={() => setEditing(null)} />}
              </Card>
            </li>
          );
        })}
      </ol>
      <button disabled={g.busy} onClick={() => g.run(() => gameAct({ type: "addGame" }))} className="btn label min-h-14 self-start rounded-full bg-cream px-8 text-base text-cranberry disabled:opacity-50">
        Add a game
      </button>
    </div>
  );
}

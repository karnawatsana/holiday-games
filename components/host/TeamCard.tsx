"use client";
import { useState } from "react";
import { TEAM_COLORS, TEAM_COLOR_KEYS } from "@/lib/config";
import { act } from "@/lib/client/hostApi";
import type { HostPlayer, HostTeam } from "@/lib/types";
import { useHost } from "./HostShell";
import { useRun } from "./useRun";
import { Avatar } from "@/components/ui/Avatar";
import { Star } from "@/components/svg/Stars";

/** A team (or the Unassigned list when `team` is null). Drop a person on it to move them. */
export function TeamCard({
  team,
  players,
  onOpen,
}: {
  team: HostTeam | null;
  players: HostPlayer[];
  onOpen: (id: string) => void;
}) {
  const { data } = useHost();
  const { run, busy, error } = useRun();
  const [name, setName] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const locked = data.event.teamsLocked;
  const band = team ? `var(--${team.color})` : "var(--mustard)";

  return (
    <section
      aria-label={team ? team.name : "Unassigned"}
      onDragOver={(e) => {
        if (locked) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const id = e.dataTransfer.getData("text/plain");
        const p = data.players.find((x) => x.id === id);
        if (!locked && p && p.teamId !== (team?.id ?? null)) run(() => act({ type: "movePlayer", id, teamId: team?.id ?? null }));
      }}
      className={`overflow-hidden rounded-[20px] bg-cream text-navy ${over ? "ring-4 ring-mustard" : ""}`}
    >
      <div className="h-4" style={{ background: band }} />
      <div className="p-4">
        {team ? (
          <div className="flex items-center gap-2">
            <input
              aria-label="Team name"
              value={name ?? team.name}
              disabled={locked}
              maxLength={30}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (name !== null && name.trim() && name !== team.name) run(() => act({ type: "renameTeam", id: team.id, name }));
                setName(null);
              }}
              className="display min-w-0 flex-1 rounded-xl border-2 border-transparent bg-transparent px-2 text-2xl focus:border-navy/30 disabled:opacity-100"
            />
            <span className="label text-xs">{players.length}</span>
          </div>
        ) : (
          <div className="flex items-center justify-between px-2">
            <h2 className="display text-2xl">Unassigned</h2>
            <span className="label text-xs">{players.length}</span>
          </div>
        )}

        {team && (
          <div className="mt-2 flex gap-2 px-1" role="group" aria-label="Team color">
            {TEAM_COLOR_KEYS.map((c) => (
              <button
                key={c}
                disabled={busy || locked}
                aria-label={TEAM_COLORS[c].name}
                aria-pressed={team.color === c}
                onClick={() => run(() => act({ type: "setTeamColor", id: team.id, color: c }))}
                className={`h-12 w-12 rounded-full disabled:opacity-50 ${team.color === c ? "ring-4 ring-navy" : "ring-2 ring-navy/30"}`}
                style={{ background: `var(--${c})` }}
              />
            ))}
          </div>
        )}

        <ul className="mt-3 flex min-h-12 flex-col gap-1">
          {players.map((p) => (
            <li
              key={p.id}
              draggable={!locked}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
              className="rounded-xl"
            >
              <button
                onClick={() => onOpen(p.id)}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left active:bg-navy/10"
              >
                <Avatar name={p.name} src={p.photoUrl} color={team?.color ?? "pink"} size={44} />
                <span className="min-w-0 flex-1 break-words text-lg leading-tight">{p.name}</span>
                {p.isCaptain && <Star size={20} color="var(--orange)" />}
                <span className="label text-[0.7rem]">{p.joined ? "" : "Not joined"}</span>
              </button>
            </li>
          ))}
          {players.length === 0 && <li className="px-2 py-2 text-base opacity-70">{team ? "Drop people here." : "Nobody waiting."}</li>}
        </ul>
        {error && <p role="alert" className="mt-2 rounded-xl bg-cranberry px-3 py-2 text-cream">{error}</p>}
      </div>
    </section>
  );
}

"use client";
import { useState } from "react";
import { TEAM_COLORS, TEAM_COLOR_KEYS, type TeamColorKey } from "@/lib/config";
import { act } from "@/lib/client/hostApi";
import { useHost } from "./HostShell";
import { useRun } from "./useRun";
import { Card } from "@/components/ui/Card";
import { Switch } from "./Switch";

export function SettingsCard() {
  const { data } = useHost();
  const { run, busy, error } = useRun();
  const e = data.event;
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<TeamColorKey[]>(
    e.teamCount === 3 ? e.activeColors : data.teams.slice(0, 3).map((t) => t.color),
  );

  const toggleColor = (c: TeamColorKey) =>
    setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : p.length < 3 ? [...p, c] : p));
  const removedWithPeople = TEAM_COLOR_KEYS.filter((c) => !picked.includes(c))
    .map((c) => data.teams.find((t) => t.color === c))
    .filter((t) => t && data.players.some((p) => p.teamId === t.id));

  return (
    <Card title="Event settings">
      <div className="flex flex-col gap-5">
        <div>
          <p className="text-lg font-semibold">Number of teams</p>
          <div className="mt-2 flex gap-3" role="group" aria-label="Number of teams">
            {[4, 3].map((n) => {
              const on = e.teamCount === n && !(n === 3 && picking);
              return (
                <button
                  key={n}
                  disabled={busy || e.teamsLocked}
                  onClick={() => (n === 4 ? (setPicking(false), run(() => act({ type: "setTeamCount", count: 4 }))) : setPicking(true))}
                  aria-pressed={on}
                  className={`label min-h-12 flex-1 rounded-full border-2 border-navy px-4 text-base disabled:opacity-50 ${on ? "bg-navy text-cream" : ""}`}
                >
                  {n} teams
                </button>
              );
            })}
          </div>
          {(picking || e.teamCount === 3) && (
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-base">Pick the three colors in play:</p>
              <div className="flex flex-wrap gap-3">
                {TEAM_COLOR_KEYS.map((c) => (
                  <button
                    key={c}
                    aria-pressed={picked.includes(c)}
                    disabled={busy || e.teamsLocked}
                    onClick={() => toggleColor(c)}
                    className={`flex min-h-12 items-center gap-2 rounded-full border-2 px-4 text-base disabled:opacity-50 ${picked.includes(c) ? "border-navy bg-navy/10" : "border-navy/30"}`}
                  >
                    <span className="h-6 w-6 rounded-full ring-2 ring-navy" style={{ background: `var(--${c})` }} />
                    {TEAM_COLORS[c].name}
                  </button>
                ))}
              </div>
              {removedWithPeople.length > 0 && (
                <p className="text-base">People on the dropped team move to Unassigned.</p>
              )}
              <button
                disabled={busy || picked.length !== 3 || e.teamsLocked}
                onClick={async () => (await run(() => act({ type: "setTeamCount", count: 3, colors: picked }))) && setPicking(false)}
                className="btn label min-h-12 self-start rounded-full bg-pine px-6 text-base text-cream disabled:opacity-50"
              >
                Use these 3 teams
              </button>
            </div>
          )}
        </div>

        <Switch
          label="Lock teams"
          hint="Freezes who is on which team, plus team names, colors and count."
          on={e.teamsLocked}
          disabled={busy}
          onChange={(v) => run(() => act({ type: "setLock", value: v }))}
        />
        <Switch
          label="Hide teams until I reveal them"
          hint="Phones show a waiting screen until you tap Reveal."
          on={e.hideTeams}
          disabled={busy}
          onChange={(v) => run(() => act({ type: "setHideTeams", value: v }))}
        />
        {e.hideTeams && (
          <div className="flex items-center gap-3">
            <button
              disabled={busy || e.teamsRevealed}
              onClick={() => run(() => act({ type: "revealTeams" }))}
              className="btn label min-h-12 rounded-full bg-pine px-6 text-base text-cream disabled:opacity-50"
            >
              {e.teamsRevealed ? "Teams revealed" : "Reveal teams now"}
            </button>
          </div>
        )}
        {error && <p role="alert" className="rounded-2xl bg-cranberry px-4 py-2 text-cream">{error}</p>}
      </div>
    </Card>
  );
}

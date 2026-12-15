"use client";
import { act } from "@/lib/client/hostApi";
import { useHost } from "./HostShell";
import { useRun } from "./useRun";
import { Card } from "@/components/ui/Card";
import { Switch } from "./Switch";

export function SettingsCard() {
  const { data } = useHost();
  const { run, busy, error } = useRun();
  const e = data.event;

  return (
    <Card title="Event settings">
      <div className="flex flex-col gap-5">
        <Switch
          label="Lock teams"
          hint="Freezes who is on which team, plus team names."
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

"use client";
import { useState } from "react";
import { act } from "@/lib/client/hostApi";
import { useHost } from "@/components/host/HostShell";
import { useRun } from "@/components/host/useRun";
import { TeamCard } from "@/components/host/TeamCard";
import { PlayerSheet } from "@/components/host/PlayerSheet";
import { Title } from "@/components/ui/Title";
import { Card } from "@/components/ui/Card";

export default function RosterPage() {
  const { data } = useHost();
  const { run, busy, error } = useRun();
  const [text, setText] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const teams = data.teams.filter((t) => t.active);
  const unassigned = data.players.filter((p) => !p.teamId);

  async function add() {
    const names = text.split(/\n|,/).map((s) => s.trim()).filter(Boolean);
    if (await run(() => act({ type: "addPlayers", names }))) setText("");
  }

  return (
    <div className="flex flex-col gap-6">
      <Title before="Roster &" accent="teams" className="text-4xl" />
      {data.event.teamsLocked && (
        <p className="rounded-2xl bg-mustard px-4 py-3 text-lg text-navy">Teams are locked. Unlock them on the Overview tab to make changes.</p>
      )}

      <Card title="Add people">
        <label htmlFor="names" className="text-base">One name per line. Paste the whole list if you like.</label>
        <textarea
          id="names"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          className="mt-2 w-full rounded-2xl border-2 border-navy/30 bg-cream px-4 py-3 text-xl"
          placeholder={"Asha\nRavi\nMeera"}
        />
        <button disabled={busy || !text.trim()} onClick={add} className="btn label mt-3 min-h-12 rounded-full bg-pine px-6 text-base text-cream disabled:opacity-50">
          {busy ? "Adding…" : "Add to roster"}
        </button>
        {error && <p role="alert" className="mt-2 rounded-xl bg-cranberry px-3 py-2 text-cream">{error}</p>}
        <p className="mt-2 text-base opacity-80">Two people with the same name get a number, like Sam and Sam 2.</p>
      </Card>

      <p className="text-lg">Tap a person to edit, move or set a captain. On a laptop you can also drag them between teams.</p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <TeamCard team={null} players={unassigned} onOpen={setOpen} />
        {teams.map((t) => (
          <TeamCard key={t.id} team={t} players={data.players.filter((p) => p.teamId === t.id)} onOpen={setOpen} />
        ))}
      </div>

      {open && <PlayerSheet id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

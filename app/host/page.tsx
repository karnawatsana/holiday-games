"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { QrCode, useJoinUrl } from "@/components/QrCode";
import { Section } from "@/components/host/Section";
import { SettingsCard } from "@/components/host/SettingsCard";
import { RunGame } from "@/components/host/RunGame";
import { Announce } from "@/components/host/Announce";
import { LiveView } from "@/components/host/LiveView";
import { GamesSection } from "@/components/host/GamesSection";
import { RosterSection } from "@/components/host/RosterSection";
import { EventConsole } from "@/components/host/EventConsole";

// The whole console on one page, in the order the day goes. Tap a heading to open or close it.
export default function HostPage() {
  const url = useJoinUrl();
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <Section id="run" title="Run the game" hint="Start a game and its timer" defaultOpen>
        <div className="flex flex-col gap-6">
          <RunGame />
          <Announce />
        </div>
      </Section>

      <Section id="games" title="Games and results" hint="Enter results, edit rules">
        <GamesSection />
      </Section>

      <Section id="people" title="People and teams" hint="Add names, move people, set captains">
        <RosterSection />
      </Section>

      <Section id="here" title="Who is here" hint="Who has joined and who is missing">
        <LiveView />
      </Section>

      <Section id="join" title="Join code" hint="The QR code for phones">
        <Card>
          <div className="mx-auto w-full max-w-xs">{url && <QrCode url={url} />}</div>
          <p className="mt-3 break-all text-center text-lg">{url}</p>
          <div className="mt-3 flex justify-center">
            <button
              className="btn label min-h-12 rounded-full bg-pine px-6 text-base text-cream"
              onClick={async () => {
                await navigator.clipboard?.writeText(url).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        </Card>
      </Section>

      <Section id="settings" title="Settings" hint="Lock teams, hide teams">
        <SettingsCard />
      </Section>

      <Section id="event" title="The event" hint="Rehearsal, export, finish, reset">
        <EventConsole />
      </Section>
    </div>
  );
}

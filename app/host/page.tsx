"use client";
import { useState } from "react";
import { Title } from "@/components/ui/Title";
import { Card } from "@/components/ui/Card";
import { QrCode, useJoinUrl } from "@/components/QrCode";
import { SettingsCard } from "@/components/host/SettingsCard";
import { RunGame } from "@/components/host/RunGame";
import { Announce } from "@/components/host/Announce";
import { LiveView } from "@/components/host/LiveView";

export default function HostOverview() {
  const url = useJoinUrl();
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <Title before="Host" accent="overview" as="h1" className="text-4xl" />
      <div className="grid gap-6 md:grid-cols-2">
        <RunGame />
        <Announce />
        <Card title="Join QR code">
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
        <SettingsCard />
      </div>
      <LiveView />
    </div>
  );
}

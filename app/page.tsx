import { existsSync } from "node:fs";
import { join } from "node:path";
import { EVENT } from "@/lib/config";
import { HeaderStrip } from "@/components/ui/HeaderStrip";
import { Garland } from "@/components/svg/Garland";
import { StarField } from "@/components/svg/Stars";
import { Mug } from "@/components/svg/Mug";
import { Button } from "@/components/ui/Button";

// Splash. Uses public/invite.png as the art when it exists.
export default function Splash() {
  const hasInvite = existsSync(join(process.cwd(), "public", "invite.png"));
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <HeaderStrip />
      <StarField className="opacity-30" />
      <Garland swags={8} className="relative h-12 w-full" />

      <section className="relative mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-6 px-6 py-8 text-center">
        <p className="label text-sm">You are invited</p>
        <h1 className="display text-[3.25rem] leading-[0.92] sm:text-7xl">
          The Family
          <br />
          <em className="text-mustard">Holiday</em>
          <br />
          Games
        </h1>

        {hasInvite && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/invite.png"
            alt="The invitation to The Family Holiday Games"
            className="w-full max-w-sm rounded-[20px] ring-4 ring-cream"
          />
        )}

        <div className="flex items-center gap-4">
          <Mug size={72} />
          <p className="label text-left text-base leading-snug">
            {EVENT.dateLabel}
            <br />
            {EVENT.venue}
          </p>
        </div>

        <p className="max-w-sm text-lg">{EVENT.inviteWording}</p>

        <Button href="/join">Join the games</Button>
      </section>

      <Garland swags={8} className="relative h-12 w-full" />
    </main>
  );
}

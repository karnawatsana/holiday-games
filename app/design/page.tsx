import { TEAM_COLORS, TEAM_COLOR_KEYS } from "@/lib/config";
import { HeaderStrip } from "@/components/ui/HeaderStrip";
import { Garland } from "@/components/svg/Garland";
import { Star, StarField } from "@/components/svg/Stars";
import { Mug } from "@/components/svg/Mug";
import { Figures } from "@/components/svg/Figures";
import { Confetti } from "@/components/svg/Confetti";
import { Title } from "@/components/ui/Title";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { ScoreRow } from "@/components/ui/ScoreRow";
import { Divider } from "@/components/ui/Divider";

// Style sheet for review. Not linked from the app.
export const metadata = { title: "Design check" };

export default function DesignPage() {
  const rows = [
    { name: "Pine Green", color: "pine", points: 21 },
    { name: "Sky Blue", color: "sky", points: 17 },
    { name: "Pink", color: "pink", points: 14 },
    { name: "Mustard Yellow", color: "mustard", points: 9 },
  ] as const;
  return (
    <main className="relative overflow-hidden">
      <HeaderStrip />
      <StarField className="opacity-50" />
      <Confetti count={40} />
      <div className="relative mx-auto flex max-w-xl flex-col gap-8 px-6 py-8">
        <Title before="Design" accent="check" className="text-5xl" />
        <Garland swags={7} className="h-12 w-full" />

        <section aria-labelledby="pal" className="flex flex-col gap-3">
          <h2 id="pal" className="label text-sm">Team colours</h2>
          <div className="grid grid-cols-4 gap-3">
            {TEAM_COLOR_KEYS.map((k) => (
              <div key={k} className="flex flex-col items-center gap-2">
                <span className="h-14 w-14 rounded-full ring-4 ring-cream" style={{ background: `var(--${k})` }} />
                <span className="label text-center text-[0.7rem]">{TEAM_COLORS[k].name}</span>
              </div>
            ))}
          </div>
        </section>

        <Divider />

        <Card color="sky" title="A game card">
          <p className="text-lg">Rules in plain, warm words. Body text is never smaller than 18 px.</p>
          <div className="mt-4 flex items-center gap-3">
            <Avatar name="Asha Rao" color="pink" />
            <Avatar name="Dev Mehta" color="pine" />
            <Avatar name="Maya" color="mustard" />
            <Star size={36} />
          </div>
          <div className="mt-5">
            <Button tone="pine">Got it</Button>
          </div>
        </Card>

        <section className="flex flex-col gap-4" aria-label="Scoreboard sample">
          {rows.map((r, i) => (
            <ScoreRow key={r.name} rank={i + 1} name={r.name} color={r.color} points={r.points} max={21} />
          ))}
        </section>

        <Figures className="w-full" />

        <div className="flex items-center justify-between">
          <Button>Cream button</Button>
          <Mug />
        </div>
      </div>
    </main>
  );
}

import { HeaderStrip } from "@/components/ui/HeaderStrip";
import { Figures } from "@/components/svg/Figures";
import { StarField } from "@/components/svg/Stars";
import { SlideToJoin } from "@/components/ui/SlideToJoin";

// Splash: the invite's title and its two people, wrapped in string lights.
export default function Splash() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <HeaderStrip />
      <StarField className="opacity-30" />

      <section className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center gap-6 px-6 pt-8 text-center">
        <h1 className="display text-[3.25rem] leading-[0.92] sm:text-7xl">
          <span className="label strip block text-2xl tracking-[0.2em] sm:text-3xl">The</span>
          Family
          <br />
          <em className="text-mustard">Holiday</em>
          <br />
          Games
        </h1>
        <SlideToJoin href="/join" label="Slide to join" />
      </section>

      <Figures className="relative z-0 mx-auto mt-auto w-full max-w-xl pt-4" />
    </main>
  );
}

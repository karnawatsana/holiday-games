"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

// "Slide to join": drag the round knob across, or just tap it. Tapping always works,
// so nobody is stuck if sliding is awkward one-handed.
export function SlideToJoin({ href, label = "Slide to join" }: { href: string; label?: string }) {
  const router = useRouter();
  const track = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; moved: boolean } | null>(null);
  const [x, setX] = useState(0);
  const [done, setDone] = useState(false);
  const [dragging, setDragging] = useState(false);
  const KNOB = 56;

  const max = () => (track.current?.clientWidth ?? 0) - KNOB - 8;
  const go = () => {
    if (done) return;
    setDone(true);
    setX(max());
    router.push(href);
  };

  return (
    <div
      ref={track}
      className="glass relative flex h-16 w-full max-w-sm items-center rounded-full p-1"
      style={{ touchAction: "pan-y" }}
    >
      <span className="label pointer-events-none absolute inset-0 flex items-center justify-center pl-12 text-lg">
        {done ? "Joining…" : label}
      </span>
      <button
        type="button"
        aria-label={`${label}. Tap or drag.`}
        onClick={() => {
          if (!start.current?.moved) go();
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { x: e.clientX - x, moved: false };
          setDragging(true);
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s || done) return;
          const nx = Math.min(Math.max(e.clientX - s.x, 0), max());
          if (Math.abs(nx - x) > 4) s.moved = true;
          setX(nx);
        }}
        onPointerUp={() => {
          setDragging(false);
          const moved = start.current?.moved;
          if (moved && x > max() * 0.7) go();
          else if (!done) setX(0);
          setTimeout(() => (start.current = null), 0);
        }}
        className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-cream text-cranberry lift"
        style={{ transform: `translateX(${x}px)`, transition: dragging ? "none" : "transform 0.25s ease" }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 12h13m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

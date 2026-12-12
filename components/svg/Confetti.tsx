"use client";
import { useMemo } from "react";

const COLORS = ["var(--mustard)", "var(--pink)", "var(--sky)", "var(--cream)", "var(--orange)"];

// Seeded so server and client render the same pieces (no hydration warning).
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * A short confetti burst over the whole screen. Changing `burstKey`
 * replays it. Hidden entirely when the person prefers reduced motion.
 */
export function Confetti({
  count = 48,
  burstKey = 0,
  seed = 7,
}: {
  count?: number;
  burstKey?: number;
  seed?: number;
}) {
  const pieces = useMemo(() => {
    const r = rng(seed + burstKey);
    return Array.from({ length: count }, (_, i) => ({
      i,
      left: r() * 100,
      w: 8 + r() * 8,
      h: 10 + r() * 12,
      c: COLORS[i % COLORS.length],
      dx: (r() - 0.5) * 160,
      rot: 360 + r() * 720,
      dur: 2.8 + r() * 2,
      delay: r() * 0.8,
      round: r() > 0.7,
    }));
  }, [count, burstKey, seed]);

  return (
    <div
      key={burstKey}
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.i}
          className="confetti-piece"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.h,
              background: p.c,
              borderRadius: p.round ? "50%" : 2,
              "--dx": `${p.dx}px`,
              "--rot": `${p.rot}deg`,
              "--dur": `${p.dur}s`,
              "--delay": `${p.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

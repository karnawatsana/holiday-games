"use client";
import { useEffect, useState } from "react";

/** Counts down to `endsAt` (server time), or shows the paused time left. */
export function Countdown({
  endsAt,
  pausedMs,
  skew,
  sizeClass = "text-[7em]",
  warnClass = "text-mustard",
}: {
  endsAt: number | null;
  pausedMs: number | null;
  /** serverNow minus the device clock when the state was fetched. */
  skew: number;
  sizeClass?: string;
  /** Colour for the last ten seconds and "Time!". */
  warnClass?: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const left = pausedMs != null ? pausedMs : Math.max(0, (endsAt ?? 0) - (now + skew));
  const s = Math.ceil(left / 1000);
  const text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const over = pausedMs == null && left <= 0;
  return (
    <div role="timer" aria-label={over ? "Time is up" : `${text} left`} className="flex flex-col items-start">
      <span className={`display ${sizeClass} leading-none tabular-nums ${over || s <= 10 ? warnClass : ""}`}>
        {over ? "Time!" : text}
      </span>
      {pausedMs != null && <span className="label text-base">Paused</span>}
    </div>
  );
}

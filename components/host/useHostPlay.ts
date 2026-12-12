"use client";
import { useState } from "react";
import { ApiError } from "@/lib/client/api";
import { fetchHostPlay } from "@/lib/client/hostApi";
import { useLive } from "@/lib/client/useLive";
import type { HostPlayState } from "@/lib/types";

// The device clock can differ from the server's: measure the gap when the state arrives.
const fetchWithSkew = async () => {
  const d = await fetchHostPlay();
  return { ...d, skew: d.serverNow - Date.now() };
};

const TABLES = ["event", "games", "announcements"];

/** Which game is live, the timer, and recent banners. Also a runner for changes. */
export function useHostPlay() {
  const live = useLive(fetchWithSkew, TABLES);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn: () => Promise<HostPlayState>) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      const d = await fn();
      live.setData({ ...d, skew: d.serverNow - Date.now() });
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { ...live, run, busy, error, skew: live.data?.skew ?? 0 };
}

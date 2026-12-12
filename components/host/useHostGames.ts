"use client";
import { useState } from "react";
import { ApiError } from "@/lib/client/api";
import { fetchHostGames } from "@/lib/client/hostApi";
import { useLive } from "@/lib/client/useLive";
import type { HostGamesState } from "@/lib/types";

const TABLES = ["games", "results"];

/** The games list and all results, kept live. Also a runner for changes. */
export function useHostGames() {
  const live = useLive(fetchHostGames, TABLES);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn: () => Promise<HostGamesState>) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      live.setData(await fn());
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { ...live, run, busy, error, setError };
}

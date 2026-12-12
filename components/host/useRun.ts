"use client";
import { useState } from "react";
import { ApiError } from "@/lib/client/api";
import { useHost } from "./HostShell";
import type { HostState } from "@/lib/types";

/** Runs a host change, shows the new state straight away, and keeps the error text. */
export function useRun() {
  const { setData } = useHost();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn: () => Promise<HostState>) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      setData(await fn());
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}

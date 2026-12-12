"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

/**
 * Keeps a piece of server state fresh. Realtime tells us when to refetch;
 * a 5-second poll is the safety net. `reconnecting` drives the small indicator.
 */
export function useLive<T>(fetcher: () => Promise<T>, tables: string[], pollMs = 5000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [failing, setFailing] = useState(false);
  const [rtOk, setRtOk] = useState(false);
  const [grace, setGrace] = useState(true);
  const fetchRef = useRef(fetcher);
  useEffect(() => {
    fetchRef.current = fetcher;
  });

  const refresh = useCallback(async () => {
    try {
      const d = await fetchRef.current();
      setData(d);
      setError(null);
      setFailing(false);
    } catch (e) {
      setError(e);
      setFailing(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const poll = setInterval(refresh, pollMs);
    const g = setTimeout(() => setGrace(false), 4000);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const kick = () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 250);
    };
    const sb = browserClient();
    let ch = sb.channel(`live-${tables.join("-")}-${Math.random().toString(36).slice(2, 7)}`);
    for (const table of tables) ch = ch.on("postgres_changes", { event: "*", schema: "public", table }, kick);
    ch.subscribe((s) => setRtOk(s === "SUBSCRIBED"));
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", refresh);
    return () => {
      clearInterval(poll);
      clearTimeout(g);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", refresh);
      sb.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollMs, tables.join(",")]);

  return { data, error, refresh, setData, reconnecting: failing || (!rtOk && !grace) };
}

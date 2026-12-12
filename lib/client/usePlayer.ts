"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "./api";
import { useLive } from "./useLive";
import type { PlayerState } from "@/lib/types";

const fetchMe = () => api<PlayerState>("/api/me");
const TABLES = ["players", "teams", "event", "announcements"];

/** The signed-in player's live state. Sends strangers to the join page. */
export function usePlayer() {
  const router = useRouter();
  const live = useLive(fetchMe, TABLES);
  useEffect(() => {
    if (live.error instanceof ApiError && live.error.status === 401) router.replace("/join");
  }, [live.error, router]);
  return live;
}

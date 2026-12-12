"use client";
import { useLive } from "./useLive";
import type { Standings } from "@/lib/standings";

const fetchStandings = async (): Promise<Standings> => {
  const res = await fetch("/api/scoreboard", { cache: "no-store" });
  if (!res.ok) throw new Error("scoreboard");
  return res.json();
};
const TABLES = ["results", "games", "teams", "event"];

/** Live standings. Used by phones and by the big screen. */
export function useStandings() {
  return useLive(fetchStandings, TABLES);
}

export const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

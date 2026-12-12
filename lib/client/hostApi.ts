"use client";
import { ApiError } from "./api";
import type { HostState } from "@/lib/types";

export async function hostFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (typeof init.body === "string") headers.set("content-type", "application/json");
  const res = await fetch(path, { ...init, headers, cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? "Something went wrong. Please try again.");
  return body as T;
}

export const fetchHostState = () => hostFetch<HostState>("/api/host/state");
export const act = (body: Record<string, unknown>) =>
  hostFetch<HostState>("/api/host/action", { method: "POST", body: JSON.stringify(body) });
export const hostPhoto = (id: string, blob: Blob) =>
  hostFetch<HostState>(`/api/host/photo?id=${id}`, { method: "POST", body: blob });

import type { HostGamesState } from "@/lib/types";
export const fetchHostGames = () => hostFetch<HostGamesState>("/api/host/games");
export const gameAct = (body: Record<string, unknown>) =>
  hostFetch<HostGamesState>("/api/host/games", { method: "POST", body: JSON.stringify(body) });
export const saveResults = (body: Record<string, unknown>) =>
  hostFetch<HostGamesState>("/api/host/results", { method: "POST", body: JSON.stringify(body) });

import type { HostPlayState } from "@/lib/types";
export const fetchHostPlay = () => hostFetch<HostPlayState>("/api/host/play");
export const playAct = (body: Record<string, unknown>) =>
  hostFetch<HostPlayState>("/api/host/play", { method: "POST", body: JSON.stringify(body) });

import type { HostVoteState } from "@/lib/types";
export const fetchHostVote = () => hostFetch<HostVoteState>("/api/host/vote");
export const voteAct = (body: Record<string, unknown>) =>
  hostFetch<HostVoteState>("/api/host/vote", { method: "POST", body: JSON.stringify(body) });

import type { HostFinale } from "@/lib/types";
export const fetchHostFinale = () => hostFetch<HostFinale>("/api/host/finale");
export const finaleAct = (body: Record<string, unknown>) =>
  hostFetch<HostFinale>("/api/host/finale", { method: "POST", body: JSON.stringify(body) });

export type HostEvent = { phase: "before" | "live" | "finished"; rehearsal: { players: number; games: number } };
export const fetchHostEvent = () => hostFetch<HostEvent>("/api/host/event");
export const eventAct = (body: Record<string, unknown>) =>
  hostFetch<HostEvent>("/api/host/event", { method: "POST", body: JSON.stringify(body) });

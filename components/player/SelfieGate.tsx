"use client";
import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { CameraCapture } from "./CameraCapture";
import type { PlayerState } from "@/lib/types";

// Shown on every player screen until the player has a selfie on their profile.
export function SelfieGate({ onDone }: { onDone: (s: PlayerState) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <CameraCapture
        busy={busy}
        onCapture={async (blob) => {
          setBusy(true);
          setErr("");
          try {
            onDone(await api<PlayerState>("/api/me/photo", { method: "POST", body: blob }));
          } catch (e) {
            setErr(e instanceof ApiError ? e.message : "Upload failed. Please try again.");
            setBusy(false);
          }
        }}
      />
      {err && (
        <p role="alert" className="fixed inset-x-6 top-4 z-[60] rounded-2xl bg-cream px-4 py-3 text-navy">
          {err}
        </p>
      )}
    </>
  );
}

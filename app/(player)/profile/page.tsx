"use client";
import { useState } from "react";
import { usePlayerCtx } from "@/components/player/PlayerShell";
import { api, ApiError } from "@/lib/client/api";
import { Avatar } from "@/components/ui/Avatar";
import { CameraCapture } from "@/components/player/CameraCapture";
import type { PlayerState } from "@/lib/types";

export default function ProfilePage() {
  const { data, setData } = usePlayerCtx();
  const [draft, setDraft] = useState<string | null>(null);
  const name = draft ?? data?.me.name ?? "";
  const setName = setDraft;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [camera, setCamera] = useState(false);

  if (!data) return <p className="py-10 text-center text-lg">One moment…</p>;

  async function run(fn: () => Promise<PlayerState>, ok: string) {
    if (busy) return;
    setBusy(true);
    setMsg("");
    try {
      const next = await fn();
      setData(next);
      setDraft(null);
      setMsg(ok);
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-6 pt-4">
      <h1 className="display-soft text-4xl">
        My <em className="text-mustard">profile</em>
      </h1>

      <div className="flex items-center gap-4">
        <Avatar name={data.me.name} src={data.me.photoUrl} color={data.team?.color ?? "pink"} size={88} />
        <div className="flex flex-col items-start gap-2">
          <button
            disabled={busy}
            onClick={() => setCamera(true)}
            className="label min-h-12 rounded-full border-2 border-cream px-6 text-base disabled:opacity-50"
          >
            Retake selfie
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api<PlayerState>("/api/me", { method: "PATCH", body: JSON.stringify({ name }) }), "Name saved.");
        }}
        className="flex flex-col gap-3"
      >
        <label htmlFor="n" className="label text-sm">Your name</label>
        <input
          id="n"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-2xl bg-cream px-5 py-3 text-xl text-navy"
        />
        <button
          type="submit"
          disabled={busy || !name.trim() || name.trim() === data.me.name}
          className="btn label min-h-12 self-start rounded-full bg-cream px-8 text-base text-cranberry disabled:opacity-50"
        >
          Save name
        </button>
      </form>

      {msg && <p role="status" className="text-lg">{msg}</p>}
      {camera && (
        <CameraCapture
          busy={busy}
          onCancel={() => setCamera(false)}
          onCapture={async (blob) => {
            await run(() => api<PlayerState>("/api/me/photo", { method: "POST", body: blob }), "Selfie saved.");
            setCamera(false);
          }}
        />
      )}
    </div>
  );
}

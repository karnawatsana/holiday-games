"use client";
import { useEffect, useState } from "react";
import { usePlayerCtx } from "@/components/player/PlayerShell";
import { api, ApiError } from "@/lib/client/api";
import { compressPhoto } from "@/lib/client/compress";
import { Avatar } from "@/components/ui/Avatar";
import { PhotoPicker } from "@/components/player/PhotoPicker";
import type { PlayerState } from "@/lib/types";

export default function ProfilePage() {
  const { data, setData } = usePlayerCtx();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (data) setName((n) => n || data.me.name);
  }, [data]);

  if (!data) return <p className="py-10 text-center text-lg">One moment…</p>;

  async function run(fn: () => Promise<PlayerState>, ok: string) {
    if (busy) return;
    setBusy(true);
    setMsg("");
    try {
      const next = await fn();
      setData(next);
      setName(next.me.name);
      setMsg(ok);
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-6 pt-4">
      <h1 className="display text-4xl">
        My <em className="text-mustard">profile</em>
      </h1>

      <div className="flex items-center gap-4">
        <Avatar name={data.me.name} src={data.me.photoUrl} color={data.team?.color ?? "pink"} size={88} />
        <div className="flex flex-col items-start gap-2">
          <PhotoPicker
            disabled={busy}
            label={data.me.photoUrl ? "Change photo" : "Add a photo"}
            onPick={(f) =>
              run(async () => api<PlayerState>("/api/me/photo", { method: "POST", body: await compressPhoto(f) }), "Photo saved.")
            }
          />
          {data.me.photoUrl && (
            <button
              disabled={busy}
              onClick={() => run(() => api<PlayerState>("/api/me/photo", { method: "DELETE" }), "Photo removed.")}
              className="label min-h-12 px-2 text-base underline underline-offset-4"
            >
              Remove photo
            </button>
          )}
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
    </div>
  );
}

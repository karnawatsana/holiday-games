"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EVENT } from "@/lib/config";
import { api, ApiError } from "@/lib/client/api";
import { Garland } from "@/components/svg/Garland";
import { Avatar } from "@/components/ui/Avatar";
import { CameraCapture } from "@/components/player/CameraCapture";

export default function JoinPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [names, setNames] = useState<string[]>([]);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [focused, setFocused] = useState(false);
  const [camera, setCamera] = useState(false);

  useEffect(() => {
    // Already joined on this phone? Go straight to the team.
    api("/api/me").then(() => router.replace("/team")).catch(() => {});
    fetch("/api/roster").then((r) => r.json()).then((d) => setNames(d.names ?? [])).catch(() => {});
  }, [router]);

  const suggestions = useMemo(() => {
    const q = name.trim().toLowerCase();
    if (!q) return [];
    return names.filter((n) => n.toLowerCase().includes(q) && n.toLowerCase() !== q).slice(0, 5);
  }, [name, names]);

  function took(blob: Blob) {
    setPhoto(blob);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(blob);
    });
    setCamera(false);
  }

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/join", { method: "POST", body: JSON.stringify({ name }) });
      // A failed upload is not fatal: the selfie screen asks again after joining.
      if (photo) await api("/api/me/photo", { method: "POST", body: photo }).catch(() => {});
      router.replace("/team");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not join. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <Garland swags={6} className="h-10 w-full" />
      <form onSubmit={join} className="flex flex-1 flex-col gap-6 px-6 py-6">
        <div className="text-center">
          <p className="label text-sm">{EVENT.dateLabel} · {EVENT.venue}</p>
          <h1 className="display mt-2 text-5xl">
            Join the <em className="text-mustard">Games</em>
          </h1>
        </div>

        <div className="relative">
          <label htmlFor="name" className="label mb-2 block text-sm">Your name</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="go"
            maxLength={40}
            placeholder="Start typing…"
            className="w-full rounded-2xl bg-cream px-5 py-3 text-xl text-navy placeholder:text-navy/60"
          />
          {focused && suggestions.length > 0 && (
            <ul className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl bg-cream text-navy" role="listbox">
              {suggestions.map((s) => (
                <li key={s} role="option" aria-selected="false">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setName(s)}
                    className="min-h-12 w-full px-5 py-3 text-left text-xl active:bg-navy/10"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 text-center">
          <Avatar name={name || "?"} src={preview} color="pink" size={96} />
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => setCamera(true)}
              className="label min-h-12 whitespace-nowrap rounded-full border-2 border-cream px-6 text-base disabled:opacity-50"
            >
              {preview ? "Retake selfie" : "Take your selfie"}
            </button>
            <span className="text-base opacity-90">{preview ? "Looking good." : "Needed to join. Live camera only."}</span>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-2xl bg-cream px-4 py-3 text-navy">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || name.trim().length === 0 || !photo}
          className="btn label mt-auto min-h-14 rounded-full bg-cream px-8 text-lg text-cranberry active:scale-95 disabled:opacity-50"
        >
          {busy ? "Joining…" : "Join"}
        </button>
        <p className="text-center text-base opacity-90">Not on the list? No problem. Type your name and the host will place you.</p>
      </form>
      {camera && <CameraCapture onCapture={took} onCancel={() => setCamera(false)} />}
    </main>
  );
}

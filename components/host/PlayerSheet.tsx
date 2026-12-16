"use client";
import { useRef, useState } from "react";
import { act, hostPhoto } from "@/lib/client/hostApi";
import { compressPhoto } from "@/lib/client/compress";
import { useHost } from "./HostShell";
import { useRun } from "./useRun";
import { Avatar } from "@/components/ui/Avatar";
import { Switch } from "./Switch";

// Everything you can do to one person. Works by tap, so it is fine on a phone.
export function PlayerSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { data } = useHost();
  const { run, busy, error } = useRun();
  const p = data.players.find((x) => x.id === id);
  const [draft, setDraft] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  if (!p) return null;
  const name = draft ?? p.name;
  const team = data.teams.find((t) => t.id === p.teamId);
  const locked = data.event.teamsLocked;
  const teams = data.teams.filter((t) => t.active);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/70 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={`Edit ${p.name}`}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-cream p-5 text-navy sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-4">
          <Avatar name={p.name} src={p.photoUrl} color={team?.color ?? "pink"} size={72} />
          <div className="min-w-0 flex-1">
            <p className="display text-2xl">{p.name}</p>
            <p className="label text-xs">{p.joined ? "Joined" : "Not joined yet"} · {team ? team.name : "Unassigned"}</p>
          </div>
          <button onClick={onClose} className="label min-h-12 px-3 text-base underline underline-offset-4">Close</button>
        </div>

        <form
          className="mt-5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => act({ type: "renamePlayer", id, name })).then((ok) => ok && setDraft(null));
          }}
        >
          <input
            aria-label="Name"
            value={name}
            maxLength={40}
            onChange={(e) => setDraft(e.target.value)}
            className="min-w-0 flex-1 rounded-2xl border-2 border-navy/30 bg-cream px-4 py-2 text-xl"
          />
          <button disabled={busy || !name.trim() || name === p.name} className="btn label min-h-12 rounded-full bg-pine px-5 text-base text-cream disabled:opacity-50">
            Save
          </button>
        </form>

        <h3 className="label mt-5 text-sm">Move to</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {[...teams, null].map((t) => {
            const on = (t?.id ?? null) === p.teamId;
            return (
              <button
                key={t?.id ?? "none"}
                disabled={busy || locked}
                aria-pressed={on}
                onClick={() => run(() => act({ type: "movePlayer", id, teamId: t?.id ?? null }))}
                className={`flex min-h-12 items-center gap-2 rounded-full border-2 border-navy px-4 text-base disabled:opacity-50 ${on ? "bg-navy text-cream" : ""}`}
              >
                {t && <span className="h-5 w-5 rounded-full ring-2 ring-navy" style={{ background: `var(--${t.color})` }} />}
                {t ? t.name : "Unassigned"}
              </button>
            );
          })}
        </div>
        {locked && <p className="mt-2 text-base">Teams are locked. Unlock them in Settings on the host page to move people.</p>}

        {p.teamId && (
          <div className="mt-5">
            <Switch
              label="Team captain"
              on={p.isCaptain}
              disabled={busy}
              onChange={(v) => run(() => act({ type: "setCaptain", id, value: v }))}
            />
          </div>
        )}

        <h3 className="label mt-5 text-sm">Photo</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) await run(async () => hostPhoto(id, await compressPhoto(f)));
            }}
          />
          <button disabled={busy} onClick={() => file.current?.click()} className="btn label min-h-12 rounded-full border-2 border-navy px-5 text-base disabled:opacity-50">
            {p.photoUrl ? "Replace photo" : "Add photo"}
          </button>
          {p.photoUrl && (
            <button disabled={busy} onClick={() => run(() => act({ type: "removePhoto", id }))} className="btn label min-h-12 rounded-full border-2 border-navy px-5 text-base disabled:opacity-50">
              Remove photo
            </button>
          )}
        </div>
        {!p.photoUrl && p.joined && <p className="mt-2 text-base">They will be asked for a selfie on their phone.</p>}

        <div className="mt-6 flex flex-wrap gap-2 border-t border-navy/20 pt-4">
          {p.hasDevice && (
            <button disabled={busy} onClick={() => run(() => act({ type: "unlinkDevice", id }))} className="btn label min-h-12 rounded-full border-2 border-navy px-5 text-base disabled:opacity-50">
              Let them sign in on another phone
            </button>
          )}
          {!confirm ? (
            <button onClick={() => setConfirm(true)} className="btn label min-h-12 rounded-full border-2 border-cranberry px-5 text-base text-cranberry">
              Remove from roster
            </button>
          ) : (
            <button
              disabled={busy}
              onClick={async () => (await run(() => act({ type: "removePlayer", id }))) && onClose()}
              className="btn label min-h-12 rounded-full bg-cranberry px-5 text-base text-cream"
            >
              Tap again to remove {p.name}
            </button>
          )}
        </div>
        {error && <p role="alert" className="mt-3 rounded-2xl bg-cranberry px-4 py-2 text-cream">{error}</p>}
      </div>
    </div>
  );
}

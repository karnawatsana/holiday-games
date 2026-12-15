"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { ApiError } from "@/lib/client/api";
import { fetchHostState, hostFetch } from "@/lib/client/hostApi";
import { useLive } from "@/lib/client/useLive";
import type { HostState } from "@/lib/types";
import { Garland } from "@/components/svg/Garland";

type Ctx = ReturnType<typeof useLive<HostState>> & { data: HostState };
const HostCtx = createContext<Ctx | null>(null);
export const useHost = () => useContext(HostCtx)!;

const TABS = [
  { href: "/host", label: "Home" },
  { href: "/host/roster", label: "People" },
  { href: "/host/games", label: "Games" },
  { href: "/host/finale", label: "Finale" },
  { href: "/host/event", label: "Event" },
];
const TABLES = ["players", "teams", "event"];

export function HostShell({ children }: { children: React.ReactNode }) {
  const live = useLive(fetchHostState, TABLES);
  const path = usePathname();
  const needsPin = live.error instanceof ApiError && live.error.status === 401;

  if (needsPin) return <PinForm onDone={live.refresh} />;
  if (!live.data) return <p className="py-20 text-center text-lg">One moment…</p>;

  return (
    <HostCtx.Provider value={live as Ctx}>
      <div className="mx-auto max-w-3xl px-4">
        <header className="pt-2">
          <Garland swags={8} className="h-9 w-full" />
          <div className="flex items-center gap-2 py-2">
            <p className="label mr-auto text-lg">Host</p>
            {live.reconnecting && <span role="status" className="label rounded-full bg-cream px-3 py-1 text-xs text-cranberry">Reconnecting…</span>}
            <a href="/board" target="_blank" rel="noreferrer" className="label glass inline-flex min-h-12 items-center rounded-full px-4 text-base">
              Big screen
            </a>
            <button
              className="label glass min-h-12 rounded-full px-4 text-base"
              onClick={async () => {
                await hostFetch("/api/host/login", { method: "DELETE" });
                location.reload();
              }}
            >
              Log out
            </button>
          </div>
        </header>
        <main className="pt-4 pb-28">{children}</main>
        <nav aria-label="Host sections" className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <ul className="glass mx-auto flex max-w-xl gap-1 rounded-full p-1.5" style={{ background: "rgba(150, 17, 12, 0.94)" }}>
            {TABS.map((t) => {
              const on = t.href === "/host" ? path === "/host" : path.startsWith(t.href);
              return (
                <li key={t.href} className="flex-1">
                  <Link
                    href={t.href}
                    aria-current={on ? "page" : undefined}
                    className={`label flex min-h-12 items-center justify-center rounded-full text-base ${on ? "bg-cream text-cranberry" : ""}`}
                  >
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </HostCtx.Provider>
  );
}

function PinForm({ onDone }: { onDone: () => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6">
      <h1 className="display text-5xl">
        Host <em className="text-mustard">PIN</em>
      </h1>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          try {
            await hostFetch("/api/host/login", { method: "POST", body: JSON.stringify({ pin }) });
            onDone();
          } catch (x) {
            setErr(x instanceof ApiError ? x.message : "Could not sign in.");
          }
          setBusy(false);
        }}
      >
        <label htmlFor="pin" className="label text-sm">Enter your PIN</label>
        <input
          id="pin"
          inputMode="numeric"
          type="password"
          autoComplete="current-password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          className="w-full rounded-2xl bg-cream px-5 py-3 text-2xl text-navy"
        />
        {err && <p role="alert" className="rounded-2xl bg-cream px-4 py-3 text-navy">{err}</p>}
        <button disabled={busy || !pin} className="btn label min-h-14 rounded-full bg-cream px-8 text-lg text-cranberry disabled:opacity-50">
          {busy ? "Checking…" : "Open console"}
        </button>
      </form>
    </main>
  );
}

"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { playAct } from "@/lib/client/hostApi";
import { useHostPlay } from "./useHostPlay";

const PRESETS = ["Lunch is ready", "Gather at the start line", "Five minutes to the next game", "Photo time, everyone"];

export function Announce() {
  const p = useHostPlay();
  const [text, setText] = useState("");
  // One id per message: a double tap sends the same id, which the server stores once.
  const [clientId, setClientId] = useState(() => crypto.randomUUID());
  const [sent, setSent] = useState(false);

  async function send() {
    const ok = await p.run(() => playAct({ type: "announce", message: text, clientId }));
    if (ok) {
      setText("");
      setClientId(crypto.randomUUID());
      setSent(true);
      setTimeout(() => setSent(false), 2500);
    }
  }
  return (
    <Card title="Announce">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((m) => (
            <button key={m} className="btn label min-h-12 rounded-full border-2 border-navy px-4 text-sm" onClick={() => setText(m)}>
              {m}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-lg">
          <span className="font-semibold">Message for every phone and the big screen</span>
          <textarea
            rows={2}
            maxLength={140}
            className="rounded-xl border-2 border-navy bg-cream p-3 text-lg"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <span className="text-base opacity-80">{text.length} of 140</span>
        </label>
        <div className="flex items-center gap-3">
          <button className="btn label min-h-12 rounded-full bg-pine px-6 text-base text-cream disabled:opacity-50" disabled={p.busy || !text.trim()} onClick={send}>
            Send to everyone
          </button>
          {sent && <span role="status" className="text-lg font-semibold">Sent</span>}
        </div>
        {p.error && <p role="alert" className="text-lg font-semibold text-cranberry">{p.error}</p>}
        {p.data && p.data.announcements.length > 0 && (
          <ul className="flex flex-col gap-2 border-t-2 border-navy/20 pt-3">
            {p.data.announcements.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 text-lg">
                <span>{a.message}</span>
                <button className="btn label min-h-12 shrink-0 rounded-full border-2 border-navy px-4 text-sm" disabled={p.busy} onClick={() => p.run(() => playAct({ type: "removeAnnouncement", id: a.id }))}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

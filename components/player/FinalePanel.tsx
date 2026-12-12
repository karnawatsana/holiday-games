"use client";
import { useEffect, useRef, useState } from "react";
import { Confetti } from "@/components/svg/Confetti";
import { api, ApiError } from "@/lib/client/api";
import { useLive } from "@/lib/client/useLive";
import { ordinal } from "@/lib/client/useStandings";
import type { FinalePhone, FinaleRiddlePhone } from "@/lib/types";

type View = FinalePhone & { skew: number };
const fetchFinale = async (): Promise<View> => {
  const { finale } = await api<{ finale: FinalePhone }>("/api/finale");
  return { ...finale, skew: finale.serverNow - Date.now() };
};
const TABLES = ["event", "riddle_progress", "finale_teams", "games"];
const withSkew = (f: FinalePhone): View => ({ ...f, skew: f.serverNow - Date.now() });

/** Seconds left until a server time, ticking. 0 when it has passed. */
function useSecondsLeft(until: number | null, skew: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [until]);
  return until ? Math.max(0, Math.ceil((until - (now + skew)) / 1000)) : 0;
}

const STATE_LABEL: Record<FinaleRiddlePhone["state"], string> = { locked: "Locked", open: "Open", hint: "Hint available", solved: "Solved" };

function RiddleCard({ r, view, onUpdate }: { r: FinaleRiddlePhone; view: View; onUpdate: (v: View) => void }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const wait = useSecondsLeft(r.lockedUntil, view.skew);
  const canAnswer = view.status === "running" && (r.state === "open" || r.state === "hint") && wait === 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !text.trim() || !canAnswer) return;
    setBusy(true);
    setNote("");
    try {
      const res = await api<{ correct: boolean; finale: FinalePhone }>("/api/finale/answer", { method: "POST", body: JSON.stringify({ riddleId: r.id, answer: text }) });
      onUpdate(withSkew(res.finale));
      if (res.correct) setText("");
      else {
        setShake((n) => n + 1);
        setNote("Not quite. Have another go.");
      }
    } catch (err) {
      setShake((n) => n + 1);
      setNote(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`rounded-[20px] border-4 p-4 ${r.state === "solved" ? "border-pine bg-pine/10" : "border-navy/20"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="display text-3xl">{r.n}</span>
        <span className={`label rounded-full border-2 px-3 py-1 text-sm ${r.state === "solved" ? "border-pine bg-pine text-cream" : r.state === "hint" ? "border-navy bg-mustard" : "border-navy"}`}>
          {STATE_LABEL[r.state]}
        </span>
      </div>
      {r.text ? <p className="mt-2 text-xl">{r.text}</p> : <p className="mt-2 text-xl">This riddle unlocks when the host starts the finale.</p>}
      {r.hint && (
        <p className="mt-3 rounded-2xl bg-mustard px-4 py-3 text-lg font-semibold">
          <span className="label block text-sm">Hint</span>
          {r.hint}
        </p>
      )}
      {(r.state === "open" || r.state === "hint") && (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
          <div key={shake} className={shake ? "shake" : ""}>
            <label className="sr-only" htmlFor={`a-${r.id}`}>Answer to riddle {r.n}</label>
            <input
              id={`a-${r.id}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={view.status !== "running"}
              autoComplete="off"
              autoCapitalize="none"
              maxLength={80}
              placeholder="Type your answer"
              className="min-h-14 w-full rounded-2xl border-2 border-navy bg-cream px-4 text-xl disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={!canAnswer || busy || !text.trim()}
            className="btn label min-h-14 rounded-full bg-pine px-6 text-base text-cream disabled:opacity-50"
          >
            {wait > 0 ? `Wait ${wait} s` : "Check answer"}
          </button>
          {note && <p role="status" className="text-lg font-semibold text-cranberry">{note}</p>}
        </form>
      )}
    </li>
  );
}

function WordBoard({ view, onUpdate }: { view: View; onUpdate: (v: View) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const letters = (draft ?? view.letters).padEnd(view.slots, ".");
  const editable = view.status === "running";

  function save(next: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const res = await api<{ finale: FinalePhone }>("/api/finale/letters", { method: "POST", body: JSON.stringify({ letters: next }) });
        onUpdate(withSkew(res.finale));
      } catch {
        /* the next poll puts the saved letters back */
      }
      setDraft(null);
    }, 500);
  }
  function setSlot(i: number, ch: string) {
    const arr = letters.split("");
    arr[i] = /^[A-Za-z]$/.test(ch) ? ch.toUpperCase() : ".";
    const next = arr.join("");
    setDraft(next);
    save(next);
    if (/^[A-Za-z]$/.test(ch)) refs.current[i + 1]?.focus();
  }

  return (
    <section aria-label="Word board">
      <h2 className="label text-sm">Your word board</h2>
      <p className="mt-1 text-lg">Type each letter card your team finds, in any order.</p>
      <div className="mt-3 flex justify-between gap-1">
        {Array.from({ length: view.slots }, (_, i) => (
          <input
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            value={letters[i] === "." ? "" : letters[i]}
            disabled={!editable}
            maxLength={1}
            autoComplete="off"
            autoCapitalize="characters"
            aria-label={`Letter ${i + 1}`}
            onChange={(e) => setSlot(i, e.target.value.slice(-1))}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !letters[i].replace(".", "")) refs.current[i - 1]?.focus();
            }}
            className="display h-16 min-w-12 flex-1 rounded-2xl border-2 border-navy bg-cream text-center text-3xl uppercase disabled:opacity-60"
          />
        ))}
      </div>
    </section>
  );
}

function FinalWord({ view, onUpdate }: { view: View; onUpdate: (v: View) => void }) {
  const [word, setWord] = useState("");
  const [note, setNote] = useState("");
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const wait = useSecondsLeft(view.final.lockedUntil, view.skew);
  const done = view.final.finishedAt != null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !word.trim() || wait > 0) return;
    setBusy(true);
    setNote("");
    try {
      const res = await api<{ correct: boolean; finale: FinalePhone }>("/api/finale/final", { method: "POST", body: JSON.stringify({ word }) });
      onUpdate(withSkew(res.finale));
      if (!res.correct) {
        setShake((n) => n + 1);
        setNote("That is not the word. Take 30 seconds to think.");
      }
    } catch (err) {
      setShake((n) => n + 1);
      setNote(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section role="status" className="rounded-[20px] border-4 border-mustard p-4 text-center">
        <Confetti count={70} burstKey={1} />
        <p className="display text-4xl">Locked in!</p>
        <p className="mt-1 text-xl font-semibold">{view.final.rank ? `You finished ${ordinal(view.final.rank)}.` : "Your team finished."} Well played.</p>
      </section>
    );
  }
  return (
    <section>
      <h2 className="label text-sm">The final clue</h2>
      <p className="display mt-1 text-3xl">{view.clue}</p>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
        <div key={shake} className={shake ? "shake" : ""}>
          <label className="sr-only" htmlFor="final-word">Final word</label>
          <input
            id="final-word"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            disabled={view.status !== "running" || wait > 0}
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={30}
            placeholder="Type the final word"
            className="min-h-14 w-full rounded-2xl border-2 border-navy bg-cream px-4 text-xl uppercase disabled:opacity-60"
          />
        </div>
        <button type="submit" disabled={busy || !word.trim() || wait > 0 || view.status !== "running"} className="btn label min-h-14 rounded-full bg-pine px-6 text-base text-cream disabled:opacity-50">
          {wait > 0 ? `Try again in ${wait} s` : "Lock in our word"}
        </button>
        {note && <p role="status" className="text-lg font-semibold text-cranberry">{note}</p>}
      </form>
    </section>
  );
}

/** The Clue Chase on a team's phone. */
export function FinalePanel() {
  const { data, setData } = useLive(fetchFinale, TABLES);
  if (!data) return null;
  if (!data.teamId) return <p className="text-xl">You can join in the Clue Chase once you are on a team.</p>;

  return (
    <div className="flex flex-col gap-5 text-navy">
      {data.status === "paused" && <p role="status" className="rounded-2xl bg-mustard px-4 py-3 text-xl font-semibold">The host has paused the finale. Hold tight.</p>}
      {data.status === "idle" && <p className="text-xl">The Clue Chase starts soon. Stay with your team.</p>}
      {data.status === "done" && <p role="status" className="rounded-2xl bg-mustard px-4 py-3 text-xl font-semibold">The finale is over. Thank you for playing.</p>}
      <ul className="flex flex-col gap-3">
        {data.riddles.map((r) => (
          <RiddleCard key={r.id} r={r} view={data} onUpdate={setData} />
        ))}
      </ul>
      {data.status !== "idle" && <WordBoard view={data} onUpdate={setData} />}
      {data.clue && <FinalWord view={data} onUpdate={setData} />}
    </div>
  );
}

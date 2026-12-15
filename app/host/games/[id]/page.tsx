"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { saveResults } from "@/lib/client/hostApi";
import { SCORING, parseSeconds, scoreGame, type Field, type Raw } from "@/lib/scoring";
import { useHost } from "@/components/host/HostShell";
import { useHostGames } from "@/components/host/useHostGames";
import { Title } from "@/components/ui/Title";
import { Card } from "@/components/ui/Card";
import { VoteConsole } from "@/components/host/VoteConsole";

type Cell = string | boolean;
type Draft = { mode: "values" | "order"; cells: Record<string, Record<string, Cell>>; override: Record<string, string>; order: string[] };

const input = "w-full rounded-2xl border-2 border-navy/30 bg-cream px-3 py-2 text-xl";

/** Typed cell -> number (or null when blank or not a number). */
function toNumber(f: Field, v: Cell | undefined): number | null | "bad" {
  if (typeof v !== "string" || v.trim() === "") return null;
  const n = f.kind === "seconds" ? parseSeconds(v) : Number(v.replace(",", "."));
  return n == null || !Number.isFinite(n) || n < 0 ? "bad" : n;
}


type TeamLite = { id: string };
/** Turns the typed form into results, and notes whether anything is not a number. */
function buildEntries(teams: TeamLite[], fields: Field[], d: Draft) {
  let bad = false;
  const entries = teams.map((t) => {
    const raw: Raw = {};
    if (d.mode === "order") {
      const i = d.order.indexOf(t.id);
      if (i >= 0) raw.place = i + 1;
    } else {
      for (const f of fields) {
        if (f.kind === "flag") {
          if (d.cells[t.id]?.[f.key] === true) raw[f.key] = true;
        } else {
          const n = toNumber(f, d.cells[t.id]?.[f.key]);
          if (n === "bad") bad = true;
          else if (n !== null) raw[f.key] = n;
        }
      }
    }
    const o = d.override[t.id]?.trim();
    const ov = o ? Number(o.replace(",", ".")) : null;
    if (o && !Number.isFinite(ov)) bad = true;
    return { teamId: t.id, raw, overridePoints: ov != null && Number.isFinite(ov) ? ov : null };
  });
  return { entries, invalid: bad };
}

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const { data: host } = useHost();
  const g = useHostGames();
  const teams = host.teams.filter((t) => t.active);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [note, setNote] = useState("");

  const game = g.data?.games.find((x) => x.id === id);
  const fields = game ? SCORING[game.scoringType].fields : [];

  // What the server has, as editable text. A draft (if any) wins.
  const saved: Draft | null = useMemo(() => {
    if (!g.data || !game) return null;
    const cells: Draft["cells"] = {};
    const override: Draft["override"] = {};
    const places: { id: string; place: number }[] = [];
    for (const t of teams) {
      const r = g.data.results.find((x) => x.gameId === id && x.teamId === t.id);
      cells[t.id] = {};
      for (const [k, v] of Object.entries(r?.raw ?? {})) cells[t.id][k] = typeof v === "boolean" ? v : String(v);
      override[t.id] = r?.overridePoints == null ? "" : String(r.overridePoints);
      const p = Number((r?.raw as Raw | undefined)?.place);
      places.push({ id: t.id, place: Number.isFinite(p) ? p : 999 });
    }
    places.sort((a, b) => a.place - b.place);
    return {
      mode: game.config.rankMode === "order" || game.scoringType === "finish_order" ? "order" : "values",
      cells, override, order: places.map((p) => p.id),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.data, id, game?.config.rankMode, game?.scoringType, teams.length]);

  const d = draft ?? saved;
  if (!g.data || !game || !d) return <p className="py-10 text-center text-lg">One moment…</p>;

  const edit = (fn: (x: Draft) => Draft) => setDraft(fn(structuredClone(d)));

  const { entries, invalid } = buildEntries(teams, fields, d);
  const rules = { scoring_type: game.scoringType, multiplier: game.multiplier, config: { ...game.config, rankMode: d.mode } };
  const preview = scoreGame(rules, entries);
  const missing = preview.rows.filter((r) => r.rank === null).length;

  async function save() {
    if (invalid) return setNote("Some entries are not numbers. Please check the red boxes.");
    setNote("");
    const ok = await g.run(() => saveResults({ gameId: id, rankMode: d!.mode, entries }));
    if (ok) {
      setDraft(null);
      setNote("Saved. Phones and the scoreboard update now.");
    }
  }
  const move = (teamId: string, dir: -1 | 1) =>
    edit((x) => {
      const i = x.order.indexOf(teamId);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= x.order.length) return x;
      [x.order[i], x.order[j]] = [x.order[j], x.order[i]];
      return x;
    });

  const rowResult = (teamId: string) => preview.rows.find((r) => r.teamId === teamId)!;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/host/games" className="label min-h-12 self-start text-base underline underline-offset-4">← All games</Link>
      <Title before="" accent={game.name} as="h1" className="text-4xl" />
      <p className="text-lg">
        {SCORING[game.scoringType].summary}
        {game.scoringType === "time_with_penalty" && ` Each torn section adds ${game.config.penaltySeconds ?? 10} seconds.`}
        {game.scoringType === "combined_time" && ` A miss counts as ${game.config.missSeconds ?? 60} seconds.`}
        {game.multiplier > 1 && ` Points count x${game.multiplier}.`}
      </p>
      {game.scoringType === "vote" && (
        <>
          <VoteConsole />
          <h2 className="display text-3xl">Points by <em className="text-mustard">hand</em></h2>
          <p className="text-lg">The vote fills these in once every team has drunk. Only type here to override it.</p>
        </>
      )}

      {game.scoringType !== "finish_order" && game.scoringType !== "vote" && (
      <div className="flex gap-3" role="group" aria-label="How to enter results">
        {(["values", "order"] as const).map((m) => (
          <button
            key={m}
            aria-pressed={d.mode === m}
            onClick={() => edit((x) => ({ ...x, mode: m }))}
            className={`label min-h-12 flex-1 rounded-full border-2 border-cream px-4 text-base ${d.mode === m ? "bg-cream text-cranberry" : ""}`}
          >
            {m === "values" ? "Type results" : "Put in order"}
          </button>
        ))}
      </div>
      )}

      {d.mode === "order" ? (
        <ol className="flex flex-col gap-3">
          {d.order.map((tid, i) => {
            const t = teams.find((x) => x.id === tid)!;
            const r = rowResult(tid);
            return (
              <li
                key={tid}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", tid)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const from = e.dataTransfer.getData("text/plain");
                  edit((x) => {
                    const a = x.order.indexOf(from), b = x.order.indexOf(tid);
                    if (a >= 0 && b >= 0 && a !== b) x.order.splice(b, 0, x.order.splice(a, 1)[0]);
                    return x;
                  });
                }}
                className="flex items-center gap-3 rounded-[20px] bg-cream p-3 text-navy"
              >
                <span className="display w-8 text-center text-3xl">{i + 1}</span>
                <span className="h-6 w-6 rounded-full ring-2 ring-navy" style={{ background: `var(--${t.color})` }} />
                <span className="flex-1 text-xl">{t.name}</span>
                <span className="label text-xs">{r.points != null ? `${r.points} ${r.points === 1 ? "pt" : "pts"}` : ""}</span>
                <button aria-label={`Move ${t.name} up`} disabled={i === 0} onClick={() => move(tid, -1)} className="min-h-12 min-w-12 text-2xl disabled:opacity-30">↑</button>
                <button aria-label={`Move ${t.name} down`} disabled={i === d.order.length - 1} onClick={() => move(tid, 1)} className="min-h-12 min-w-12 text-2xl disabled:opacity-30">↓</button>
              </li>
            );
          })}
        </ol>
      ) : (
        <ul className="flex flex-col gap-4">
          {teams.map((t) => {
            const r = rowResult(t.id);
            return (
              <li key={t.id}>
                <Card color={t.color}>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="display text-2xl">{t.name}</h2>
                    <p className="label text-right text-xs">
                      {r.label ? `${r.label}` : "—"}
                      <br />
                      {r.rank != null && <span className="text-sm">Place {r.rank} · {r.points} {r.points === 1 ? "pt" : "pts"}</span>}
                    </p>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {fields.map((f) =>
                      f.kind === "flag" ? (
                        <button
                          key={f.key}
                          aria-pressed={d.cells[t.id]?.[f.key] === true}
                          onClick={() => edit((x) => { x.cells[t.id] = { ...x.cells[t.id], [f.key]: !(x.cells[t.id]?.[f.key] === true) }; return x; })}
                          className={`label min-h-12 self-end rounded-full border-2 border-navy px-3 text-sm ${d.cells[t.id]?.[f.key] === true ? "bg-navy text-cream" : ""}`}
                        >
                          {f.label}
                        </button>
                      ) : (
                        <label key={f.key} className="flex flex-col gap-1 text-base">
                          {f.label}
                          <input
                            inputMode="decimal"
                            value={String(d.cells[t.id]?.[f.key] ?? "")}
                            aria-invalid={toNumber(f, d.cells[t.id]?.[f.key]) === "bad"}
                            onChange={(e) => edit((x) => { x.cells[t.id] = { ...x.cells[t.id], [f.key]: e.target.value }; return x; })}
                            className={`${input} ${toNumber(f, d.cells[t.id]?.[f.key]) === "bad" ? "border-cranberry" : ""}`}
                          />
                        </label>
                      ),
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <details className="rounded-[20px] border-2 border-cream/60 p-4">
        <summary className="label min-h-12 cursor-pointer py-3 text-base">Change points by hand</summary>
        <div className="rounded-[20px] bg-cream p-4 text-navy">
        <p className="text-base">Type points for a team to replace what the ranking gives it. Leave blank to use the ranking.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {teams.map((t) => (
            <label key={t.id} className="flex flex-col gap-1 text-base">
              {t.name}
              <input inputMode="decimal" placeholder={rowResult(t.id).basePoints != null ? String(rowResult(t.id).basePoints) : ""} value={d.override[t.id] ?? ""} onChange={(e) => edit((x) => { x.override[t.id] = e.target.value; return x; })} className={input} />
            </label>
          ))}
        </div>
      </div>
      </details>

      <p className="text-lg" role="status">
        {missing > 0 ? `Waiting for ${missing} more ${missing === 1 ? "team" : "teams"} before points are given.` : "Every team has a result. Save to give out the points."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={g.busy} onClick={save} className="btn label min-h-14 rounded-full bg-cream px-8 text-lg text-cranberry disabled:opacity-50">
          {g.busy ? "Saving…" : "Save results"}
        </button>
        <button disabled={g.busy || !g.data.canUndo} onClick={async () => { if (await g.run(() => saveResults({ undo: true }))) { setDraft(null); setNote("Last change undone."); } }} className="label min-h-12 rounded-full border-2 border-cream px-6 text-base disabled:opacity-40">
          Undo last change
        </button>
        {draft && <button onClick={() => { setDraft(null); setNote(""); }} className="label min-h-12 px-4 text-base underline underline-offset-4">Discard edits</button>}
      </div>
      {(note || g.error) && <p role="alert" className="rounded-2xl bg-cream px-4 py-3 text-lg text-navy">{g.error || note}</p>}
    </div>
  );
}

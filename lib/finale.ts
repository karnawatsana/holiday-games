// Clue Chase rules. Pure functions, so they can be checked by hand.
export const MISSES_BEFORE_COOLDOWN = 3;
export const COOLDOWN_MS = 5_000;
export const FINAL_LOCK_MS = 30_000;

/** Lower case, no accents, punctuation turned to spaces, spaces collapsed. */
export const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const squash = (s: string) => norm(s).replace(/ /g, "");

/** Right if it matches an accepted answer, ignoring case, punctuation and spaces. */
export function isCorrect(given: string, aliases: string[]) {
  const g = squash(given);
  return g.length > 0 && aliases.some((a) => squash(a) === g);
}

/** The slots a team fills in: one character per riddle, A to Z or "." for empty. */
export function cleanLetters(input: unknown, slots: number) {
  const s = typeof input === "string" ? input.toUpperCase() : "";
  return Array.from({ length: slots }, (_, i) => (/^[A-Z]$/.test(s[i] ?? "") ? s[i] : ".")).join("");
}
export const lettersFilled = (letters: string) => letters.replace(/[^A-Z]/g, "").length;

/** The final word is the riddles' letters in riddle order. Only the server knows it. */
export const finalWord = (riddles: { position: number; letter: string }[]) =>
  [...riddles].sort((a, b) => a.position - b.position).map((r) => r.letter.toUpperCase()).join("");

export const isFinalWord = (given: string, word: string) => {
  const g = given.toUpperCase().replace(/[^A-Z]/g, "");
  return g.length > 0 && g === word.toUpperCase();
};

/** Time the finale has really been running, not counting a pause. */
export const elapsedMs = (startedAt: number | null, pausedAt: number | null, now: number) =>
  startedAt == null ? 0 : Math.max(0, (pausedAt ?? now) - startedAt);

export const autoHintOpen = (elapsed: number, minutes: number | null) => minutes != null && elapsed >= minutes * 60_000;

/** After a wrong answer: the new miss count, and when the cooldown ends (if it starts now). */
export function afterMiss(misses: number, now: number) {
  const m = misses + 1;
  return m >= MISSES_BEFORE_COOLDOWN ? { misses: 0, lockedUntil: now + COOLDOWN_MS } : { misses: m, lockedUntil: null };
}

/** Suggested finish order: finishers by time, then the rest by progress. */
export function suggestOrder(
  teams: { id: string; finishedAt: number | null; solved: number; letters: number; position: number }[],
) {
  return [...teams]
    .sort((a, b) => {
      if (a.finishedAt != null && b.finishedAt != null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt != null) return -1;
      if (b.finishedAt != null) return 1;
      return b.solved - a.solved || b.letters - a.letters || a.position - b.position;
    })
    .map((t) => t.id);
}

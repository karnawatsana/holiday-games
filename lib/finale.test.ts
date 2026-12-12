import test from "node:test";
import assert from "node:assert/strict";
import { afterMiss, autoHintOpen, cleanLetters, elapsedMs, finalWord, isCorrect, isFinalWord, lettersFilled, norm, suggestOrder } from "./finale.ts";

const candy = ["candy cane", "candycane", "cane", "mini candy cane"];

test("answers ignore case, extra spaces and punctuation", () => {
  assert.equal(isCorrect("Candy Cane", candy), true);
  assert.equal(isCorrect("  candy    cane  ", candy), true);
  assert.equal(isCorrect("CANE!", candy), true);
  assert.equal(isCorrect("candy-cane", candy), true);
  assert.equal(isCorrect("candy", candy), false);
  assert.equal(isCorrect("", candy), false);
  assert.equal(isCorrect("   ", candy), false);
  assert.equal(norm("  Crème  Brûlée "), "creme brulee");
});

test("aliases from the table are accepted", () => {
  assert.equal(isCorrect("Toilet roll", ["toilet paper", "toilet roll", "toilet paper roll"]), true);
  assert.equal(isCorrect("bauble", ["ornament", "bauble", "christmas ornament"]), true);
  assert.equal(isCorrect("lemons", ["lemon"]), false);
});

test("the final word is TINSEL, and only TINSEL", () => {
  const riddles = ["T", "I", "N", "S", "E", "L"].map((letter, i) => ({ position: i + 1, letter }));
  const word = finalWord(riddles);
  assert.equal(word, "TINSEL");
  assert.equal(isFinalWord("tinsel", word), true);
  assert.equal(isFinalWord(" Tinsel ", word), true);
  for (const wrong of ["LISTEN", "SILENT", "ENLIST", "INLETS", "TINSELS", "TINSE", ""]) assert.equal(isFinalWord(wrong, word), false, wrong);
});

test("letter slots are cleaned to one capital or a dot each", () => {
  assert.equal(cleanLetters("ti.s", 6), "TI.S..");
  assert.equal(cleanLetters("T1N$EL!!", 6), "T.N.EL");
  assert.equal(cleanLetters(null, 6), "......");
  assert.equal(lettersFilled("TI.S.."), 3);
});

test("three misses in a row start a 5 second cooldown, then the count restarts", () => {
  assert.deepEqual(afterMiss(0, 1000), { misses: 1, lockedUntil: null });
  assert.deepEqual(afterMiss(1, 1000), { misses: 2, lockedUntil: null });
  assert.deepEqual(afterMiss(2, 1000), { misses: 0, lockedUntil: 6000 });
});

test("auto hints open after the set time and do not count a pause", () => {
  assert.equal(autoHintOpen(299_999, 5), false);
  assert.equal(autoHintOpen(300_000, 5), true);
  assert.equal(autoHintOpen(10_000_000, null), false);
  // started at 0, paused at 200 s: still 200 s elapsed 10 minutes later
  assert.equal(elapsedMs(0, 200_000, 800_000), 200_000);
  assert.equal(elapsedMs(0, null, 800_000), 800_000);
  assert.equal(elapsedMs(null, null, 800_000), 0);
});

test("finish order: finishers by time, then progress", () => {
  const t = (id: string, finishedAt: number | null, solved: number, letters: number, position: number) => ({ id, finishedAt, solved, letters, position });
  assert.deepEqual(
    suggestOrder([t("A", 500, 6, 6, 1), t("B", 300, 6, 6, 2), t("C", null, 5, 6, 3), t("D", null, 5, 4, 4), t("E", null, 6, 1, 5)]),
    ["B", "A", "E", "C", "D"],
  );
});

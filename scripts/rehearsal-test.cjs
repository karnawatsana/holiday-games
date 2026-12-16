// Full rehearsal with real browsers: six phones, one host and one big screen play all 8 games
// (including a tie and the Naughty or Nice vote), then end on the podium.
// It checks the scoreboard against a hand calculation and times how fast host changes reach every screen.
//
//   BASE_URL=https://your-site.vercel.app HOST_PIN=1234 node scripts/rehearsal-test.cjs
//
// Needs Playwright:  npm i -D playwright && npx playwright install chromium
// Safe by design: it refuses to run if the event has any people or scores, and it removes
// everything it made when it finishes (people, scores, votes, banners). Teams go back to how they were.
const { chromium } = require("playwright");

const B = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const PIN = process.env.HOST_PIN;
if (!PIN) {
  console.error("Set HOST_PIN (and BASE_URL for the deployed site).");
  process.exit(1);
}
const sec = (ms) => (ms / 1000).toFixed(1) + "s";
let failures = 0;
const check = (name, pass, extra = "") => {
  if (!pass) failures++;
  console.log((pass ? "PASS " : "FAIL ") + name + (extra ? "  " + extra : ""));
};
const T0 = Date.now();

// ---- The plan, worked out by hand -------------------------------------------------------------
// Three teams, so first place = 3 points, second = 2, last = 1. The finale counts double: 6, 4, 2.
// Teams are called A, B and C (in the order they appear in the host console).
//   Game 1 Hungry Reindeer Relay  (order)  1st A, 2nd B, 3rd C      -> A 3, B 2, C 1
//   Game 2 Snowman Wrap           (time)   A 50 s; B 40 s + 1 torn section = 50 s (a TIE); C 70 s
//                                           A and B share first (3 each), C is third (1)  -> A 3, B 3, C 1
//   Game 3 Chimney Drop           (order)  1st B, 2nd C, 3rd A      -> B 3, C 2, A 1
//   Game 4 Christmas Touchdown    (order)  1st C, 2nd A, 3rd B      -> C 3, A 2, B 1
//   Game 5 Cup Tree Sprint        (order)  1st A, 2nd C, 3rd B      -> A 3, C 2, B 1
//   Game 6 Sleep Mask Cup Crush   (order)  1st B, 2nd A, 3rd C      -> B 3, A 2, C 1
//   Game 7 Naughty or Nice        (vote)   see below                -> C 3, A 2, B 1
//   Game 8 Head, Shoulders, Knees and Cups (order, double) 1st C, 2nd B, 3rd A -> C 6, B 4, A 2
// Vote: each team drinks once. A guessing team that is right scores 1; the drinking team scores 1 for each team it fooled.
//   Round 1 A drinks: B right, C wrong  -> B 1, A 1
//   Round 2 B drinks: A right, C right  -> A 1, C 1
//   Round 3 C drinks: A wrong, B wrong  -> C 2
//   Vote totals A 2, B 1, C 3  -> game points C 3, A 2, B 1
// Totals: A 18, B 18, C 19.  C is first. A and B tie, so both are second (rank 2).
const PLAN = {
  order: [
    ["A", "B", "C"], // game 1: best to worst
    null, // game 2 is typed as times
    ["B", "C", "A"], // game 3
    ["C", "A", "B"], // game 4
    ["A", "C", "B"], // game 5
    ["B", "A", "C"], // game 6
    null, // game 7 is the vote
    ["C", "B", "A"], // game 8
  ],
  snowman: { A: { time: 50, torn: 0 }, B: { time: 40, torn: 1 }, C: { time: 70, torn: 0 } },
  points: [
    { A: 3, B: 2, C: 1 },
    { A: 3, B: 3, C: 1 },
    { A: 1, B: 3, C: 2 },
    { A: 2, B: 1, C: 3 },
    { A: 3, B: 1, C: 2 },
    { A: 2, B: 3, C: 1 },
    { A: 2, B: 1, C: 3 },
    { A: 2, B: 4, C: 6 },
  ],
  totals: { A: 18, B: 18, C: 19 },
  lemons: { A: "ZZT A2", B: "ZZT B1", C: "ZZT C2" },
  // [drinking team, then each guessing team and whether it guesses right]
  rounds: [
    ["A", { B: true, C: false }],
    ["B", { A: true, C: true }],
    ["C", { A: false, B: false }],
  ],
};
const NAMES = ["ZZT A1", "ZZT A2", "ZZT B1", "ZZT B2", "ZZT C1", "ZZT C2"];
const LETTERS = ["A", "B", "C"];

(async () => {
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const host = (await browser.newContext()).request;
  const anon = (await browser.newContext()).request;
  const login = await host.post(B + "/api/host/login", { data: { pin: PIN } });
  if (!login.ok()) {
    console.error("Host login failed. Check HOST_PIN and BASE_URL.");
    process.exit(1);
  }
  const get = (p) => host.get(B + p).then((r) => r.json());
  const post = (p, d) => host.post(B + p, { data: d, timeout: 120000 }).then(async (r) => ({ s: r.status(), j: await r.json().catch(() => ({})) }));
  const must = async (what, p, d) => {
    const r = await post(p, d);
    if (r.s >= 400) throw new Error(`${what} was refused (${r.s}): ${r.j.error ?? ""}`);
    return r.j;
  };

  // ---- Safety: only an empty, unplayed event -------------------------------------------------
  const state0 = await get("/api/host/state");
  const games0 = await get("/api/host/games");
  const ev0 = await get("/api/host/event");
  if (state0.players.length || games0.results.length || ev0.phase !== "before") {
    console.error("This event already has people, scores or has started. The test would remove them, so it will not run here.");
    process.exit(1);
  }
  const teams = state0.teams.filter((t) => t.active).sort((a, b) => a.position - b.position);
  if (teams.length !== 3) {
    console.error("This test is for 3 teams. Found " + teams.length + ".");
    process.exit(1);
  }
  const TEAM = Object.fromEntries(LETTERS.map((l, i) => [l, teams[i]]));
  const games = games0.games;
  if (games.length !== 8) {
    console.error("This test expects the 8 seeded games. Found " + games.length + ".");
    process.exit(1);
  }
  const wasLocked = state0.event.teamsLocked;
  const showBefore = Object.fromEntries(games.map((g) => [g.id, g.showToPlayers]));

  const cleanup = async () => {
    await post("/api/host/event", { type: "resetEvent", confirm: "RESET", signOut: false });
    const st = await get("/api/host/state");
    for (const p of st.players.filter((p) => p.name.startsWith("ZZT "))) await post("/api/host/action", { type: "removePlayer", id: p.id });
    for (const g of games) await post("/api/host/games", { type: "saveGame", id: g.id, fields: { showToPlayers: showBefore[g.id] } });
    await post("/api/host/action", { type: "setLock", value: wasLocked });
  };

  try {
    // ---- Roster: add six people, two per team ------------------------------------------------
    await post("/api/host/action", { type: "setLock", value: false });
    await must("add people", "/api/host/action", { type: "addPlayers", names: NAMES });
    let st = await get("/api/host/state");
    const pid = (n) => st.players.find((p) => p.name === n).id;
    for (const n of NAMES) await must("place " + n, "/api/host/action", { type: "movePlayer", id: pid(n), teamId: TEAM[n.split(" ")[1][0]].id });
    await post("/api/host/action", { type: "setLock", value: true });

    // ---- Six phones join in parallel: name, live selfie, Join --------------------------------
    const phones = [];
    const joinTimes = await Promise.all(
      NAMES.map(async (n) => {
        const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, permissions: ["camera"] });
        const p = await ctx.newPage();
        p.on("pageerror", (e) => console.log("  page error on", n, e.message));
        const t = Date.now();
        await p.goto(B + "/join");
        await p.fill("#name", n);
        await p.click("text=Take your selfie");
        await p.waitForSelector("text=Take photo");
        await p.click("text=Take photo");
        await p.click("text=Use this photo");
        await p.click("button[type=submit]");
        await p.waitForURL("**/team", { timeout: 90000 });
        const teamName = TEAM[n.split(" ")[1][0]].name;
        await p.waitForFunction((tn) => document.body.innerText.toLowerCase().includes(tn.toLowerCase()), teamName, { timeout: 90000 });
        phones.push({ n, p, team: n.split(" ")[1][0], ctx });
        return Date.now() - t;
      }),
    );
    phones.sort((a, b) => NAMES.indexOf(a.n) - NAMES.indexOf(b.n));
    check("6 phones joined, took a selfie and see their team", true, `(slowest ${sec(Math.max(...joinTimes))}, goal under 30s)`);
    check("join takes under 30 seconds on every phone", Math.max(...joinTimes) < 30000);

    const boardCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const board = await boardCtx.newPage();
    await board.goto(B + "/board");

    // ---- Timing helper: a host change must reach every phone and the big screen ---------------
    const has = (s) => [(t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), s];
    const latencies = [];
    // Two times per change: how long the host's save took, and how long after the save the last
    // screen caught up. The second one is the live-update speed that the 2 s / 6 s goals are about.
    const lat = async (name, call, pred, arg, withBoard = true) => {
      const t = Date.now();
      await call();
      const saved = Date.now();
      const r = await Promise.all([...phones.map((x) => x.p), ...(withBoard ? [board] : [])].map(async (p) => {
        await p.waitForFunction(pred, arg, { timeout: 60000, polling: 100 });
        return Math.max(0, Date.now() - saved);
      }));
      const worst = Math.max(...r);
      latencies.push(worst);
      console.log(`  ${name}: saved in ${sec(saved - t)}, every screen caught up ${sec(worst)} later`);
    };

    // ---- Game 1: start, timer, banner --------------------------------------------------------
    await lat("start game 1", () => must("start", "/api/host/play", { type: "startGame", id: games[0].id }), ...has(games[0].name));
    await lat("start the timer", () => must("timer", "/api/host/play", { type: "timerStart", seconds: 300 }), () => !!document.querySelector('[role=timer]'));
    await lat("send a banner", () => must("banner", "/api/host/play", { type: "announce", message: "Lunch is ready" }), ...has("Lunch is ready"));
    const boardNow = await get("/api/board");
    check("big screen reports game 1 and a running timer", boardNow.currentGame?.id === games[0].id && !!boardNow.timer?.endsAt);
    // one single screen: the game, the team and the scoreboard are all on /team
    const oneScreen = await phones[0].p.evaluate(() => {
      const t = document.body.innerText;
      return ["Now playing", "Your teammates", "Scoreboard"].every((s) => t.includes(s));
    });
    check("phone shows the game, teammates and scoreboard on one screen", oneScreen);
    await must("stop timer", "/api/host/play", { type: "timerStop" });
    await must("finish game", "/api/host/play", { type: "finishGame", id: games[0].id });

    // ---- Games 1-6 and 8: enter results ------------------------------------------------------
    const enterOrder = (g, order) =>
      post("/api/host/results", { gameId: g.id, rankMode: "order", entries: order.map((l, i) => ({ teamId: TEAM[l].id, raw: { place: i + 1 } })) });
    for (const gi of [0, 1, 2, 3, 4, 5]) {
      const g = games[gi];
      const call = () =>
        gi === 1
          ? must("snowman", "/api/host/results", { gameId: g.id, rankMode: "values", entries: LETTERS.map((l) => ({ teamId: TEAM[l].id, raw: PLAN.snowman[l] })) })
          : enterOrder(g, PLAN.order[gi]);
      if (gi === 0) await lat("enter game 1 results", call, ...has("1 of 8 games scored"), false);
      else await call();
    }

    // ---- Game 7: Naughty or Nice, with a real tap on one phone -------------------------------
    const vg = games[6];
    await must("show vote", "/api/host/games", { type: "saveGame", id: vg.id, fields: { showToPlayers: true } });
    await must("start vote", "/api/host/play", { type: "startGame", id: vg.id });
    const tokens = {};
    for (const x of phones) tokens[x.n] = await x.p.evaluate(() => localStorage.getItem("hg_device"));
    const voteGet = (n) => anon.get(B + "/api/vote", { headers: { "x-device-token": tokens[n] } }).then((r) => r.json());
    const votePost = (n, d) => anon.post(B + "/api/vote", { headers: { "x-device-token": tokens[n] }, data: d }).then((r) => r.json());
    const firstOf = (l) => NAMES.find((n) => n.endsWith(" " + l + "1"));
    let tappedOnPhone = false;
    for (let ri = 0; ri < PLAN.rounds.length; ri++) {
      const [drink, guesses] = PLAN.rounds[ri];
      await must("set lemon", "/api/host/vote", { type: "setLemon", teamId: TEAM[drink].id, playerId: pid(PLAN.lemons[drink]) });
      {
        // guessing phones show "Who got the lemon?", the drinking team's phones say they are drinking
        const t = Date.now();
        await must("open", "/api/host/vote", { type: "open", teamId: TEAM[drink].id });
        const saved = Date.now();
        const r = await Promise.all(phones.map(async (x) => {
          await x.p.waitForFunction((txt) => document.body.innerText.includes(txt), x.team === drink ? "Your team is drinking" : "Who got the lemon?", { timeout: 60000, polling: 100 });
          return Math.max(0, Date.now() - saved);
        }));
        latencies.push(Math.max(...r));
        console.log(`  open vote round ${ri + 1}: saved in ${sec(saved - t)}, every phone caught up ${sec(Math.max(...r))} later`);
      }
      for (const [gl, right] of Object.entries(guesses)) {
        const who = firstOf(gl);
        const round = (await voteGet(who)).vote.round;
        const lemonId = pid(PLAN.lemons[drink]);
        const pick = right ? lemonId : round.candidates.find((c) => c.id !== lemonId).id;
        if (!tappedOnPhone) {
          // the very first guess is a real tap on the candidate's name on that phone
          const cand = round.candidates.find((c) => c.id === pick);
          const phone = phones.find((x) => x.n === who).p;
          await phone.click(`button:has-text("${cand.name}")`);
          await phone.waitForSelector("text=Your team's guess", { timeout: 20000 });
          tappedOnPhone = true;
        } else {
          await votePost(who, { roundId: round.id, playerId: pick });
        }
      }
      // sending the same guess twice must change nothing (a double tap)
      const dup = firstOf(Object.keys(guesses)[1]);
      const beforeView = (await voteGet(dup)).vote;
      await votePost(dup, { roundId: beforeView.round.id, playerId: beforeView.myGuess });
      const afterView = (await voteGet(dup)).vote;
      check(`a repeated guess changes nothing (round ${ri + 1})`, afterView.round.votesIn === beforeView.round.votesIn && afterView.myGuess === beforeView.myGuess);
      await post("/api/host/vote", { type: "close", teamId: TEAM[drink].id });
      await lat(`reveal round ${ri + 1}`, () => must("reveal", "/api/host/vote", { type: "reveal", teamId: TEAM[drink].id }), ...has("got the lemon"));
    }
    check("the vote was tapped on a real phone", tappedOnPhone);

    // ---- Game 8: finale ----------------------------------------------------------------------
    await must("start finale", "/api/host/play", { type: "startGame", id: games[7].id });
    await enterOrder(games[7], PLAN.order[7]);

    // ---- Scores against the hand calculation ------------------------------------------------
    const sc = await anon.get(B + "/api/scoreboard").then((r) => r.json());
    check("all 8 games are complete", sc.games.every((g) => g.complete));
    for (let gi = 0; gi < 8; gi++) {
      for (const l of LETTERS) {
        const row = sc.teams.find((t) => t.id === TEAM[l].id).breakdown.find((b) => b.gameId === games[gi].id);
        check(`game ${gi + 1}, team ${l}: ${PLAN.points[gi][l]} points`, row.points === PLAN.points[gi][l], `(got ${row.points})`);
      }
    }
    for (const l of LETTERS) check(`team ${l} total is ${PLAN.totals[l]}`, sc.teams.find((t) => t.id === TEAM[l].id).total === PLAN.totals[l]);
    const rank = (l) => sc.teams.find((t) => t.id === TEAM[l].id).rank;
    check("C is first, and A and B tie for second", rank("C") === 1 && rank("A") === 2 && rank("B") === 2, `(ranks A ${rank("A")}, B ${rank("B")}, C ${rank("C")})`);
    const eightOk = await Promise.all(phones.map((x) => x.p.waitForFunction(() => /8 of 8 games scored/.test(document.body.innerText), null, { timeout: 30000 }).then(() => true, () => false)));
    check("scoreboard on every phone shows 8 of 8 games scored", eightOk.every(Boolean));

    // ---- The ending -------------------------------------------------------------------------
    await lat("finish the event: podium on every screen", () => must("end", "/api/host/event", { type: "endEvent" }), ...has("winners"));
    const pods = await Promise.all(phones.map((x) => x.p.locator('[aria-label="Final podium"] li').count()));
    check("podium on all 6 phones", pods.every((n) => n >= 3));
    check("podium on the big screen", (await board.locator('[aria-label="Final podium"] li').count()) >= 3);
    const shot = require("os").tmpdir();
    await phones[0].p.screenshot({ path: shot + "/rehearsal-phone.png" });
    await board.screenshot({ path: shot + "/rehearsal-board.png" });
    console.log("screenshots:", shot + "/rehearsal-phone.png", shot + "/rehearsal-board.png");

    const worst = Math.max(...latencies);
    check("after each save, every screen caught up within 6 seconds", worst < 6000, `(slowest ${sec(worst)}; about 2s or less means live updates work, near 5s means it fell back to the 5-second refresh)`);
    console.log("catch-up times:", latencies.map(sec).join(" "));
  } catch (e) {
    failures++;
    console.log("FAIL the run stopped early: " + e.message);
  } finally {
    await cleanup().catch((e) => console.log("Cleanup problem: " + e.message));
    console.log("test people, scores, votes and banners removed. Teams locked: " + wasLocked);
    await browser.close();
  }
  console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed.");
  console.log("total time " + sec(Date.now() - T0));
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});

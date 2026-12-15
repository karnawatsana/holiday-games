// Seeds teams, games and riddles. Safe to re-run: it only fills EMPTY tables.
// Run:  npm run seed
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example).");
const db = createClient(url, key, {
  auth: { persistSession: false },
  global: {
    fetch: (i, init) => {
      const h = new Headers(init?.headers);
      if (key === "proxy-injected") { h.delete("apikey"); h.delete("Authorization"); } else if (key.startsWith("sb_")) h.delete("Authorization");
      return fetch(i, { ...init, headers: h });
    },
  },
});

const empty = async (t) => ((await db.from(t).select("*", { count: "exact", head: true })).count ?? 0) === 0;
const must = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); };

if (await empty("teams")) {
  must(await db.from("teams").insert([
    { position: 1, name: "Blue Bells", color: "sky" },
    { position: 2, name: "Golden Stars", color: "mustard" },
    { position: 3, name: "Pink Candy", color: "pink" },
    { position: 4, name: "Pine Tops", color: "pine" },
  ]), "teams");
  console.log("seeded 4 teams");
}

const time = (key, label) => ({ key, label, type: "seconds" });
if (await empty("games")) {
  const games = ([
    { position: 1, name: "Hungry Reindeer Relay", scoring_type: "finish_order",
      rules: "Everyone wears paper cups on their hands like gloves. One teammate at a time carries a marshmallow from one end to the other, runs back, and the next teammate goes. Each team has 15 marshmallows. The first team to carry all 15 across wins.",
      prepare: "Line up in a row at your team's start line.",
      config: {} },
    { position: 2, name: "Snowman Wrap", scoring_type: "time_with_penalty",
      rules: "Wrap one teammate like a snowman using toilet paper. Fastest wins. Each torn section adds 10 seconds.",
      prepare: "Choose your snowman.",
      config: { penaltySeconds: 10, fields: [time("time", "Time (seconds)"), { key: "torn", label: "Torn sections", type: "number" }] } },
    { position: 3, name: "Chimney Drop", scoring_type: "finish_order",
      rules: "Two pairs from each team take a turn. Each pair holds a candy cane by a ribbon and lowers it into a glass. Best combined time wins. A miss counts as 60 seconds.",
      prepare: "Pick your two pairs.",
      config: {} },
    { position: 4, name: "Christmas Touchdown", scoring_type: "finish_order",
      rules: "Pair up. One teammate holds the other by the hands while that person leans out as far as they can, keeping their feet in place, and sets the ornament down on the floor. If they fall or move their feet, they start again. The team that places the ornament farthest wins.",
      prepare: "Pair up inside your team.",
      config: {} },
    { position: 5, name: "Cup Tree Sprint", scoring_type: "finish_order",
      rules: "Build the cup tree as fast as you can. The first team to finish wins.",
      prepare: "Stand at your team's table.",
      config: {} },
    { position: 6, name: "Sleep Mask Cup Crush", scoring_type: "finish_order",
      rules: "Wear a sleep mask while your teammates guide you to crush a cup. The first team to crush it wins. The remaining teams go again for the next place, until every team has a place.",
      prepare: "Put on your sleep masks when asked.",
      config: {} },
    { position: 7, name: "Naughty or Nice Shots", scoring_type: "vote",
      rules: "Each team takes a turn drinking. One cup has lemon juice. Other teams guess who got it.",
      prepare: "Watch the drinking team closely.", config: {} },
    { position: 8, name: "Clue Chase", scoring_type: "finish_order", multiplier: 2, is_finale: true,
      rules: "Solve six riddles, find the props, collect the letters and unscramble the word. Double points.",
      prepare: "Stay with your team.", config: {} },
  ]).map((g) => ({ multiplier: 1, is_finale: false, ...g }));
  must(await db.from("games").insert(games), "games");
  console.log("seeded 8 games");
}

if (await empty("riddles")) {
  const R = [
    ["Shepherds know my shape and dentists dread my taste. Two of you held me by a ribbon and lowered me into a glass cell.", ["candy cane","candycane","cane","mini candy cane"], "I am red and white and I hang from a ribbon.", "T"],
    ["I have no wheels, yet I am always on a roll. I shrink as you pass me around, and I once made a snowman out of your teammate.", ["toilet paper","toilet roll","toilet paper roll"], "Look for something white and cylindrical.", "I"],
    ["Unscramble RENTONAM, then find the one you placed on the floor while balancing like a flamingo.", ["ornament","bauble","christmas ornament"], "It hangs on a tree.", "N"],
    ["Shift every letter back three places in the alphabet: OHPRQ", ["lemon"], "It is yellow and sour.", "S"],
    ["Tonight I take away your sight but never make you sleep. Your teammates become your eyes while you stomp around.", ["sleep mask","eye mask","sleeping mask"], "You wore it over your eyes.", "E"],
    ["Split me in two and you get a wetland and a flowering plant. Your team hauled me around in cups worn like gloves.", ["marshmallow","marshmallows"], "It is soft, white and sweet.", "L"],
  ];
  must(await db.from("riddles").insert(R.map(([text, answers, hint, letter], i) => ({ position: i + 1, text, answers, hint, letter }))), "riddles");
  console.log("seeded 6 riddles");
}
console.log("seed done");

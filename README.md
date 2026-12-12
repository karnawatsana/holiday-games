# The Family Holiday Games

A mobile-first web app for a one-day family tournament. Everyone plays from their own phone, the host runs the day from a console, and a TV shows the live scoreboard.

- **Players** open the link, type their name, take a selfie and see their team. No accounts, no passwords.
- **Host console** at `/host`, behind a PIN.
- **Big screen** at `/board`, read only, for a TV or projector.

Built with Next.js (App Router, TypeScript), Tailwind, and Supabase (Postgres, Realtime, Storage). It deploys to Vercel.

## Screens

| Address | Who | What |
| --- | --- | --- |
| `/` and `/join` | players | Splash and join (name with autocomplete, required live selfie) |
| `/team` | players | Team, teammates, points and rank |
| `/play` | players | The live game card, timer, the Naughty or Nice vote, the Clue Chase finale |
| `/scoreboard` | players | Live ranking, tap a team for its game-by-game points |
| `/profile` | players | Change name, retake selfie |
| `/host` | host | Overview: run a game, timer, announcements, QR code, event settings, live view |
| `/host/roster` | host | People and teams |
| `/host/games` | host | Games, results entry, the vote |
| `/host/finale` | host | Clue Chase controls and the team-by-riddle grid |
| `/host/event` | host | Finish the event, rehearsal, export, reset |
| `/board` | TV | Scoreboard, current game, timer, QR code, banners, finale progress, podium |

## Run it on your computer

You need Node 22 or newer.

```bash
git clone https://github.com/karnawatsana/holiday-games.git
cd holiday-games
npm install
cp .env.example .env.local
```

Fill in `.env.local` (see below), then:

```bash
npm run dev
```

Open http://localhost:3000. To try it on a phone on the same wifi, open `http://<your computer's address>:3000`. The camera only works on `https` or `localhost`, so for a real phone test use the deployed site.

### Settings (`.env.local`)

| Name | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public key (`sb_publishable_...`). Phones use it only to hear live updates |
| `SUPABASE_SERVICE_ROLE_KEY` | The **secret** key. Server only. Never put `NEXT_PUBLIC_` in front of it |
| `HOST_PIN` | The PIN for `/host` |
| `SESSION_SECRET` | Any long random text. It signs host sessions. Make one with `openssl rand -hex 32` |
| `NEXT_PUBLIC_SITE_URL` | Optional. The address players use, so the QR code is right (for example `https://your-site.vercel.app`) |

## Set up Supabase (once)

1. Create a free project at supabase.com.
2. Open **SQL Editor**, then **New query**. Paste the whole of `supabase/schema.sql` and press **Run**. This creates the tables, the photo storage bucket and the live-update settings.
3. Copy the project URL, the publishable key and the secret key from **Project Settings, then API** into `.env.local`.

## Set the host PIN

Set `HOST_PIN` in `.env.local` (and in Vercel for the live site). To change it later, change it there and redeploy. Five wrong tries lock the console for a minute.

## Load the starting data

```bash
npm run seed
```

This adds 4 teams, the 8 games (7 games plus the finale) with their scoring rules, and the 6 riddles. It only fills tables that are empty, so it is safe to run again. Everything it adds can be edited in the host console, with no code changes.

## Change the event details

Edit `lib/config.ts`:

- `EVENT.dateLabel` (currently "19th December"), `EVENT.name`, `EVENT.venue`.
- `FINALE_CLUE`, the clue shown when a team fills its word board.
- The team colours, which match the palette in `app/globals.css`.

The invite image can be saved as `public/invite.png`. The app draws its own artwork, so this is optional.

## Deploy to Vercel

1. Push the repository to GitHub.
2. At vercel.com, sign in with GitHub and import the repository. The free Hobby plan is enough for a family event.
3. Add the settings from the table above as environment variables.
4. Deploy. Open `https://<your-site>/join` on a phone.

After every change to an environment variable, redeploy.

## How the day works

1. **Before the day:** add the roster in `/host/roster` (paste names, one per line) and place people on teams. Switch to 3 teams in the Overview settings if you need to.
2. **On the day:** show the QR code (Overview, or the big screen). People type their name, take a selfie and see their team. Someone not on the roster joins as Unassigned and you place them from the roster.
3. **Hide teams:** switch on "Hide teams until I reveal them" to build suspense, then tap Reveal.
4. **Each game:** in Overview, pick the game, tap Start game, and start the timer if it has one. Phones and the big screen switch to the game card. Afterwards, enter results in Games. Points appear once every team has a result.
5. **Naughty or Nice Shots:** Games, then Run the vote. Choose the lemon drinker, open voting, close it, then reveal.
6. **Clue Chase:** Finale tab, then Start. Release hints as you like, then confirm the finish order to award the double points.
7. **The end:** Event tab, then Finish the event. Phones and the big screen show the podium.

### Scoring

First place gets as many points as there are teams, down to 1 for last. The finale counts double. Tied teams share the better place (two teams tied for first both get full first-place points, and the next team is third). A game awards points only once every team has a result. You can override any team's points on the results screen, and undo the last save.

### Rehearsal

Event tab, then Rehearsal. **Add 14 practice players** spreads made-up people over your teams. **Add random results** fills every game that has no results yet. It never touches results you entered. **Wipe rehearsal** removes the practice people and the random results.

### Export and reset

Event tab. Download results, the scoreboard and the people list as CSV, or everything as JSON. **Reset the event** (type RESET) clears all scores, votes, finale progress and banners and returns every game to waiting. The roster, teams and riddles stay. Export first: it cannot be undone.

## What stays secret

- Riddle answers, accepted aliases, the letters on the props and the final word live in a table phones cannot read. Answers are checked on the server, and a reply says only right or wrong.
- The lemon drinker is not sent to any phone or the big screen until you reveal it.
- With "Hide teams" on, the server withholds team information from phones.
- Host actions need a signed session created with the PIN. Players can change only their own name and selfie.

## If something looks wrong

- **"Reconnecting…" stays on screen:** live updates are blocked on that network. The app falls back to checking every 5 seconds, so everything still works, just slightly slower.
- **The camera does not open:** the site must be on `https`, and the browser needs camera permission.
- **The QR code shows the wrong address:** set `NEXT_PUBLIC_SITE_URL` and redeploy.
- **Someone is on the wrong phone or cannot get back in:** Roster, tap the person, then "sign in on another phone".

## Test it with six phones

`scripts/six-phones.cjs` opens six browser windows as phones, plus a host and a big screen. They join, play games, vote, solve the finale and finish on the podium, and it prints how long each host change took to reach every screen. Run it on the deployed site a few days before, on an event with no scores yet:

```bash
npm i -D playwright
npx playwright install chromium
BASE_URL=https://your-site.vercel.app HOST_PIN=1234 node scripts/six-phones.cjs
```

It refuses to run if the event already has scores, and it resets the event and removes its six test people when it ends. On a good connection, host changes should reach every screen within about 2 seconds. If the numbers are nearer 5 seconds, live updates are falling back to checking every 5 seconds, which still works.

## For developers

```bash
npm test          # scoring, vote and finale rules, checked against hand calculations
npm run lint
npm run build
```

- `lib/scoring.ts`, `lib/voteScore.ts`, `lib/finale.ts`: the rules, as plain functions with tests next to them.
- `lib/server/*`: everything that touches the database. Phones never write directly. Every change goes through an API route that uses the secret key.
- `app/api/host/*`: host routes. Each checks the signed session.
- `supabase/schema.sql`: the database.
- This project uses a recent Next.js with `cacheComponents`. Read `node_modules/next/dist/docs/` before changing routing code.

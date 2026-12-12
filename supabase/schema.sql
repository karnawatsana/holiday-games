-- The Family Holiday Games: database schema.
-- Paste this whole file into Supabase > SQL Editor > New query > Run.
-- Safe to run once on an empty project.

create extension if not exists pgcrypto;

-- One row: the event itself and its live switches.
create table event (
  id int primary key default 1 check (id = 1),
  name text not null default 'The Family Holiday Games',
  team_count int not null default 4 check (team_count in (3, 4)),
  active_colors text[] not null default '{sky,mustard,pink,pine}',
  hide_teams boolean not null default false,
  teams_revealed boolean not null default false,
  teams_locked boolean not null default false,
  phase text not null default 'before' check (phase in ('before','live','finished')),
  current_game_id uuid,
  timer_ends_at timestamptz,        -- null when no timer is running
  timer_paused_ms int,              -- remaining ms while paused
  finale_status text not null default 'idle' check (finale_status in ('idle','running','paused','done')),
  finale_started_at timestamptz,
  hint_auto_minutes int,            -- null = off
  final_clue_released boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into event default values;

create table teams (
  id uuid primary key default gen_random_uuid(),
  position int not null,
  name text not null,
  color text not null check (color in ('sky','mustard','pink','pine')),
  created_at timestamptz not null default now()
);

create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo_url text,
  team_id uuid references teams(id) on delete set null,   -- null = Unassigned
  is_captain boolean not null default false,
  device_token_hash text,           -- hash of the browser's device token
  joined_at timestamptz,            -- null = on the roster but not joined yet
  is_fake boolean not null default false,  -- rehearsal players
  created_at timestamptz not null default now()
);
create index on players (team_id);
create unique index players_device on players (device_token_hash) where device_token_hash is not null;

create table games (
  id uuid primary key default gen_random_uuid(),
  position int not null,
  name text not null,
  rules text not null default '',
  prepare text not null default '',
  scoring_type text not null check (scoring_type in
    ('count_then_time','time_with_penalty','combined_time','points_high','time_low','rounds_won','vote','finish_order')),
  multiplier int not null default 1,
  timer_seconds int,                -- null = this game has no timer
  is_finale boolean not null default false,
  show_to_players boolean not null default false,
  status text not null default 'upcoming' check (status in ('upcoming','live','done')),
  config jsonb not null default '{}'
);

create table results (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  raw jsonb not null default '{}',  -- what the host typed (count, time, torn, ...)
  rank int,
  points int,
  override_points int,              -- host override, wins over points
  unique (game_id, team_id)
);

-- Naughty or Nice Shots
create table vote_rounds (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  drinking_team_id uuid not null references teams(id) on delete cascade,
  lemon_player_id uuid references players(id),   -- secret until reveal
  status text not null default 'pending' check (status in ('pending','open','closed','revealed')),
  unique (game_id, drinking_team_id)
);
create table votes (
  round_id uuid not null references vote_rounds(id) on delete cascade,
  guessing_team_id uuid not null references teams(id) on delete cascade,
  chosen_player_id uuid not null references players(id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (round_id, guessing_team_id)
);

-- Finale. Answers live here and are never sent to phones.
create table riddles (
  id uuid primary key default gen_random_uuid(),
  position int not null,
  text text not null,
  answers text[] not null,
  hint text not null,
  letter char(1) not null
);
create table riddle_progress (
  team_id uuid not null references teams(id) on delete cascade,
  riddle_id uuid not null references riddles(id) on delete cascade,
  solved_at timestamptz,
  hint_released boolean not null default false,
  misses int not null default 0,
  locked_until timestamptz,
  primary key (team_id, riddle_id)
);
create table finale_teams (
  team_id uuid primary key references teams(id) on delete cascade,
  letters text not null default '',
  final_locked_until timestamptz,
  finished_at timestamptz,
  finish_rank int
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  created_at timestamptz not null default now()
);

-- Undo history for host actions.
create table audit_log (
  id bigint generated always as identity primary key,
  action text not null,
  undo jsonb,
  created_at timestamptz not null default now()
);

-- Lock everything down. Phones never write directly; the server does, using
-- the secret key. Phones may only READ these public tables (for realtime).
alter table event enable row level security;
alter table teams enable row level security;
alter table players enable row level security;
alter table games enable row level security;
alter table results enable row level security;
alter table announcements enable row level security;
alter table riddle_progress enable row level security;
alter table finale_teams enable row level security;
alter table vote_rounds enable row level security;
alter table votes enable row level security;
alter table riddles enable row level security;       -- no policy: answers never leave the server
alter table audit_log enable row level security;

create policy "read" on event for select using (true);
create policy "read" on teams for select using (true);
create policy "read" on players for select using (true);
create policy "read" on games for select using (true);
create policy "read" on results for select using (true);
create policy "read" on announcements for select using (true);
create policy "read" on riddle_progress for select using (true);
create policy "read" on finale_teams for select using (true);
-- vote_rounds, votes, riddles, audit_log: no read policy (server only).
-- Hiding teams and the lemon cup is enforced by the API, not by the browser.

alter publication supabase_realtime add table event, teams, players, games, results, announcements, riddle_progress, finale_teams;

-- Photos bucket: public to read, written by the server only.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;

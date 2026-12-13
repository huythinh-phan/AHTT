-- Initial schema for "Bóng bàn AH". Source of truth: docs/06-mo-hinh-du-lieu.md.
-- Access model (docs/05 §2, A-15): RLS on every table and NO policies; the browser never reads
-- tables directly. All access goes through server code using the service role.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.rank_level as enum ('A', 'B', 'C');
create type public.tournament_status as enum
  ('draft', 'registration', 'locked', 'drawn', 'ongoing', 'completed');
create type public.registration_status as enum ('registered', 'confirmed', 'withdrawn');
create type public.match_stage as enum
  ('group', 'tiebreak', 'quarterfinal', 'semifinal', 'third_place', 'final');
create type public.match_status as enum ('pending', 'completed');
create type public.result_type as enum ('normal', 'forfeit');

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('super_admin', 'admin')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Players (cross-tournament directory)
-- ---------------------------------------------------------------------------
create table public.players (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,                 -- admin only
  display_name text not null,              -- "Tên đệm + Tên", public
  nickname text,                           -- public
  rank public.rank_level,                  -- current rank; null = not ranked yet
  elo integer not null default 1000,       -- P2
  created_at timestamptz not null default now(),
  check (char_length(btrim(full_name)) > 0),
  check (char_length(btrim(display_name)) > 0)
);

create table public.player_rank_history (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  rank public.rank_level not null,
  changed_by uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index player_rank_history_player_idx on public.player_rank_history (player_id);

-- ---------------------------------------------------------------------------
-- Tournaments
-- ---------------------------------------------------------------------------
create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  edition integer check (edition > 0),
  starts_at timestamptz not null,
  venue text,
  description text,
  registration_fee integer not null default 15000 check (registration_fee >= 0),
  status public.tournament_status not null default 'draft',
  results_public boolean not null default false,
  config jsonb not null,                   -- validated by src/domain/config-schema.ts
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Registrations
-- ---------------------------------------------------------------------------
create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  player_id uuid not null references public.players (id),
  rank_at_entry public.rank_level,
  status public.registration_status not null default 'registered',
  fee_paid boolean not null default false,
  created_at timestamptz not null default now(),
  unique (tournament_id, player_id)
);
create index registrations_tournament_idx on public.registrations (tournament_id);

-- SENSITIVE: only admin server code may read this table (docs/06 §7).
create table public.registration_private (
  registration_id uuid primary key references public.registrations (id) on delete cascade,
  phone text,
  cluster text,
  purge_after timestamptz
);
create index registration_private_purge_idx on public.registration_private (purge_after)
  where phone is not null or cluster is not null;

-- ---------------------------------------------------------------------------
-- Groups
-- ---------------------------------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  name text not null,
  position integer not null,
  table_no integer check (table_no > 0),
  unique (tournament_id, name),
  unique (tournament_id, position)
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  registration_id uuid not null references public.registrations (id),
  draw_order integer not null,
  tiebreak_order integer,
  primary key (group_id, registration_id),
  unique (group_id, draw_order)
);

-- ---------------------------------------------------------------------------
-- Matches & sets
-- ---------------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  stage public.match_stage not null,
  group_id uuid references public.groups (id) on delete cascade,
  slot text,                               -- 'TK1', 'BK2', 'CK', ...
  play_order integer not null default 0,
  table_no integer check (table_no > 0),
  best_of integer not null check (best_of in (1, 3, 5)),
  p1_registration_id uuid references public.registrations (id),
  p2_registration_id uuid references public.registrations (id),
  p1_source text,                          -- 'Nhất A', 'Thắng TK1'
  p2_source text,
  handicap jsonb,                          -- {"giver":"p1"|"p2"|null,"points":[...]} snapshot
  status public.match_status not null default 'pending',
  result_type public.result_type not null default 'normal',
  winner_registration_id uuid references public.registrations (id),
  note text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (p1_registration_id is null or p2_registration_id is null
         or p1_registration_id <> p2_registration_id),
  check (winner_registration_id is null
         or winner_registration_id in (p1_registration_id, p2_registration_id)),
  check ((status = 'completed') = (winner_registration_id is not null)),
  check ((stage in ('group', 'tiebreak')) = (group_id is not null)),
  unique (tournament_id, slot)
);
create index matches_tournament_stage_idx on public.matches (tournament_id, stage, play_order);
create index matches_group_idx on public.matches (group_id);

create table public.set_scores (
  match_id uuid not null references public.matches (id) on delete cascade,
  set_no integer not null check (set_no between 1 and 5),
  p1_points integer not null check (p1_points >= 0),
  p2_points integer not null check (p2_points >= 0),
  primary key (match_id, set_no)
);

-- ---------------------------------------------------------------------------
-- Draw logs & final placements
-- ---------------------------------------------------------------------------
create table public.draw_logs (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  kind text not null check (kind in ('group_draw', 'tiebreak_draw')),
  seed text not null,
  mode text check (mode in ('random', 'spread_rank')),
  input jsonb not null,
  output jsonb not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index draw_logs_tournament_idx on public.draw_logs (tournament_id);

create table public.placements (
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  registration_id uuid not null references public.registrations (id),
  place integer not null check (place > 0),
  label text not null,
  primary key (tournament_id, registration_id)
);

-- ---------------------------------------------------------------------------
-- Elo (P2)
-- ---------------------------------------------------------------------------
create table public.rating_events (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  delta integer not null,
  rating_after integer not null,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (player_id, tournament_id)
);

-- ---------------------------------------------------------------------------
-- Content (P2)
-- ---------------------------------------------------------------------------
create table public.media_items (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references public.tournaments (id) on delete cascade,
  kind text not null check (kind in ('photo', 'video', 'link')),
  url text not null check (url ~ '^https://'),
  title text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references public.tournaments (id) on delete cascade,
  body text not null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Audience interaction (P3)
-- ---------------------------------------------------------------------------
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  match_id uuid references public.matches (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 24),
  body text not null check (char_length(body) between 1 and 500),
  client_hash text not null,               -- salted hash; never the raw IP
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index comments_tournament_idx on public.comments (tournament_id, created_at);

create table public.predictions (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  match_id uuid references public.matches (id) on delete cascade,  -- null = champion pick
  nickname text not null check (char_length(nickname) between 2 and 24),
  client_hash text not null,
  predicted_registration_id uuid not null references public.registrations (id),
  created_at timestamptz not null default now(),
  unique nulls not distinct (tournament_id, match_id, client_hash)
);

-- ---------------------------------------------------------------------------
-- Audit (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

create function public.audit_log_append_only() returns trigger
  language plpgsql as $$
begin
  raise exception 'audit_log is append-only';
end;
$$;

create trigger audit_log_no_update_delete
  before update or delete on public.audit_log
  for each row execute function public.audit_log_append_only();

-- ---------------------------------------------------------------------------
-- Lock down: RLS on, no policies, and no table privileges for browser roles.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'admin_users', 'players', 'player_rank_history', 'tournaments', 'registrations',
    'registration_private', 'groups', 'group_members', 'matches', 'set_scores', 'draw_logs',
    'placements', 'rating_events', 'media_items', 'announcements', 'comments', 'predictions',
    'audit_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
  end loop;
end;
$$;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
revoke execute on function public.audit_log_append_only() from public, anon, authenticated;

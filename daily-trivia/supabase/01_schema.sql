-- TenFold online leaderboards (Supabase / PostgreSQL)
--
-- Run this whole file once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Then run the files 02_... to 05_... the same way. They load the daily questions.
--
-- How it stays fair: the server runs the daily ten. It sends one question at a time, keeps the
-- answer hidden until the player has answered, times every answer on its own clock and works out
-- the score itself. Players can't submit a score, replay a day, or give themselves more time.

-- ---------------------------------------------------------------- Tables
create table if not exists public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint players_name_format check (name ~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{1,15}$')
);
create unique index if not exists players_name_unique on public.players (lower(name));

-- The daily ten for every day. Nobody can read this table directly; questions go out one by one
-- through daily_state(), and an answer is revealed only after the player has answered.
create table if not exists public.daily_questions (
  day int not null,                -- day number: 0 = 27 Nov 2026 (puzzle #1)
  slot smallint not null check (slot between 0 and 9),
  category text not null,
  tier smallint not null check (tier between 0 and 2),
  question text not null,
  options text[] not null check (array_length(options, 1) = 4),
  correct smallint not null check (correct between 0 and 3),
  primary key (day, slot)
);

create table if not exists public.daily_runs (
  player_id uuid not null references public.players (id) on delete cascade,
  day int not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  slot smallint not null default 0,       -- the question being played (0-9); 10 when finished
  served_at timestamptz,                  -- when the current question was sent
  frozen_left real,                       -- seconds left when Freeze was used on this question
  doubled boolean not null default false,
  removed smallint[] not null default '{}',
  combo int not null default 0,
  best_combo int not null default 0,
  score int not null default 0,
  correct_count int not null default 0,
  wager int,
  used_fifty boolean not null default false,
  used_freeze boolean not null default false,
  used_double boolean not null default false,
  answers jsonb not null default '[]',
  primary key (player_id, day)
);
create index if not exists daily_runs_finished on public.daily_runs (day, score desc) where finished_at is not null;

alter table public.players enable row level security;
alter table public.daily_questions enable row level security;
alter table public.daily_runs enable row level security;

drop policy if exists "Names are public" on public.players;
create policy "Names are public" on public.players for select using (true);
drop policy if exists "Players read their own runs" on public.daily_runs;
create policy "Players read their own runs" on public.daily_runs for select using (player_id = auth.uid());
-- No insert/update/delete policies: all writes go through the functions below.

-- ---------------------------------------------------------------- Rules (keep in step with app.js)
create or replace function public._tf_time_limit() returns numeric language sql immutable as $$ select 20::numeric $$;
-- Extra seconds allowed for the trip to the server and back.
create or replace function public._tf_grace() returns numeric language sql immutable as $$ select 1.5::numeric $$;
create or replace function public._tf_tier_points(t int) returns int language sql immutable as $$
  select (array[100, 200, 300])[t + 1] $$;
create or replace function public._tf_combo_mult(c int) returns numeric language sql immutable as $$
  select (array[1, 1, 1.2, 1.5, 2, 2.5])[least(c, 5) + 1]::numeric $$;
-- Today's day number in UTC. Players use their local date, which is at most a day either side.
create or replace function public._tf_utc_day() returns int language sql stable as $$
  select floor((extract(epoch from now()) - extract(epoch from timestamptz '2026-11-27 00:00:00+00')) / 86400)::int $$;

create or replace function public._tf_check_day(p_day int) returns void language plpgsql stable as $$
begin
  if p_day is null or p_day < public._tf_utc_day() - 1 or p_day > public._tf_utc_day() + 1 then
    raise exception 'That day is not open for play' using errcode = 'P0001';
  end if;
end $$;

create or replace function public._tf_seconds_left(r public.daily_runs) returns numeric language sql stable as $$
  select case
    when r.frozen_left is not null then r.frozen_left::numeric
    when r.served_at is null then 0
    else greatest(0, least(public._tf_time_limit(),
      public._tf_time_limit() + public._tf_grace() - extract(epoch from now() - r.served_at)))
  end $$;

-- What the app needs to draw the current screen. Never includes the answer to an unanswered question.
create or replace function public._tf_state(r public.daily_runs) returns jsonb language plpgsql stable
set search_path = public as $$
declare
  q public.daily_questions;
  history jsonb;
  question jsonb := null;
  status text;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
           'category', dq.category, 'tier', dq.tier, 'question', dq.question, 'options', to_jsonb(dq.options),
           'correct', dq.correct) || (r.answers -> (dq.slot::int)) order by dq.slot), '[]')
    into history
    from public.daily_questions dq where dq.day = r.day and dq.slot < r.slot;

  if r.finished_at is not null then
    status := 'done';
  elsif r.slot = 9 and r.wager is null and r.served_at is null then
    status := 'wager';
    select * into q from public.daily_questions where day = r.day and slot = r.slot;
    question := jsonb_build_object('slot', r.slot, 'category', q.category, 'tier', q.tier);
  else
    status := 'playing';
    select * into q from public.daily_questions where day = r.day and slot = r.slot;
    question := jsonb_build_object(
      'slot', r.slot, 'category', q.category, 'tier', q.tier, 'question', q.question, 'options', to_jsonb(q.options),
      'removed', to_jsonb(r.removed), 'doubled', r.doubled, 'frozen', r.frozen_left is not null,
      'time_left', round(public._tf_seconds_left(r), 2));
  end if;

  return jsonb_build_object(
    'day', r.day, 'status', status, 'slot', r.slot, 'score', r.score, 'combo', r.combo,
    'best_combo', r.best_combo, 'correct_count', r.correct_count, 'wager', r.wager,
    'lifelines', jsonb_build_object('fifty', r.used_fifty, 'freeze', r.used_freeze, 'double', r.used_double),
    'history', history, 'question', question);
end $$;

-- Score one answer (p_choice -1 = ran out of time) and move to the next question.
create or replace function public._tf_record(r public.daily_runs, p_choice int) returns public.daily_runs
language plpgsql volatile set search_path = public as $$
declare
  q public.daily_questions;
  secs numeric := public._tf_seconds_left(r);
  ok boolean;
  pts int := 0;
  before int := r.score;
begin
  select * into q from public.daily_questions where day = r.day and slot = r.slot;
  if not found then
    raise exception 'No questions loaded for this day yet' using errcode = 'P0001';
  end if;
  ok := p_choice = q.correct and secs > 0;
  if ok then
    r.combo := r.combo + 1;
    r.best_combo := greatest(r.best_combo, r.combo);
    r.correct_count := r.correct_count + 1;
    pts := round(public._tf_tier_points(q.tier) * (1 + 0.5 * secs / public._tf_time_limit()) * public._tf_combo_mult(r.combo));
    if r.doubled then pts := pts * 2; end if;
  else
    r.combo := 0;
    if r.doubled then pts := -public._tf_tier_points(q.tier); end if;
  end if;
  if r.slot = 9 and coalesce(r.wager, 0) > 0 then
    pts := pts + case when ok then r.wager else -r.wager end;
  end if;
  r.score := greatest(0, r.score + pts);
  r.answers := r.answers || jsonb_build_array(jsonb_build_object(
    'k', p_choice, 'ok', ok, 'left', round(secs, 1), 'pts', r.score - before));
  r.slot := r.slot + 1;
  r.served_at := null;
  r.frozen_left := null;
  r.doubled := false;
  r.removed := '{}';
  if r.slot >= 10 then r.finished_at := now(); end if;

  update public.daily_runs set
    combo = r.combo, best_combo = r.best_combo, correct_count = r.correct_count, score = r.score,
    answers = r.answers, slot = r.slot, served_at = null, frozen_left = null, doubled = false, removed = '{}',
    finished_at = r.finished_at
  where player_id = r.player_id and day = r.day;
  return r;
end $$;

-- Load (or create) the player's run for a day, expire a question whose time ran out, and serve the next one.
create or replace function public._tf_load(p_day int) returns public.daily_runs
language plpgsql volatile set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.daily_runs;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.players where id = uid) then
    raise exception 'Pick a leaderboard name first' using errcode = 'P0001';
  end if;
  select * into r from public.daily_runs where player_id = uid and day = p_day for update;
  if not found then
    perform public._tf_check_day(p_day);
    if not exists (select 1 from public.daily_questions where day = p_day) then
      raise exception 'No questions loaded for this day yet' using errcode = 'P0001';
    end if;
    insert into public.daily_runs (player_id, day) values (uid, p_day) returning * into r;
  end if;
  -- A question left open past its time (the app was closed, say) counts as a miss.
  if r.finished_at is null and r.served_at is not null and r.frozen_left is null
     and public._tf_seconds_left(r) <= 0 then
    r := public._tf_record(r, -1);
  end if;
  return r;
end $$;

-- ---------------------------------------------------------------- Functions the app calls
create or replace function public.get_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', name) from public.players where id = auth.uid() $$;

create or replace function public.set_player_name(p_name text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = 'P0001';
  end if;
  if n !~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{1,15}$' then
    raise exception 'Use 2 to 16 letters, numbers, spaces, dots, dashes or underscores' using errcode = 'P0001';
  end if;
  if lower(regexp_replace(n, '[^A-Za-z]', '', 'g')) ~
     '(fuck|shit|cunt|bitch|nigg|fag|slut|whore|rape|nazi|hitler|porn|dick|cock|pussy|penis|vagina|retard|kike|spic|chink|twat|wank|admin|moderator|tenfold)' then
    raise exception 'Please pick a different name' using errcode = 'P0001';
  end if;
  begin
    insert into public.players (id, name) values (uid, n)
      on conflict (id) do update set name = excluded.name;
  exception when unique_violation then
    raise exception 'That name is taken' using errcode = 'P0001';
  end;
  return jsonb_build_object('name', n);
end $$;

create or replace function public.daily_state(p_day int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r public.daily_runs;
begin
  r := public._tf_load(p_day);
  if r.finished_at is null and r.served_at is null and not (r.slot = 9 and r.wager is null) then
    update public.daily_runs set served_at = now() where player_id = r.player_id and day = r.day returning * into r;
  end if;
  return public._tf_state(r);
end $$;

create or replace function public.daily_answer(p_day int, p_slot int, p_choice int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r public.daily_runs;
  q public.daily_questions;
  a jsonb;
begin
  r := public._tf_load(p_day);
  -- A repeat of an answer that was already scored (a retry after a dropped connection) just returns it.
  if p_slot < r.slot then
    a := r.answers -> p_slot;
    select * into q from public.daily_questions where day = r.day and slot = p_slot;
    return jsonb_build_object('result', a || jsonb_build_object('correct', q.correct), 'state', public._tf_state(r));
  end if;
  if r.finished_at is not null or p_slot <> r.slot or r.served_at is null then
    raise exception 'That question is not being played' using errcode = 'P0001';
  end if;
  if p_choice not between -1 and 3 or p_choice = any (r.removed) then
    raise exception 'Not a valid answer' using errcode = 'P0001';
  end if;
  select * into q from public.daily_questions where day = r.day and slot = r.slot;
  r := public._tf_record(r, p_choice);
  return jsonb_build_object('result', (r.answers -> p_slot) || jsonb_build_object('correct', q.correct),
                            'state', public._tf_state(r));
end $$;

create or replace function public.daily_wager(p_day int, p_fraction numeric) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r public.daily_runs;
begin
  r := public._tf_load(p_day);
  if r.finished_at is not null or r.slot <> 9 or r.wager is not null then
    raise exception 'No wager to make right now' using errcode = 'P0001';
  end if;
  if p_fraction not in (0, 0.25, 0.5, 1) then
    raise exception 'Not a valid wager' using errcode = 'P0001';
  end if;
  update public.daily_runs set wager = round(r.score * p_fraction), served_at = now()
    where player_id = r.player_id and day = r.day returning * into r;
  return public._tf_state(r);
end $$;

create or replace function public.daily_lifeline(p_day int, p_kind text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r public.daily_runs;
  q public.daily_questions;
  secs numeric;
begin
  r := public._tf_load(p_day);
  if r.finished_at is not null or r.served_at is null then
    raise exception 'No question to use a lifeline on' using errcode = 'P0001';
  end if;
  secs := public._tf_seconds_left(r);
  if p_kind = 'fifty' and not r.used_fifty then
    select * into q from public.daily_questions where day = r.day and slot = r.slot;
    update public.daily_runs set used_fifty = true,
      removed = (select array_agg(i order by i) from (select i from generate_series(0, 3) i
                 where i <> q.correct order by random() limit 2) x)
      where player_id = r.player_id and day = r.day returning * into r;
  elsif p_kind = 'freeze' and not r.used_freeze and r.frozen_left is null and secs > 0 then
    update public.daily_runs set used_freeze = true, frozen_left = least(secs, public._tf_time_limit())
      where player_id = r.player_id and day = r.day returning * into r;
  elsif p_kind = 'double' and not r.used_double then
    update public.daily_runs set used_double = true, doubled = true
      where player_id = r.player_id and day = r.day returning * into r;
  else
    raise exception 'That lifeline is not available' using errcode = 'P0001';
  end if;
  return public._tf_state(r);
end $$;

-- Rankings. p_period: 'day' (one day), 'week' (7 days to p_day), 'all' (all time), 'streak' (days in a row).
-- Returns the top p_limit rows, the caller's own row and the number of ranked players.
create or replace function public.leaderboard(p_period text, p_day int, p_limit int default 50) returns jsonb
language sql stable security definer set search_path = public as $$
  with finished as (
    select player_id, day, score, correct_count from public.daily_runs where finished_at is not null and day <= p_day
  ),
  streak_days as (
    select player_id, day, day - row_number() over (partition by player_id order by day) as island from finished
  ),
  streaks as (
    select player_id, count(*)::int as value, max(day) as last_day from streak_days group by player_id, island
  ),
  scored as (
    select player_id, score::bigint as value, correct_count::bigint as games from finished
      where p_period = 'day' and day = p_day
    union all
    select player_id, sum(score), count(*) from finished
      where p_period = 'week' and day > p_day - 7 group by player_id
    union all
    select player_id, sum(score), count(*) from finished
      where p_period = 'all' group by player_id
    union all
    select player_id, value, value from streaks
      where p_period = 'streak' and last_day >= p_day - 1
  ),
  ranked as (
    select s.player_id, p.name, s.value, s.games,
           rank() over (order by s.value desc, s.games desc) as rank
    from scored s join public.players p on p.id = s.player_id
  )
  select jsonb_build_object(
    'period', p_period,
    'day', p_day,
    'total', (select count(*) from ranked),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', rank, 'name', name, 'value', value, 'games', games,
                                                          'me', player_id = auth.uid()) order by rank, name)
                      from (select * from ranked order by rank, name limit greatest(0, least(p_limit, 100))) t), '[]'),
    'me', (select jsonb_build_object('rank', rank, 'name', name, 'value', value, 'games', games)
           from ranked where player_id = auth.uid()))
$$;

-- ---------------------------------------------------------------- Permissions
-- Supabase grants new functions to everyone by default, so the internal helpers are locked down
-- explicitly and only the app-facing functions are granted to signed-in players.
revoke all on function public._tf_time_limit(), public._tf_grace(), public._tf_tier_points(int),
  public._tf_combo_mult(int), public._tf_utc_day(), public._tf_check_day(int),
  public._tf_seconds_left(public.daily_runs), public._tf_state(public.daily_runs),
  public._tf_record(public.daily_runs, int), public._tf_load(int) from public, anon, authenticated;
revoke all on function public.get_me(), public.set_player_name(text), public.daily_state(int),
  public.daily_answer(int, int, int), public.daily_wager(int, numeric), public.daily_lifeline(int, text),
  public.leaderboard(text, int, int) from public, anon, authenticated;
grant execute on function public.get_me(), public.set_player_name(text), public.daily_state(int),
  public.daily_answer(int, int, int), public.daily_wager(int, numeric), public.daily_lifeline(int, text),
  public.leaderboard(text, int, int) to authenticated;
-- Anyone (signed in or not) may look at the rankings.
grant execute on function public.leaderboard(text, int, int) to anon;

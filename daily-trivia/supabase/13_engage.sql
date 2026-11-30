-- TenFold: public weekly leagues and streak reminders.
-- Run after 12_launch.sql. Safe to run more than once.

-- ---------- Weekly leagues ----------
-- Everyone who finishes a daily ten in a week (Monday to Sunday) is placed in a group of up to 30
-- players in their division. League points are the week's daily-ten scores, added up (the server's
-- own scores, so they can't be faked). When the week ends, the top 5 move up a division and the
-- bottom 5 move down (groups of 10 or more). Divisions: 0 Bronze ... 7 Legend.
create table if not exists public.league_players (
  player_id uuid primary key references public.players (id) on delete cascade,
  division smallint not null default 0 check (division between 0 and 7),
  updated_at timestamptz not null default now()
);
create table if not exists public.league_groups (
  id bigint generated always as identity primary key,
  week int not null,
  division smallint not null,
  settled boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists league_groups_open on public.league_groups (week, division) where not settled;
create table if not exists public.league_group_members (
  group_id bigint not null references public.league_groups (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  week int not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, player_id),
  unique (week, player_id)
);
create table if not exists public.league_results (
  player_id uuid not null references public.players (id) on delete cascade,
  week int not null,
  division_from smallint not null,
  division_to smallint not null,
  rank int not null,
  points int not null,
  seen boolean not null default false,
  primary key (player_id, week)
);
alter table public.league_players enable row level security;
alter table public.league_groups enable row level security;
alter table public.league_group_members enable row level security;
alter table public.league_results enable row level security;
revoke all on public.league_players, public.league_groups, public.league_group_members, public.league_results from anon, authenticated;

create or replace function public._tf_league_points(p_player uuid, p_week int) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(score), 0)::int from public.daily_runs
  where player_id = p_player and finished_at is not null and day between p_week and p_week + 6 $$;

-- Close a finished week's group: rank it, move players up or down, and record each result.
create or replace function public._tf_league_settle(p_group bigint) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  g public.league_groups;
  n int;
  r record;
  dest smallint;
begin
  select * into g from public.league_groups where id = p_group for update;
  if g.id is null or g.settled then return; end if;
  select count(*) into n from public.league_group_members where group_id = g.id;
  for r in
    select m.player_id, public._tf_league_points(m.player_id, g.week) as pts,
           row_number() over (order by public._tf_league_points(m.player_id, g.week) desc, m.joined_at) as rk
    from public.league_group_members m where m.group_id = g.id
  loop
    dest := g.division;
    if r.rk <= 5 and r.pts > 0 and g.division < 7 then dest := g.division + 1;
    elsif n >= 10 and r.rk > n - 5 and g.division > 0 then dest := g.division - 1;
    end if;
    insert into public.league_players (player_id, division) values (r.player_id, dest)
      on conflict (player_id) do update set division = excluded.division, updated_at = now();
    insert into public.league_results (player_id, week, division_from, division_to, rank, points)
      values (r.player_id, g.week, g.division, dest, r.rk, r.pts)
      on conflict (player_id, week) do nothing;
  end loop;
  update public.league_groups set settled = true where id = g.id;
end $$;

-- Settle any groups from weeks that have ended (a few at a time, whenever someone opens the league).
create or replace function public._tf_league_settle_due() returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  gid bigint;
begin
  for gid in
    select id from public.league_groups
    where not settled and week < public._tf_week_start(public._tf_utc_day())
    order by id limit 40
  loop
    perform public._tf_league_settle(gid);
  end loop;
end $$;

-- The player's weekly league: joins them to a group once they've played this week.
create or replace function public.public_league() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  wk int := public._tf_week_start(public._tf_utc_day());
  div smallint;
  gid bigint;
  res jsonb;
  members jsonb;
begin
  if uid is null then raise exception 'Not signed in' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.players where id = uid) then
    return jsonb_build_object('need_name', true);
  end if;
  perform public._tf_league_settle_due();
  insert into public.league_players (player_id) values (uid) on conflict (player_id) do nothing;
  select division into div from public.league_players where player_id = uid;
  -- Last week's result, shown once.
  select to_jsonb(lr) - 'player_id' - 'seen' into res from public.league_results lr
    where lr.player_id = uid and not lr.seen order by week desc limit 1;
  update public.league_results set seen = true where player_id = uid and not seen;
  select group_id into gid from public.league_group_members where player_id = uid and week = wk;
  if gid is null and exists (select 1 from public.daily_runs where player_id = uid and finished_at is not null and day between wk and wk + 6) then
    select g.id into gid from public.league_groups g
      where g.week = wk and g.division = div and not g.settled
        and (select count(*) from public.league_group_members m where m.group_id = g.id) < 30
      order by g.id desc limit 1 for update;
    if gid is null then
      insert into public.league_groups (week, division) values (wk, div) returning id into gid;
    end if;
    insert into public.league_group_members (group_id, player_id, week) values (gid, uid, wk) on conflict do nothing;
  end if;
  if gid is not null then
    select coalesce(jsonb_agg(x order by x.points desc, x.joined), '[]') into members from (
      select p.name, public._tf_league_points(m.player_id, wk) as points, m.joined_at as joined, (m.player_id = uid) as me
      from public.league_group_members m join public.players p on p.id = m.player_id
      where m.group_id = gid and not p.hidden
    ) x;
  end if;
  return jsonb_build_object(
    'division', div, 'week', wk, 'joined', gid is not null,
    'ends_at', (timestamptz '2026-11-27 00:00:00+00' + make_interval(days => wk + 7)),
    'members', coalesce(members, '[]'), 'promote', 5,
    'demote', case when jsonb_array_length(coalesce(members, '[]')) >= 10 and div > 0 then 5 else 0 end,
    'result', res);
end $$;

-- ---------- Streak reminders (web push) ----------
-- Phones that asked for reminders. The send-reminders Edge Function sends at about 7pm UK time to
-- players who played yesterday but not yet today, and on Sundays mentions their league.
create table if not exists public.push_subscriptions (
  endpoint text primary key check (length(endpoint) < 1000),
  player_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  last_sent_day int,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_player on public.push_subscriptions (player_id);
-- The sender's own key pair, made by the Edge Function the first time it runs.
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.push_subscriptions enable row level security;
alter table public.push_config enable row level security;
revoke all on public.push_subscriptions, public.push_config from anon, authenticated;

create or replace function public.push_public_key() returns text
language sql stable security definer set search_path = public as $$ select public_key from public.push_config where id = 1 $$;

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = 'P0001'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) >= 1000 or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then
    raise exception 'That reminder subscription is not valid' using errcode = 'P0001';
  end if;
  insert into public.push_subscriptions (endpoint, player_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
    on conflict (endpoint) do update set player_id = excluded.player_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create or replace function public.push_unsubscribe(p_endpoint text) returns void
language sql volatile security definer set search_path = public as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and player_id = auth.uid() $$;

-- A player's current streak: days in a row with a finished daily ten, up to yesterday or today.
create or replace function public._tf_streak(p_player uuid) returns int
language sql stable security definer set search_path = public as $$
  with days as (select distinct day from public.daily_runs where player_id = p_player and finished_at is not null),
  runs as (select day, day - row_number() over (order by day) as grp from days)
  select coalesce((select count(*) from runs where grp = (select grp from runs where day = (select max(day) from days))
    and (select max(day) from days) >= public._tf_utc_day() - 1), 0)::int $$;

-- Who to remind today (for the Edge Function only): played yesterday, not yet today, not yet reminded.
create or replace function public.reminders_due() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'streak', public._tf_streak(s.player_id),
    'division', lp.division,
    'rank', (select rk from (select m.player_id, row_number() over (order by public._tf_league_points(m.player_id, m.week) desc, m.joined_at) rk
                             from public.league_group_members m where m.group_id = gm.group_id) z where z.player_id = s.player_id))), '[]')
  from public.push_subscriptions s
  left join public.league_players lp on lp.player_id = s.player_id
  left join public.league_group_members gm on gm.player_id = s.player_id and gm.week = public._tf_week_start(public._tf_utc_day())
  where coalesce(s.last_sent_day, -1) <> public._tf_utc_day()
    and exists (select 1 from public.daily_runs r where r.player_id = s.player_id and r.finished_at is not null and r.day = public._tf_utc_day() - 1)
    and not exists (select 1 from public.daily_runs r where r.player_id = s.player_id and r.finished_at is not null and r.day = public._tf_utc_day()) $$;

create or replace function public.reminders_sent(p_sent text[], p_gone text[]) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.push_subscriptions set last_sent_day = public._tf_utc_day() where endpoint = any(coalesce(p_sent, '{}'));
  delete from public.push_subscriptions where endpoint = any(coalesce(p_gone, '{}'));
end $$;

revoke all on function public._tf_league_points(uuid, int), public._tf_league_settle(bigint), public._tf_league_settle_due(),
  public._tf_streak(uuid), public.reminders_due(), public.reminders_sent(text[], text[]) from public, anon, authenticated;
revoke all on function public.public_league(), public.push_subscribe(text, text, text), public.push_unsubscribe(text),
  public.push_public_key() from public, anon, authenticated;
grant execute on function public.public_league(), public.push_subscribe(text, text, text), public.push_unsubscribe(text) to authenticated;
grant execute on function public.push_public_key() to anon, authenticated;
do $$ begin
  -- Supabase's service role (used only by the Edge Function) runs the reminder functions.
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.reminders_due(), public.reminders_sent(text[], text[]) to service_role;
  end if;
end $$;

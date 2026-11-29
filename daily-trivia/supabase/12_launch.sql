-- TenFold launch: paid Unlimited (kept by the server, written only by the Stripe webhook; a one-off
-- purchase is recorded as status 'lifetime', older monthly subscriptions as Stripe's own statuses),
-- deleting your own account, first-party usage stats, and the owner's stats screen.
-- Run after 11_daily.sql. Safe to run more than once.

-- ---------- Unlimited subscriptions ----------
-- One row per player who has ever subscribed. Only the stripe-webhook Edge Function writes here
-- (with the service role key, which never leaves Supabase). Players can't read or change it directly.
create table if not exists public.subscriptions (
  player_id uuid primary key references auth.users (id) on delete cascade,
  customer text unique,
  subscription text,
  status text not null default 'incomplete',
  period_end timestamptz,
  cancelling boolean not null default false,  -- cancelled, but still paid up until period_end
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.subscriptions add column if not exists cancelling boolean not null default false;
alter table public.subscriptions add column if not exists created_at timestamptz not null default now();
alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from anon, authenticated;

-- Is this player's Unlimited paid up? Active, in a free trial, or a card payment that's being
-- retried (Stripe keeps trying for a while before it cancels) all count, up to the paid-up date
-- plus a day's grace.
create or replace function public._tf_unlimited(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when s.status in ('lifetime', 'active', 'trialing', 'past_due')
                and (s.period_end is null or s.period_end + interval '1 day' > now())
         then jsonb_build_object('status', s.status, 'cancelling', s.cancelling, 'until', (extract(epoch from s.period_end) * 1000)::bigint)
         else null end
  from public.subscriptions s where s.player_id = p_uid $$;

-- The owner list: players who can see the stats screen. Add yourself once, in the SQL editor:
--   insert into public.owners select id from auth.users where email = 'you@example.com';
create table if not exists public.owners (player_id uuid primary key references auth.users (id) on delete cascade);
alter table public.owners enable row level security;
revoke all on public.owners from anon, authenticated;

-- The app's view of the signed-in player, now with their paid Unlimited and owner flag.
create or replace function public.get_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', p.name, 'progress', p.progress, 'hidden', p.hidden,
                            'unlimited', public._tf_unlimited(auth.uid()),
                            'owner', exists (select 1 from public.owners o where o.player_id = auth.uid()))
  from public.players p where p.id = auth.uid()
  union all
  -- A player who paid before picking a leaderboard name still gets their Unlimited.
  select jsonb_build_object('name', null, 'unlimited', public._tf_unlimited(auth.uid()),
                            'owner', exists (select 1 from public.owners o where o.player_id = auth.uid()))
  where not exists (select 1 from public.players where id = auth.uid())
    and exists (select 1 from public.subscriptions where player_id = auth.uid())
  limit 1 $$;

-- ---------- Deleting your account ----------
-- Removes the player and everything linked to them (scores, leagues, duels, stats). A live
-- subscription has to be cancelled first, so nobody keeps paying for an account that's gone.
create or replace function public.delete_my_account() returns void
language plpgsql volatile security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in' using errcode = 'P0001'; end if;
  if exists (select 1 from public.subscriptions where player_id = uid
             and status in ('active', 'trialing', 'past_due') and not cancelling) then
    raise exception 'Cancel your Unlimited subscription first (Settings, Manage subscription), then delete your account.' using errcode = 'P0001';
  end if;
  delete from public.events where player_id = uid;
  delete from auth.users where id = uid;
end $$;

-- ---------- Usage stats ----------
-- First-party and minimal: what was done and roughly where the player came from, never names,
-- emails or answers. Players can switch it off in Settings. Kept for 13 months.
create table if not exists public.events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  player_id uuid references auth.users (id) on delete cascade,
  name text not null,
  props jsonb,
  src text
);
create index if not exists events_at on public.events (at);
create index if not exists events_player on public.events (player_id, at);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;

create or replace function public.track(p_name text, p_props jsonb default null, p_src text default null) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  if p_name !~ '^[a-z][a-z0-9_]{1,31}$' then return; end if;
  if p_props is not null and (jsonb_typeof(p_props) <> 'object' or length(p_props::text) > 600) then p_props := null; end if;
  if p_src is not null then p_src := left(regexp_replace(lower(p_src), '[^a-z0-9_.-]', '', 'g'), 40); end if;
  -- At most 120 events a minute from one player, so nobody can flood the table.
  if (select count(*) from public.events where player_id = uid and at > now() - interval '1 minute') >= 120 then return; end if;
  insert into public.events (player_id, name, props, src) values (uid, p_name, p_props, nullif(p_src, ''));
  if random() < 0.002 then delete from public.events where at < now() - interval '13 months'; end if;
end $$;

-- ---------- The owner's stats screen ----------
-- Last 14 days of players, plays, shares and sales, where new players came from, and how many came back.
create or replace function public.owner_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  out jsonb;
begin
  if not exists (select 1 from public.owners where player_id = auth.uid()) then
    raise exception 'Owners only' using errcode = 'P0001';
  end if;
  with days as (
    select (now() at time zone 'Europe/London')::date - g as d from generate_series(0, 13) g
  ), ev as (
    select (at at time zone 'Europe/London')::date as d, player_id, name, props, src
    from public.events where at > now() - interval '15 days'
  ), firsts as (
    -- Each player's first ever visit and where they came from.
    select distinct on (player_id) player_id, (at at time zone 'Europe/London')::date as d, coalesce(src, 'direct') as src
    from public.events where name = 'visit' order by player_id, at
  )
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object(
        'day', to_char(days.d, 'Dy DD Mon'),
        'players', (select count(distinct player_id) from ev where ev.d = days.d),
        'new', (select count(*) from firsts where firsts.d = days.d),
        'daily', (select count(distinct player_id) from ev where ev.d = days.d and name = 'daily_finish'),
        'extra', (select count(*) from ev where ev.d = days.d and name = 'mode_start'),
        'shares', (select count(*) from ev where ev.d = days.d and name = 'share'),
        'paywall', (select count(*) from ev where ev.d = days.d and name = 'paywall'),
        'checkout', (select count(*) from ev where ev.d = days.d and name = 'checkout'),
        'subs', (select count(*) from public.subscriptions s where (s.created_at at time zone 'Europe/London')::date = days.d)) order by days.d desc) from days),
    'sources', (select coalesce(jsonb_agg(x order by x.n desc), '[]') from (
        select src, count(*) as n,
               round(100.0 * count(*) filter (where exists (
                 select 1 from public.events e where e.player_id = f.player_id and e.name = 'visit'
                   and (e.at at time zone 'Europe/London')::date = f.d + 1)) / count(*)) as back_next_day
        from firsts f where f.d > (now() at time zone 'Europe/London')::date - 30 group by src limit 20) x),
    'retention', (select jsonb_build_object(
        'd1', round(100.0 * count(*) filter (where exists (select 1 from public.events e where e.player_id = f.player_id and e.name = 'visit' and (e.at at time zone 'Europe/London')::date = f.d + 1)) / greatest(1, count(*))),
        'd7', round(100.0 * count(*) filter (where exists (select 1 from public.events e where e.player_id = f.player_id and e.name = 'visit' and (e.at at time zone 'Europe/London')::date = f.d + 7)) / greatest(1, count(*))),
        'cohort', count(*))
      from firsts f where f.d between (now() at time zone 'Europe/London')::date - 37 and (now() at time zone 'Europe/London')::date - 8),
    'players_total', (select count(*) from public.players),
    'subscribers', (select count(*) from public.subscriptions where public._tf_unlimited(player_id) is not null),
    'mrr_note', 'Subscribers x your price, before Stripe fees'
  ) into out;
  return out;
end $$;

revoke all on function public._tf_unlimited(uuid) from public, anon, authenticated;
revoke all on function public.get_me(), public.delete_my_account(), public.track(text, jsonb, text),
  public.owner_stats() from public, anon, authenticated;
grant execute on function public.get_me(), public.delete_my_account(), public.track(text, jsonb, text),
  public.owner_stats() to authenticated;

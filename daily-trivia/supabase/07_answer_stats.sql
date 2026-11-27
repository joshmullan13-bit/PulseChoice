-- TenFold: how many players got each of the day's questions right, and how many have played today.
-- Run after 01_schema.sql. Safe to run more than once.

-- Per-question success rates for a day. Only answered for players who have finished that day,
-- so nobody can use it to find out which questions are hard before playing.
create or replace function public.daily_answer_stats(p_day int) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('slot', slot, 'pct', pct, 'players', players) order by slot), '[]'::jsonb)
  from (
    select s.slot,
           round(100.0 * count(*) filter (where (r.answers -> s.slot ->> 'ok')::boolean) / nullif(count(*), 0))::int as pct,
           count(*)::int as players
    from public.daily_runs r
    cross join generate_series(0, 9) as s(slot)
    where r.day = p_day and r.finished_at is not null
    group by s.slot
  ) t
  where exists (select 1 from public.daily_runs me
                where me.player_id = auth.uid() and me.day = p_day and me.finished_at is not null)
$$;

-- How many players have finished a day's ten (for the "players today" counter).
create or replace function public.daily_player_count(p_day int) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.daily_runs where day = p_day and finished_at is not null $$;

revoke all on function public.daily_answer_stats(int), public.daily_player_count(int) from public, anon, authenticated;
grant execute on function public.daily_answer_stats(int) to authenticated;
grant execute on function public.daily_player_count(int) to anon, authenticated;

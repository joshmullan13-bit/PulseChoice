-- TenFold: the final wager as four mystery cases (25%, 50%, 75% or 100% of your score).
-- The server shuffles the cases, so nobody can choose their amount. Run after 01_schema.sql.
-- Safe to run more than once.

-- Pick case 0-3. Returns the hidden amounts of all four cases, the one you got, and the game state.
-- The final question is served by the next daily_state() call, after the cases have been opened,
-- so the reveal doesn't eat into the 20 seconds.
create or replace function public.daily_open_case(p_day int, p_case int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r public.daily_runs;
  cases numeric[];
  frac numeric;
begin
  r := public._tf_load(p_day);
  if r.finished_at is not null or r.slot <> 9 or r.wager is not null then
    raise exception 'No wager to make right now' using errcode = 'P0001';
  end if;
  if p_case is null or p_case not between 0 and 3 then
    raise exception 'Pick one of the four cases' using errcode = 'P0001';
  end if;
  select array_agg(f order by random()) into cases from unnest(array[0.25, 0.5, 0.75, 1]::numeric[]) as f;
  frac := cases[p_case + 1];
  update public.daily_runs set wager = round(r.score * frac)
    where player_id = r.player_id and day = r.day returning * into r;
  return jsonb_build_object('cases', to_jsonb(cases), 'fraction', frac, 'state', public._tf_state(r));
end $$;

revoke all on function public.daily_open_case(int, int) from public, anon, authenticated;
grant execute on function public.daily_open_case(int, int) to authenticated;

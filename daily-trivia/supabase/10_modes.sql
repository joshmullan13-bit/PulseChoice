-- TenFold Rare Answers: every player's answer to each open question is counted, so the game can
-- score rare right answers higher than common ones. Run after 09_social.sql. Safe to run more than once.
create table if not exists public.rare_picks (
  day int not null,
  prompt text not null,
  player_id uuid not null references public.players (id) on delete cascade,
  answer text not null,
  created_at timestamptz not null default now(),
  primary key (day, prompt, player_id)
);
create index if not exists rare_picks_answer on public.rare_picks (day, prompt, answer);
alter table public.rare_picks enable row level security;

-- How many players gave each answer to one prompt today, and how many gave p_answer.
create or replace function public.rare_stats(p_day int, p_prompt text, p_answer text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total', (select count(*) from public.rare_picks where day = p_day and prompt = p_prompt),
    'count', (select count(*) from public.rare_picks where day = p_day and prompt = p_prompt and answer = lower(p_answer)),
    'top', coalesce((select jsonb_agg(jsonb_build_object('answer', answer, 'count', n) order by n desc, answer)
                     from (select answer, count(*) n from public.rare_picks where day = p_day and prompt = p_prompt
                           group by answer order by n desc, answer limit 5) t), '[]'))
$$;

-- Record a player's answer (their first one counts) and return the counts.
create or replace function public.rare_submit(p_day int, p_prompt text, p_answer text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  a text := lower(trim(coalesce(p_answer, '')));
begin
  if abs(p_day - public._tf_utc_day()) > 1 then raise exception 'That day is closed' using errcode = 'P0001'; end if;
  if p_prompt !~ '^[a-z0-9]{1,30}$' or length(a) < 1 or length(a) > 60 then
    raise exception 'Not a valid answer' using errcode = 'P0001';
  end if;
  insert into public.rare_picks (day, prompt, player_id, answer) values (p_day, p_prompt, uid, a) on conflict do nothing;
  return public.rare_stats(p_day, p_prompt, a);
end $$;

revoke all on function public.rare_stats(int, text, text), public.rare_submit(int, text, text) from public, anon, authenticated;
grant execute on function public.rare_stats(int, text, text), public.rare_submit(int, text, text) to authenticated;

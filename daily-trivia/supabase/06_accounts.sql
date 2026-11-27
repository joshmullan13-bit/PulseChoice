-- TenFold accounts: keep each player's progress (streak, level, badges, best scores, Unlimited unlock)
-- on the server, so signing in on another device brings it back.
-- Run after 01_schema.sql. Safe to run more than once.

alter table public.players add column if not exists progress jsonb;
alter table public.players add column if not exists progress_at timestamptz;

-- The app's view of the signed-in player: their leaderboard name and saved progress.
create or replace function public.get_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', name, 'progress', progress) from public.players where id = auth.uid() $$;

create or replace function public.save_progress(p_progress jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = 'P0001';
  end if;
  if p_progress is null or jsonb_typeof(p_progress) <> 'object' or length(p_progress::text) > 100000 then
    raise exception 'Progress is not valid' using errcode = 'P0001';
  end if;
  update public.players set progress = p_progress, progress_at = now() where id = auth.uid();
end $$;

revoke all on function public.save_progress(jsonb) from public, anon, authenticated;
grant execute on function public.save_progress(jsonb) to authenticated;

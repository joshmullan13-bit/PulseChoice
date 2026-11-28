-- TenFold social: friend leagues, 1v1 duels, "beat my score" challenges, event leaderboards
-- (Christmas advent quiz, Friday Pub Quiz Night), a stronger rude-name filter and name reports.
-- Run after 01–08. Safe to run more than once.

-- ---------------------------------------------------------------- Names: filter and reports
alter table public.players add column if not exists hidden boolean not null default false;

-- True for names that are rude once l33t-speak, spacing and repeated letters are undone.
create or replace function public._tf_bad_name(p text) returns boolean
language sql immutable set search_path = public as $$
  with t as (
    select regexp_replace(translate(lower(coalesce(p, '')), '0134578@$!|', 'oieastbasii'), '[^a-z]', '', 'g') as s
  ), u as (
    select s, regexp_replace(s, '(.)\1+', '\1', 'g') as squeezed from t
  )
  select s ~ w or squeezed ~ w from u, (select
    -- Words that hide inside ordinary names (Essex, Hancock, Dickens, grape) are left to player reports.
    '(fuck|fuk|fck|phuck|shit|cunt|bitch|nigg|niga|fag|slut|whore|^rape|rapist|nazi|hitler|porn|dickhead|cocksuck|pussy|penis|'
    'vagina|retard|kike|chink|twat|wank|bollock|bastard|asshole|jizz|semen|boob|tits|nude|horny|paedo|pedo|molest|incest|'
    'kkk|jihad|suicide|admin|moderator|tenfold|official|support)' as w) words
$$;

create or replace function public.set_player_name(p_name text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  old text;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = 'P0001';
  end if;
  if n !~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{1,15}$' then
    raise exception 'Use 2 to 16 letters, numbers, spaces, dots, dashes or underscores' using errcode = 'P0001';
  end if;
  if public._tf_bad_name(n) then
    raise exception 'Please pick a different name' using errcode = 'P0001';
  end if;
  select name into old from public.players where id = uid;
  begin
    insert into public.players (id, name) values (uid, n)
      on conflict (id) do update set name = excluded.name,
        hidden = case when lower(public.players.name) = lower(excluded.name) then public.players.hidden else false end;
  exception when unique_violation then
    raise exception 'That name is taken' using errcode = 'P0001';
  end;
  if old is not null and lower(old) <> lower(n) then
    delete from public.name_reports where target = uid;
  end if;
  return jsonb_build_object('name', n);
end $$;

create table if not exists public.name_reports (
  reporter uuid not null references public.players (id) on delete cascade,
  target uuid not null references public.players (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reporter, target)
);
alter table public.name_reports enable row level security;

-- Three different players reporting a name hides it from every leaderboard until it is changed.
create or replace function public.report_name(p_name text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  t uuid;
  n int;
begin
  if not exists (select 1 from public.players where id = uid) then
    raise exception 'Pick a leaderboard name first' using errcode = 'P0001';
  end if;
  select id into t from public.players where lower(name) = lower(trim(coalesce(p_name, '')));
  if t is null then raise exception 'No player with that name' using errcode = 'P0001'; end if;
  if t = uid then raise exception 'You cannot report yourself' using errcode = 'P0001'; end if;
  insert into public.name_reports (reporter, target) values (uid, t) on conflict do nothing;
  select count(*) into n from public.name_reports where target = t;
  if n >= 3 then update public.players set hidden = true where id = t; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.get_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', name, 'progress', progress, 'hidden', hidden) from public.players where id = auth.uid() $$;

-- Rankings, now leaving out hidden (reported) names.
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
    where not p.hidden or p.id = auth.uid()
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

-- ---------------------------------------------------------------- "Beat my score" links
-- A friend opens tenfoldonline.com/?beat=Name and sees that player's score for the day.
create or replace function public.challenge_score(p_name text, p_day int) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', p.name, 'score', r.score, 'correct', r.correct_count,
                            'finished', r.finished_at is not null)
  from public.players p left join public.daily_runs r on r.player_id = p.id and r.day = p_day
  where lower(p.name) = lower(trim(coalesce(p_name, ''))) and not p.hidden
$$;

-- ---------------------------------------------------------------- Friend leagues
create table if not exists public.leagues (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null,
  owner uuid not null references public.players (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.league_members (
  league_id bigint not null references public.leagues (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (league_id, player_id)
);
create index if not exists league_members_player on public.league_members (player_id);
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;

-- Leagues run Monday to Sunday. Day numbers count from 27 Nov 2026 (day 0, a Friday).
create or replace function public._tf_week_start(p_day int) returns int
language sql immutable as $$
  select (date_trunc('week', date '2026-11-27' + p_day)::date - date '2026-11-27')::int $$;

create or replace function public._tf_need_player() returns uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.players where id = auth.uid()) then
    raise exception 'Pick a leaderboard name first' using errcode = 'P0001';
  end if;
  return auth.uid();
end $$;

create or replace function public.league_create(p_name text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  c text;
  lid bigint;
begin
  if length(n) < 2 or length(n) > 24 or n ~ '[<>]' then
    raise exception 'League names are 2 to 24 characters' using errcode = 'P0001';
  end if;
  if public._tf_bad_name(n) then raise exception 'Please pick a different league name' using errcode = 'P0001'; end if;
  if (select count(*) from public.league_members where player_id = uid) >= 10 then
    raise exception 'You can be in up to 10 leagues' using errcode = 'P0001';
  end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
          from generate_series(1, 6));
    begin
      insert into public.leagues (code, name, owner) values (c, n, uid) returning id into lid;
      exit;
    exception when unique_violation then
      -- try another code
    end;
  end loop;
  insert into public.league_members (league_id, player_id) values (lid, uid);
  return jsonb_build_object('code', c, 'name', n);
end $$;

create or replace function public.league_info(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', l.code, 'name', l.name,
    'members', (select count(*) from public.league_members m where m.league_id = l.id),
    'member', exists (select 1 from public.league_members m where m.league_id = l.id and m.player_id = auth.uid()))
  from public.leagues l where l.code = upper(trim(coalesce(p_code, '')))
$$;

create or replace function public.league_join(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  l public.leagues;
begin
  select * into l from public.leagues where code = upper(trim(coalesce(p_code, '')));
  if l.id is null then raise exception 'No league with that code' using errcode = 'P0001'; end if;
  if exists (select 1 from public.league_members where league_id = l.id and player_id = uid) then
    return jsonb_build_object('code', l.code, 'name', l.name);
  end if;
  if (select count(*) from public.league_members where player_id = uid) >= 10 then
    raise exception 'You can be in up to 10 leagues' using errcode = 'P0001';
  end if;
  if (select count(*) from public.league_members where league_id = l.id) >= 100 then
    raise exception 'That league is full (100 players)' using errcode = 'P0001';
  end if;
  insert into public.league_members (league_id, player_id) values (l.id, uid);
  return jsonb_build_object('code', l.code, 'name', l.name);
end $$;

create or replace function public.league_leave(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  lid bigint;
begin
  select id into lid from public.leagues where code = upper(trim(coalesce(p_code, '')));
  delete from public.league_members where league_id = lid and player_id = uid;
  delete from public.leagues where id = lid and not exists (select 1 from public.league_members where league_id = lid);
  return jsonb_build_object('ok', true);
end $$;

-- One league's table for the week containing p_day: daily-ten points this week, today's score,
-- and last week's champion (who wears the crown).
create or replace function public.league_table(p_code text, p_day int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  l public.leagues;
  ws int := public._tf_week_start(p_day);
  champ jsonb;
  rows jsonb;
begin
  select * into l from public.leagues where code = upper(trim(coalesce(p_code, '')));
  if l.id is null or not exists (select 1 from public.league_members where league_id = l.id and player_id = uid) then
    raise exception 'You are not in that league' using errcode = 'P0001';
  end if;
  select jsonb_build_object('name', p.name, 'value', t.v) into champ from (
    select r.player_id, sum(r.score) v from public.daily_runs r
      join public.league_members m on m.player_id = r.player_id and m.league_id = l.id
      where r.finished_at is not null and r.day >= ws - 7 and r.day < ws
      group by r.player_id order by v desc limit 1) t join public.players p on p.id = t.player_id where t.v > 0;
  select coalesce(jsonb_agg(x order by (x->>'rank')::int, x->>'name'), '[]') into rows from (
    select jsonb_build_object('rank', rank() over (order by coalesce(w.v, 0) desc, coalesce(w.n, 0) desc),
      'name', p.name, 'value', coalesce(w.v, 0), 'games', coalesce(w.n, 0), 'today', td.score,
      'me', p.id = uid, 'champ', champ is not null and p.name = champ->>'name') x
    from public.league_members m join public.players p on p.id = m.player_id
    left join (select r.player_id, sum(r.score) v, count(*) n from public.daily_runs r
               where r.finished_at is not null and r.day >= ws and r.day <= p_day group by r.player_id) w on w.player_id = m.player_id
    left join public.daily_runs td on td.player_id = m.player_id and td.day = p_day and td.finished_at is not null
    where m.league_id = l.id) q;
  return jsonb_build_object('code', l.code, 'name', l.name, 'owner', l.owner = uid, 'week_start', ws,
    'days_left', ws + 6 - p_day, 'champion', champ, 'rows', rows);
end $$;

create or replace function public.my_leagues(p_day int) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', l.code, 'name', l.name,
    'members', (select count(*) from public.league_members x where x.league_id = l.id)) order by m.joined_at), '[]')
  from public.league_members m join public.leagues l on l.id = m.league_id where m.player_id = auth.uid()
$$;

-- ---------------------------------------------------------------- 1v1 duels
-- Player one picks ten questions (sent as hashes of the question text), plays them and sends a link.
-- The first friend to open it plays the same ten and the higher score wins.
create table if not exists public.duels (
  code text primary key,
  qs text[] not null,
  seed int not null,
  created_at timestamptz not null default now(),
  p1 uuid not null references public.players (id) on delete cascade,
  p1_score int, p1_correct int, p1_answers jsonb, p1_at timestamptz,
  p2 uuid references public.players (id) on delete cascade,
  p2_score int, p2_correct int, p2_answers jsonb, p2_at timestamptz
);
create index if not exists duels_p1 on public.duels (p1, created_at desc);
create index if not exists duels_p2 on public.duels (p2, created_at desc);
alter table public.duels enable row level security;

create or replace function public._tf_duel_json(d public.duels) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', d.code, 'qs', d.qs, 'seed', d.seed, 'created_at', d.created_at,
    'you', case when d.p1 = auth.uid() then 1 when d.p2 = auth.uid() then 2 else 0 end,
    'p1', jsonb_build_object('name', (select name from public.players where id = d.p1), 'score', d.p1_score,
                             'correct', d.p1_correct, 'answers', d.p1_answers, 'done', d.p1_at is not null),
    'p2', case when d.p2 is null then null else jsonb_build_object('name', (select name from public.players where id = d.p2),
                             'score', d.p2_score, 'correct', d.p2_correct, 'answers', d.p2_answers, 'done', d.p2_at is not null) end)
$$;

create or replace function public.duel_create(p_qs text[], p_seed int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  c text;
  d public.duels;
begin
  if coalesce(array_length(p_qs, 1), 0) <> 10 then raise exception 'A duel has ten questions' using errcode = 'P0001'; end if;
  if (select count(*) from public.duels where p1 = uid and created_at > now() - interval '1 day') >= 50 then
    raise exception 'That''s a lot of duels today. Try again tomorrow' using errcode = 'P0001';
  end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
          from generate_series(1, 7));
    begin
      insert into public.duels (code, qs, seed, p1) values (c, p_qs, p_seed, uid) returning * into d;
      exit;
    exception when unique_violation then
    end;
  end loop;
  return public._tf_duel_json(d);
end $$;

create or replace function public.duel_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select public._tf_duel_json(d) from public.duels d where d.code = upper(trim(coalesce(p_code, ''))) $$;

-- Scores come from the player's own device (duels are between friends, not ranked).
create or replace function public.duel_submit(p_code text, p_score int, p_correct int, p_answers jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  d public.duels;
begin
  select * into d from public.duels where code = upper(trim(coalesce(p_code, ''))) for update;
  if d.code is null then raise exception 'No duel with that code' using errcode = 'P0001'; end if;
  if p_score < 0 or p_score > 40000 or p_correct < 0 or p_correct > 10 or jsonb_typeof(p_answers) <> 'array'
     or jsonb_array_length(p_answers) > 10 then
    raise exception 'Not a valid result' using errcode = 'P0001';
  end if;
  if d.p1 = uid then
    if d.p1_at is null then
      update public.duels set p1_score = p_score, p1_correct = p_correct, p1_answers = p_answers, p1_at = now()
        where code = d.code returning * into d;
    end if;
  elsif d.p2 is null or d.p2 = uid then
    if d.p2_at is null then
      update public.duels set p2 = uid, p2_score = p_score, p2_correct = p_correct, p2_answers = p_answers, p2_at = now()
        where code = d.code returning * into d;
    end if;
  else
    raise exception 'Someone already took this duel. Start your own!' using errcode = 'P0001';
  end if;
  return public._tf_duel_json(d);
end $$;

-- Claim a duel before playing it, so two friends can't both play the same link.
create or replace function public.duel_accept(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
  d public.duels;
begin
  select * into d from public.duels where code = upper(trim(coalesce(p_code, ''))) for update;
  if d.code is null then raise exception 'No duel with that code' using errcode = 'P0001'; end if;
  if d.p1 <> uid then
    if d.p2 is not null and d.p2 <> uid then
      raise exception 'Someone already took this duel. Start your own!' using errcode = 'P0001';
    end if;
    update public.duels set p2 = uid where code = d.code returning * into d;
  end if;
  return public._tf_duel_json(d);
end $$;

create or replace function public.my_duels() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public._tf_duel_json(d) order by d.created_at desc), '[]') from (
    select * from public.duels where p1 = auth.uid() or p2 = auth.uid() order by created_at desc limit 20) d
$$;

-- ---------------------------------------------------------------- Event leaderboards
-- advent-2026-<door>: the Christmas advent quiz (door 1 opens 1 Dec, door 24 on 24 Dec; late doors can still be played in December).
-- pub-<yyyy-mm-dd>: Friday Pub Quiz Night, open 8pm to 10pm UK time.
create table if not exists public.event_scores (
  event text not null,
  player_id uuid not null references public.players (id) on delete cascade,
  score int not null,
  correct int not null,
  created_at timestamptz not null default now(),
  primary key (event, player_id)
);
alter table public.event_scores enable row level security;

create or replace function public._tf_event_open(p_event text) returns boolean
language plpgsql stable set search_path = public as $$
declare
  m text[];
  uk timestamp := now() at time zone 'Europe/London';
  d date;
begin
  m := regexp_match(p_event, '^advent-(\d{4})-(\d{1,2})$');
  if m is not null then
    d := make_date(m[1]::int, 12, m[2]::int);
    return m[2]::int between 1 and 24 and uk::date >= d and uk::date <= make_date(m[1]::int, 12, 31);
  end if;
  m := regexp_match(p_event, '^pub-(\d{4}-\d{2}-\d{2})$');
  if m is not null then
    d := m[1]::date;
    return extract(isodow from d) = 5 and uk >= d + time '20:00' and uk < d + time '22:00';
  end if;
  return false;
exception when others then
  return false;
end $$;

create or replace function public.event_submit(p_event text, p_score int, p_correct int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := public._tf_need_player();
begin
  if not public._tf_event_open(p_event) then raise exception 'This event is closed' using errcode = 'P0001'; end if;
  if p_score < 0 or p_score > 40000 or p_correct < 0 or p_correct > 20 then
    raise exception 'Not a valid result' using errcode = 'P0001';
  end if;
  insert into public.event_scores (event, player_id, score, correct) values (p_event, uid, p_score, p_correct)
    on conflict do nothing;
  return public.event_board(p_event, 10);
end $$;

-- p_event ending in * adds up every event starting with that text (e.g. advent-2026-*).
create or replace function public.event_board(p_event text, p_limit int default 50) returns jsonb
language sql stable security definer set search_path = public as $$
  with s as (
    select player_id, sum(score)::bigint as value, count(*)::int as games, sum(correct)::int as correct
    from public.event_scores
    where case when right(p_event, 1) = '*' then event like left(p_event, -1) || '%' else event = p_event end
    group by player_id
  ), ranked as (
    select s.*, p.name, rank() over (order by s.value desc, s.correct desc) as rank
    from s join public.players p on p.id = s.player_id where not p.hidden or p.id = auth.uid()
  )
  select jsonb_build_object('event', p_event, 'total', (select count(*) from ranked),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', rank, 'name', name, 'value', value, 'games', games,
                       'correct', correct, 'me', player_id = auth.uid()) order by rank, name)
                      from (select * from ranked order by rank, name limit greatest(0, least(p_limit, 100))) t), '[]'),
    'me', (select jsonb_build_object('rank', rank, 'name', name, 'value', value, 'games', games, 'correct', correct)
           from ranked where player_id = auth.uid()))
$$;

-- ---------------------------------------------------------------- Permissions
revoke all on function public._tf_bad_name(text), public._tf_week_start(int), public._tf_need_player(),
  public._tf_duel_json(public.duels), public._tf_event_open(text) from public, anon, authenticated;
revoke all on function public.report_name(text), public.challenge_score(text, int), public.league_create(text),
  public.league_info(text), public.league_join(text), public.league_leave(text), public.league_table(text, int),
  public.my_leagues(int), public.duel_create(text[], int), public.duel_get(text), public.duel_submit(text, int, int, jsonb),
  public.duel_accept(text), public.my_duels(), public.event_submit(text, int, int), public.event_board(text, int)
  from public, anon, authenticated;
grant execute on function public.report_name(text), public.challenge_score(text, int), public.league_create(text),
  public.league_info(text), public.league_join(text), public.league_leave(text), public.league_table(text, int),
  public.my_leagues(int), public.duel_create(text[], int), public.duel_get(text), public.duel_submit(text, int, int, jsonb),
  public.duel_accept(text), public.my_duels(), public.event_submit(text, int, int), public.event_board(text, int)
  to authenticated;

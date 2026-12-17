-- Owner dashboard (additive; the deployed app does not need any of this to keep working).
-- Access is decided here, on the server: only users listed in public.admins can call the admin_* functions.
-- The tables have RLS on and no policies, so nothing can read or write them directly. Aggregates only: no habit names, no journal text.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  props jsonb not null default '{}'::jsonb,
  ts timestamptz not null default now()
);
create index if not exists events_ts_idx on public.events(ts);
create index if not exists events_user_ts_idx on public.events(user_id, ts);
alter table public.admins enable row level security;
alter table public.events enable row level security;

create or replace function public._is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select public._is_admin() $$;

create or replace function public._level(xp numeric) returns int
language plpgsql immutable set search_path = public as $$
declare lvl int := 1; need numeric := 100; rem numeric := coalesce(xp, 0);
begin
  while rem >= need loop rem := rem - need; lvl := lvl + 1; need := 100 + (lvl - 1) * 30; end loop;
  return lvl;
end $$;

-- the app reports a few anonymous events (names from a fixed list, tiny props, at most 300 a day per user)
create or replace function public.log_event(p_name text, p_props jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'not signed in'; end if;
  if p_name is null or p_name not in ('app_open','intro_done','intro_skip','char_created','notif_open','friend_added','referral_claimed','duel_done','raid_done','goal_done','habit_added') then return; end if;
  if p_props is not null and pg_column_size(p_props) > 300 then return; end if;
  if (select count(*) from public.events where user_id = u and ts > now() - interval '1 day') >= 300 then return; end if;
  insert into public.events(user_id, name, props) values (u, p_name, coalesce(p_props, '{}'::jsonb));
end $$;

create or replace function public.admin_overview(p_days int default 14) returns jsonb
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; res jsonb;
begin
  if not public._is_admin() then raise exception 'forbidden'; end if;
  p_days := least(greatest(coalesce(p_days, 14), 1), 90);
  with u as (
    select au.id, (au.created_at at time zone 'Africa/Cairo')::date as d0, ps.data
      from auth.users au left join public.player_state ps on ps.user_id = au.id),
  acts as (
    select distinct u.id as user_id, (e->>'date')::date as d
      from u, jsonb_array_elements(case when jsonb_typeof(u.data->'log') = 'array' then u.data->'log' else '[]'::jsonb end) e
     where e->>'type' in ('done','resist') and e->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  opens as (
    select distinct user_id, (ts at time zone 'Africa/Cairo')::date as d from public.events where name = 'app_open'),
  days as (select generate_series(today - (p_days - 1), today, interval '1 day')::date as d)
  select jsonb_build_object(
    'today', today,
    'totals', jsonb_build_object(
      'users', (select count(*) from u),
      'with_char', (select count(*) from u where jsonb_typeof(data->'char') = 'object'),
      'acted_ever', (select count(distinct user_id) from acts),
      'returned', (select count(*) from (select user_id from acts group by user_id having count(*) >= 2) q),
      'acted_today', (select count(distinct user_id) from acts where d = today),
      'acted_7d', (select count(distinct user_id) from acts where d > today - 7),
      'opened_7d', (select count(distinct user_id) from opens where d > today - 7)),
    'daily', (select jsonb_agg(jsonb_build_object('day', days.d,
                'new', (select count(*) from u where u.d0 = days.d),
                'acted', (select count(distinct user_id) from acts a where a.d = days.d),
                'opened', (select count(distinct user_id) from opens o where o.d = days.d)) order by days.d) from days),
    'retention', (select jsonb_agg(jsonb_build_object('n', n,
                'eligible', (select count(*) from u where u.d0 <= today - n),
                'kept', (select count(*) from u where u.d0 <= today - n and exists (select 1 from acts a where a.user_id = u.id and a.d = u.d0 + n))) order by n)
                from unnest(array[1,7,30]) n),
    'features', jsonb_build_object(
      'with_friend', (select count(distinct user_id) from public.friends),
      'referrals', (select count(*) from public.referrals),
      'duels', (select coalesce(sum(jsonb_array_length(case when jsonb_typeof(data->'duels') = 'array' then data->'duels' else '[]'::jsonb end)), 0) from u),
      'notif_off', (select count(*) from u where data->'notif'->>'on' = 'false')),
    'events', (select coalesce(jsonb_object_agg(name, c), '{}'::jsonb) from (select name, count(*) as c from public.events where ts > now() - make_interval(days => p_days) group by name) q)
  ) into res;
  return res;
end $$;

create or replace function public.admin_users() returns table(
  user_id uuid, created date, last_seen date, email_masked text, name text, lvl int, actions int, acted_days int, last_acted date, friends int, notif_on boolean)
language plpgsql security definer set search_path = public as $$
begin
  if not public._is_admin() then raise exception 'forbidden'; end if;
  return query
    with u as (select au.id, au.email, au.created_at, au.last_sign_in_at, ps.data
                 from auth.users au left join public.player_state ps on ps.user_id = au.id),
    l as (select u.id as uid, e
            from u, jsonb_array_elements(case when jsonb_typeof(u.data->'log') = 'array' then u.data->'log' else '[]'::jsonb end) e)
    select u.id,
           (u.created_at at time zone 'Africa/Cairo')::date,
           (u.last_sign_in_at at time zone 'Africa/Cairo')::date,
           left(coalesce(u.email, ''), 2) || '***@' || split_part(coalesce(u.email, ''), '@', 2),
           left(coalesce(u.data->'char'->>'name', ''), 40),
           public._level((select coalesce(sum((l.e->>'xp')::numeric), 0) from l where l.uid = u.id)),
           (select count(*)::int from l where l.uid = u.id and l.e->>'type' in ('done','resist')),
           (select count(distinct l.e->>'date')::int from l where l.uid = u.id and l.e->>'type' in ('done','resist')),
           (select max((l.e->>'date')::date) from l where l.uid = u.id and l.e->>'type' in ('done','resist') and l.e->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
           (select count(*)::int from public.friends f where f.user_id = u.id),
           coalesce((u.data->'notif'->>'on') <> 'false', true)
      from u order by u.created_at desc;
end $$;

revoke all on function public._is_admin(), public.is_admin(), public._level(numeric), public.log_event(text, jsonb), public.admin_overview(int), public.admin_users() from public, anon;
grant execute on function public.is_admin(), public.log_event(text, jsonb), public.admin_overview(int), public.admin_users() to authenticated;

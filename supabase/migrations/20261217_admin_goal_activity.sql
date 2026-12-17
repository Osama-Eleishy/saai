-- A goal check-in (log type 'goal') also counts as an active day in the dashboard. Replaces the two admin functions.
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
     where e->>'type' in ('done','resist','goal') and e->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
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
           (select count(*)::int from l where l.uid = u.id and l.e->>'type' in ('done','resist','goal')),
           (select count(distinct l.e->>'date')::int from l where l.uid = u.id and l.e->>'type' in ('done','resist','goal')),
           (select max((l.e->>'date')::date) from l where l.uid = u.id and l.e->>'type' in ('done','resist','goal') and l.e->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
           (select count(*)::int from public.friends f where f.user_id = u.id),
           coalesce((u.data->'notif'->>'on') <> 'false', true)
      from u order by u.created_at desc;
end $$;


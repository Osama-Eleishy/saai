-- Friends + referrals (additive; the deployed index.html does not use any of this).
-- Everything goes through security-definer functions keyed on auth.uid(); the tables have RLS on and no policies,
-- so nobody can read or write them directly. A friend only ever sees the player's public card, never habits.

create table if not exists public.player_public (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique,
  display_name text not null default '',
  card jsonb,
  share boolean not null default true,
  updated_at timestamptz not null default now()
);
create table if not exists public.friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index if not exists friends_friend_idx on public.friends(friend_id);
create table if not exists public.referrals (
  invitee_id uuid primary key references auth.users(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (invitee_id <> inviter_id)
);
create index if not exists referrals_inviter_idx on public.referrals(inviter_id);
alter table public.player_public enable row level security;
alter table public.friends enable row level security;
alter table public.referrals enable row level security;

create or replace function public._norm_code(p text) returns text
language sql immutable set search_path = public as
$$ select upper(regexp_replace(coalesce(p,''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function public._new_code() returns text
language plpgsql volatile set search_path = public as $$
declare alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text; i int;
begin
  loop
    c := '';
    for i in 1..8 loop c := c || substr(alphabet, 1 + floor(random()*length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from public.player_public where code = c);
  end loop;
  return c;
end $$;

-- my profile (creates it with a code the first time)
create or replace function public.my_profile() returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); r public.player_public;
begin
  if u is null then raise exception 'not signed in'; end if;
  insert into public.player_public(user_id, code) values (u, public._new_code()) on conflict (user_id) do nothing;
  select * into r from public.player_public where user_id = u;
  return jsonb_build_object('code', r.code, 'share', r.share);
end $$;

-- publish my card (name + game card only) and the sharing switch
create or replace function public.profile_sync(p_name text, p_card jsonb, p_share boolean) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'not signed in'; end if;
  if p_card is not null and pg_column_size(p_card) > 12000 then raise exception 'card too large'; end if;
  insert into public.player_public(user_id, code) values (u, public._new_code()) on conflict (user_id) do nothing;
  update public.player_public
     set display_name = left(coalesce(p_name,''), 40), card = p_card, share = coalesce(p_share, true), updated_at = now()
   where user_id = u;
end $$;

-- a new code (the old one stops working; existing friends and referrals stay)
create or replace function public.profile_new_code() returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); c text;
begin
  if u is null then raise exception 'not signed in'; end if;
  perform public.my_profile();
  c := public._new_code();
  update public.player_public set code = c, updated_at = now() where user_id = u;
  return c;
end $$;

-- add a friend by code (one-way: I see his card; he is not told)
create or replace function public.friend_add(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); f uuid;
begin
  if u is null then raise exception 'not signed in'; end if;
  select user_id into f from public.player_public where code = public._norm_code(p_code);
  if f is null then return 'not_found'; end if;
  if f = u then return 'self'; end if;
  if exists (select 1 from public.friends where user_id = u and friend_id = f) then return 'exists'; end if;
  if (select count(*) from public.friends where user_id = u) >= 200 then return 'full'; end if;
  insert into public.friends(user_id, friend_id) values (u, f);
  return 'ok';
end $$;

create or replace function public.friend_remove(p_friend uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.friends where user_id = auth.uid() and friend_id = p_friend;
end $$;

-- my friends with their public cards (card is null when the friend switched sharing off)
create or replace function public.friend_list() returns table(friend_id uuid, name text, card jsonb, shared boolean)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  return query
    select f.friend_id, p.display_name, case when p.share then p.card else null end, p.share
      from public.friends f join public.player_public p on p.user_id = f.friend_id
     where f.user_id = auth.uid()
     order by f.created_at desc;
end $$;

-- use somebody's code once, to say who invited me
create or replace function public.referral_claim(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); inv uuid;
begin
  if u is null then raise exception 'not signed in'; end if;
  select user_id into inv from public.player_public where code = public._norm_code(p_code);
  if inv is null then return 'not_found'; end if;
  if inv = u then return 'self'; end if;
  if exists (select 1 from public.referrals where invitee_id = u) then return 'already'; end if;
  if exists (select 1 from public.referrals where invitee_id = inv and inviter_id = u) then return 'mutual'; end if;
  insert into public.referrals(invitee_id, inviter_id) values (u, inv);
  return 'ok';
end $$;

-- how many players joined with my code, and who invited me (name only)
create or replace function public.referral_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'not signed in'; end if;
  return jsonb_build_object(
    'count', (select count(*) from public.referrals where inviter_id = u),
    'invitedBy', (select p.display_name from public.referrals r join public.player_public p on p.user_id = r.inviter_id where r.invitee_id = u),
    'claimed', exists (select 1 from public.referrals where invitee_id = u));
end $$;

revoke all on function public.my_profile(), public.profile_sync(text, jsonb, boolean), public.profile_new_code(),
  public.friend_add(text), public.friend_remove(uuid), public.friend_list(), public.referral_claim(text), public.referral_stats(),
  public._norm_code(text), public._new_code() from public, anon;
grant execute on function public.my_profile(), public.profile_sync(text, jsonb, boolean), public.profile_new_code(),
  public.friend_add(text), public.friend_remove(uuid), public.friend_list(), public.referral_claim(text), public.referral_stats() to authenticated;

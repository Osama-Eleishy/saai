-- Friend-code guessing limit: 10 wrong codes (friend_add + referral_claim together), then a 5-minute pause. Additive.
create table if not exists public.code_guesses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  fails int not null default 0,
  locked_until timestamptz
);
alter table public.code_guesses enable row level security;

-- true when this player may try a code now; clears an expired pause
create or replace function public._guess_open(u uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare r public.code_guesses;
begin
  select * into r from public.code_guesses where user_id = u;
  if r.user_id is null then return true; end if;
  if r.locked_until is not null and r.locked_until > now() then return false; end if;
  if r.locked_until is not null then update public.code_guesses set fails = 0, locked_until = null where user_id = u; end if;
  return true;
end $$;

create or replace function public._guess_fail(u uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.code_guesses(user_id, fails) values (u, 1)
    on conflict (user_id) do update set fails = public.code_guesses.fails + 1,
      locked_until = case when public.code_guesses.fails + 1 >= 10 then now() + interval '5 minutes' else public.code_guesses.locked_until end;
end $$;

create or replace function public.friend_add(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); f uuid;
begin
  if u is null then raise exception 'not signed in'; end if;
  if not public._guess_open(u) then return 'locked'; end if;
  select user_id into f from public.player_public where code = public._norm_code(p_code);
  if f is null then perform public._guess_fail(u); return 'not_found'; end if;
  if f = u then return 'self'; end if;
  if exists (select 1 from public.friends where user_id = u and friend_id = f) then return 'exists'; end if;
  if (select count(*) from public.friends where user_id = u) >= 200 then return 'full'; end if;
  insert into public.friends(user_id, friend_id) values (u, f);
  return 'ok';
end $$;

create or replace function public.referral_claim(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); inv uuid;
begin
  if u is null then raise exception 'not signed in'; end if;
  if not public._guess_open(u) then return 'locked'; end if;
  select user_id into inv from public.player_public where code = public._norm_code(p_code);
  if inv is null then perform public._guess_fail(u); return 'not_found'; end if;
  if inv = u then return 'self'; end if;
  if exists (select 1 from public.referrals where invitee_id = u) then return 'already'; end if;
  if exists (select 1 from public.referrals where invitee_id = inv and inviter_id = u) then return 'mutual'; end if;
  insert into public.referrals(invitee_id, inviter_id) values (u, inv);
  return 'ok';
end $$;

revoke all on function public._guess_open(uuid), public._guess_fail(uuid) from public, anon, authenticated;

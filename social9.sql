-- social9.sql: karta osoby (liczniki i listy Obserwujący / Obserwowani cudzego profilu)
-- Uruchom raz w Supabase -> SQL Editor. Idempotentne (create or replace).
-- Bez tego karta osoby działa dalej, tylko bez liczników i list obserwujących innych osób.

-- liczniki + relacja ja <-> ta osoba (widoczne dla każdego, także prywatnych kont: tylko liczby)
create or replace function public.get_follow_counts(uname text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := public.my_username(); p public.profiles;
begin
  select * into p from public.profiles where lower(username) = lower(trim(uname)) limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'username', p.username,
    'is_public', coalesce(p.is_public, true),
    'followers', (select count(*) from public.friend_requests where status = 'accepted' and lower(to_name) = lower(p.username)),
    'following', (select count(*) from public.friend_requests where status = 'accepted' and lower(from_name) = lower(p.username)),
    'i_follow', coalesce(me is not null and public._follows(me, p.username), false),
    'follows_me', coalesce(me is not null and public._follows(p.username, me), false)
  );
end $$;
grant execute on function public.get_follow_counts(text) to anon, authenticated;

-- lista nicków: kind = 'followers' (kto obserwuje tę osobę) albo 'following' (kogo ona obserwuje)
-- widoczna dla właściciela, dla kont publicznych i dla jej obserwujących; w pozostałych przypadkach null
create or replace function public.get_follow_list(uname text, kind text) returns text[]
language plpgsql security definer set search_path = public as $$
declare me text := public.my_username(); p public.profiles; res text[];
begin
  select * into p from public.profiles where lower(username) = lower(trim(uname)) limit 1;
  if not found then return null; end if;
  if not (coalesce(p.is_public, true) or (me is not null and (lower(me) = lower(p.username) or public._follows(me, p.username)))) then return null; end if;
  if kind = 'followers' then
    select coalesce(array_agg(lower(from_name) order by lower(from_name)), '{}') into res
      from (select from_name from public.friend_requests where status = 'accepted' and lower(to_name) = lower(p.username) limit 300) t;
  else
    select coalesce(array_agg(lower(to_name) order by lower(to_name)), '{}') into res
      from (select to_name from public.friend_requests where status = 'accepted' and lower(from_name) = lower(p.username) limit 300) t;
  end if;
  return res;
end $$;
grant execute on function public.get_follow_list(text, text) to anon, authenticated;

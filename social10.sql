-- social10.sql: ranking społeczności dla szlaków (kto był / planuje) + usuwanie konta
-- Uruchom raz w Supabase -> SQL Editor. Idempotentne (create or replace).
-- Bez tego ranking „Najwięcej osób było: szlaki” pokaże komunikat, a „Usuń konto” zgłosi błąd.

-- ilu użytkowników było / planuje na danym szlaku (tryb letni, wszystkie konta jak w get_community_stats)
create or replace function public.get_hike_stats()
returns table(place_id text, hike integer, visited bigint, planned bigint)
language sql stable security definer set search_path to 'public' as $$
  with t as (
    select kv.key as pid, (d.key)::int as hk, 'v'::text as st
    from public.profiles p
    cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
    cross join lateral jsonb_each(coalesce(kv.value->'done', '{}'::jsonb)) d
    where kv.value->>'s' = 'v' and d.value::text not in ('false', '0', 'null', '""')
    union all
    select kv.key, (h.key)::int, 'p'
    from public.profiles p
    cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
    cross join lateral jsonb_each(coalesce(kv.value->'hp', '{}'::jsonb)) h
    where kv.value->>'s' in ('v', 'p') and h.value::text not in ('false', '0', 'null', '""')
      and coalesce(kv.value->'done'->h.key, 'null'::jsonb)::text in ('null', 'false', '0')
  )
  select pid, hk, count(*) filter (where st = 'v'), count(*) filter (where st = 'p')
  from t group by pid, hk;
$$;
grant execute on function public.get_hike_stats() to anon, authenticated;

-- trwałe usunięcie własnego konta wraz z danymi (wyjścia, wyjazdy, obserwowanie, powiadomienia, polubienia, profil, konto logowania)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me text := public.my_username();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  -- wyjścia, których jestem właścicielem (razem z członkami, punktem zbiórki i czatem)
  delete from public.outing_meet where outing_id in (select id from public.outings where owner = uid);
  delete from public.outing_messages where outing_id in (select id from public.outings where owner = uid);
  delete from public.outing_members where outing_id in (select id from public.outings where owner = uid);
  delete from public.outings where owner = uid;
  delete from public.outing_messages where user_id = uid;
  delete from public.outing_members where user_id = uid;
  -- wyjazdy: moje znikają, z cudzych wypisuję się
  delete from public.trip_invites where trip_id in (select id from public.shared_trips where owner = uid);
  delete from public.shared_trips where owner = uid;
  if me is not null and me <> '' then
    perform set_config('app.join', '1', true);
    update public.shared_trips set members = array(select x from unnest(members) x where lower(x) <> lower(me)) where lower(me) = any (select lower(x) from unnest(members) x);
    delete from public.trip_invites where lower(to_name) = lower(me) or lower(from_name) = lower(me);
    delete from public.friend_requests where from_uid = uid or lower(to_name) = lower(me);
  else
    delete from public.friend_requests where from_uid = uid;
  end if;
  delete from public.notifications where user_id = uid;
  delete from public.opinion_likes where author = uid or liker = uid;
  delete from public.hike_opinion_likes where author = uid or liker = uid;
  delete from public.suggestions where user_id = uid;
  delete from public.admins where user_id = uid;
  delete from public.profiles where user_id = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

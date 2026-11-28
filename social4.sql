-- Statystyki dla wszystkich: do średnich ocen, rankingów i opinii wliczają się WSZYSTKIE konta, także prywatne.
-- Konto prywatne jest w opiniach anonimowe („Anonim”); nick widzą tylko osoby, które to konto obserwują.
-- Notatki i komentarze są widoczne niezależnie od ustawienia „Pokazuj moje notatki”.
-- Uruchom raz w Supabase → SQL Editor (po social3.sql). Można uruchamiać ponownie.

create or replace function public.get_community_pies()
returns table(pie text, place_id text, avg_rating numeric, n_rated bigint, n_ate bigint)
language sql stable security definer set search_path to 'public' as $$
  select s.key, kv.key,
         round(avg(nullif((s.value->>'r')::numeric, 0)), 2),
         count(*) filter (where coalesce((s.value->>'r')::numeric, 0) > 0),
         count(*)
  from public.profiles p
  cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
  cross join lateral jsonb_each(coalesce(kv.value->'sz', '{}'::jsonb)) s
  group by s.key, kv.key;
$$;

create or replace function public.get_community_stats(md text)
returns table(place_id text, visited bigint, planned bigint)
language sql stable security definer set search_path to 'public' as $$
  select kv.key,
         count(*) filter (where kv.value->>'s' = 'v'),
         count(*) filter (where kv.value->>'s' = 'p')
  from public.profiles p
  cross join lateral jsonb_each(coalesce(case when md = 's' then p.data->'hvisits' else p.data->'visits' end, '{}'::jsonb)) kv
  where kv.value->>'s' in ('v', 'p')
  group by kv.key;
$$;

create or replace function public.get_hike_ratings()
returns table(place_id text, hike integer, avg_rating numeric, n bigint)
language sql stable security definer set search_path to 'public' as $$
  select kv.key, (h.key)::int, round(avg(h.value::numeric), 2), count(*)
  from public.profiles p
  cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
  cross join lateral jsonb_each_text(coalesce(kv.value->'hr', '{}'::jsonb)) h
  where kv.value->>'s' = 'v'
    and h.value::numeric > 0
  group by kv.key, (h.key)::int;
$$;

create or replace function public.get_place_ratings(md text)
returns table(place_id text, avg_rating numeric, n bigint)
language sql stable security definer set search_path to 'public' as $$
  select kv.key, round(avg((kv.value->>'r')::numeric), 2), count(*)
  from public.profiles p
  cross join lateral jsonb_each(coalesce(case when md = 's' then p.data->'hvisits' else p.data->'visits' end, '{}'::jsonb)) kv
  where kv.value->>'s' = 'v'
    and coalesce((kv.value->>'r')::numeric, 0) > 0
  group by kv.key;
$$;

create or replace function public.get_place_opinions(pid text, md text)
returns table(author uuid, username text, rating integer, note text, likes bigint, liked boolean, last_visit text)
language sql stable security definer set search_path to 'public' as $$
  select p.user_id,
    case when coalesce(p.is_public, true)
           or exists (select 1 from public.friend_requests f where f.status = 'accepted' and lower(f.from_name) = lower(coalesce(public.my_username(), '')) and lower(f.to_name) = lower(coalesce(p.username, '')))
         then nullif(p.username, '') end,
    coalesce((x.e->>'r')::int, 0),
    coalesce(x.e->>'n', ''),
    (select count(*) from public.opinion_likes l where l.author = p.user_id and l.place_id = pid and l.mode = md),
    exists (select 1 from public.opinion_likes l where l.author = p.user_id and l.place_id = pid and l.mode = md and l.liker = auth.uid()),
    coalesce((select max(coalesce(s->>'y', '') || case when coalesce(s->>'m', '') <> '' then '-' || lpad(s->>'m', 2, '0') else '' end) from jsonb_array_elements(coalesce(x.e->'stays', '[]'::jsonb)) s), '')
  from public.profiles p
  cross join lateral (select case when md = 's' then p.data->'hvisits'->pid else p.data->'visits'->pid end as e) x
  where x.e is not null and x.e->>'s' = 'v'
    and (coalesce(x.e->>'n', '') <> '' or coalesce((x.e->>'r')::int, 0) > 0)
  order by 5 desc, (coalesce(x.e->>'n', '') <> '') desc, 3 desc
  limit 200;
$$;

grant execute on function public.get_community_pies() to anon, authenticated;
grant execute on function public.get_community_stats(text) to anon, authenticated;
grant execute on function public.get_hike_ratings() to anon, authenticated;
grant execute on function public.get_place_ratings(text) to anon, authenticated;
grant execute on function public.get_place_opinions(text, text) to anon, authenticated;

-- Opcji „Pokazuj moje notatki” już nie ma: notatki są zawsze widoczne (także w profilach).
update public.profiles set show_notes = true where show_notes is distinct from true;

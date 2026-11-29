-- Mountained: social3 + social4 + social5 w jednym pliku (można puszczać wielokrotnie, nic nie psuje)

-- ===== social3.sql =====
-- Opinie o szlakach (letnie): publiczne oceny i notatki do konkretnych szlaków w danym miejscu + lajki opinii.
-- Profil publiczny: opinia z nickiem. Profil prywatny: opinia jako „Anonim” (nick widoczny tylko dla osób, które go obserwują).
-- Notatki tylko od osób z włączonym „Pokazuj moje notatki w profilu”.
-- Uruchom raz w Supabase → SQL Editor (można uruchamiać ponownie).

create table if not exists public.hike_opinion_likes (
  author uuid not null,
  place_id text not null,
  hike int not null,
  liker uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (author, place_id, hike, liker)
);
alter table public.hike_opinion_likes enable row level security;
drop policy if exists hol_read on public.hike_opinion_likes;
create policy hol_read on public.hike_opinion_likes for select using (true);
drop policy if exists hol_ins on public.hike_opinion_likes;
create policy hol_ins on public.hike_opinion_likes for insert to authenticated with check (liker = auth.uid() and author <> auth.uid());
drop policy if exists hol_del on public.hike_opinion_likes;
create policy hol_del on public.hike_opinion_likes for delete to authenticated using (liker = auth.uid());
grant select on public.hike_opinion_likes to anon, authenticated;
grant insert, delete on public.hike_opinion_likes to authenticated;

drop function if exists public.get_hike_opinions(text);
create function public.get_hike_opinions(pid text) returns table(author uuid, username text, hike int, rating int, note text, likes int, liked boolean)
language sql stable security definer set search_path = public as $$
  select p.user_id as author,
         case when coalesce(p.is_public, true) or exists (select 1 from public.friend_requests f where f.status = 'accepted' and lower(f.from_name) = lower(coalesce(public.my_username(), '')) and lower(f.to_name) = lower(p.username)) then p.username end as username,
         (h.key)::int as hike,
         nullif(p.data -> 'hvisits' -> pid -> 'hr' ->> h.key, '')::int as rating,
         case when coalesce(p.show_notes, false) then nullif(trim(p.data -> 'hvisits' -> pid -> 'hn' ->> h.key), '') end as note,
         (select count(*) from public.hike_opinion_likes l where l.author = p.user_id and l.place_id = pid and l.hike = (h.key)::int)::int as likes,
         exists (select 1 from public.hike_opinion_likes l where l.author = p.user_id and l.place_id = pid and l.hike = (h.key)::int and l.liker = auth.uid()) as liked
  from public.profiles p
  cross join lateral (
    select key from jsonb_object_keys(coalesce(p.data -> 'hvisits' -> pid -> 'hr', '{}'::jsonb)) as key
    union
    select key from jsonb_object_keys(coalesce(p.data -> 'hvisits' -> pid -> 'hn', '{}'::jsonb)) as key
  ) h(key)
  where h.key ~ '^[0-9]+$' and p.user_id is distinct from auth.uid()
$$;
grant execute on function public.get_hike_opinions(text) to anon, authenticated;


-- ===== social4.sql =====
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


-- ===== social5.sql =====
-- Opinie o szlakach (ocena + notatka) są widoczne dla innych tylko wtedy, gdy autor ma ten szlak odhaczony jako "byłem".
-- Wcześniej zwracane były też notatki przy szlakach nieodhaczonych. Uruchom w Supabase (SQL Editor).
drop function if exists public.get_hike_opinions(text);
create function public.get_hike_opinions(pid text) returns table(author uuid, username text, hike int, rating int, note text, likes int, liked boolean)
language sql stable security definer set search_path = public as $$
  select p.user_id as author,
         case when coalesce(p.is_public, true) or exists (select 1 from public.friend_requests f where f.status = 'accepted' and lower(f.from_name) = lower(coalesce(public.my_username(), '')) and lower(f.to_name) = lower(p.username)) then p.username end as username,
         (h.key)::int as hike,
         nullif(p.data -> 'hvisits' -> pid -> 'hr' ->> h.key, '')::int as rating,
         case when coalesce(p.show_notes, false) then nullif(trim(p.data -> 'hvisits' -> pid -> 'hn' ->> h.key), '') end as note,
         (select count(*) from public.hike_opinion_likes l where l.author = p.user_id and l.place_id = pid and l.hike = (h.key)::int)::int as likes,
         exists (select 1 from public.hike_opinion_likes l where l.author = p.user_id and l.place_id = pid and l.hike = (h.key)::int and l.liker = auth.uid()) as liked
  from public.profiles p
  cross join lateral (
    select key from jsonb_object_keys(coalesce(p.data -> 'hvisits' -> pid -> 'done', '{}'::jsonb)) as key
  ) h(key)
  where h.key ~ '^[0-9]+$' and p.user_id is distinct from auth.uid()
$$;
grant execute on function public.get_hike_opinions(text) to anon, authenticated;


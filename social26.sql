-- social26: opinie dla publicznych stron miejsc (/miejsca/), bez autora i nicku.
-- Strona pokazuje je jako „Anonim”; ta funkcja nie wysyła nicku nawet w danych, więc nie da się go podejrzeć.
-- Uruchom w Supabase (SQL Editor). Można uruchamiać wielokrotnie.
create or replace function public.get_public_opinions(pid text) returns table(hike int, rating int, note text, likes int)
language sql stable security definer set search_path = public as $$
  select (h.key)::int as hike,
         nullif(p.data -> 'hvisits' -> pid -> 'hr' ->> h.key, '')::int as rating,
         nullif(trim(p.data -> 'hvisits' -> pid -> 'hn' ->> h.key), '') as note,
         (select count(*) from public.hike_opinion_likes l where l.author = p.user_id and l.place_id = pid and l.hike = (h.key)::int)::int as likes
  from public.profiles p
  cross join lateral (
    select key from jsonb_object_keys(coalesce(p.data -> 'hvisits' -> pid -> 'done', '{}'::jsonb)) as key
  ) h(key)
  where h.key ~ '^[0-9]+$'
$$;
grant execute on function public.get_public_opinions(text) to anon, authenticated;

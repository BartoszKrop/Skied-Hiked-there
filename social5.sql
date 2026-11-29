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

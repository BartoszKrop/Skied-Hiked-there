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

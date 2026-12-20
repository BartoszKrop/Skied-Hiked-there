-- Ranking „najwięcej km jednego dnia”: liczą się WSZYSTKIE konta, także prywatne (jak oceny i pozostałe rankingi), bez nazwisk.
-- Uruchom raz w Supabase → SQL Editor. Można uruchamiać ponownie.
create or replace function public.get_community_km()
returns table(place_id text, km numeric, n bigint)
language sql stable security definer set search_path to 'public' as $$
  with days as (
    select kv.key as pid, p.user_id as uid, (d ->> 'km')::numeric as km
    from public.profiles p
    cross join lateral jsonb_each(coalesce(p.data -> 'visits', '{}'::jsonb)) kv
    cross join lateral jsonb_array_elements(case when jsonb_typeof(kv.value -> 'stays') = 'array' then kv.value -> 'stays' else '[]'::jsonb end) s
    cross join lateral jsonb_array_elements(case when jsonb_typeof(s -> 'dl') = 'array' and jsonb_array_length(s -> 'dl') > 0 then s -> 'dl'
                                                 when (s ->> 'd') = '1' then jsonb_build_array(s) else '[]'::jsonb end) d
    where (d ->> 'km') ~ '^[0-9]+(\.[0-9]+)?$'
  )
  select pid, max(km), count(distinct uid) from days where km > 0 and km < 400 group by pid;
$$;
grant execute on function public.get_community_km() to anon, authenticated;

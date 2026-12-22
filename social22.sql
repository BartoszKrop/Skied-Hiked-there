-- Polecane trasy zjazdowe: ile kont ma trasę w ulubionych (wszystkie konta, także prywatne, bez nazw).
-- Zwraca jeden obiekt {klucz trasy: liczba}, więc nie obcina go limit 1000 wierszy; najwyżej 500 tras z konta.
drop function if exists public.get_run_favs();
create function public.get_run_favs()
returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
  from (
    select f.k, count(*) as n
    from public.profiles p
    cross join lateral (
      select key as k
      from jsonb_object_keys(case when jsonb_typeof(p.data -> 'favr') = 'object' then p.data -> 'favr' else '{}'::jsonb end) as t(key)
      where length(key) < 120
      limit 500
    ) f
    group by f.k
  ) x;
$$;
grant execute on function public.get_run_favs() to anon, authenticated;

-- Polecane trasy zjazdowe: ile kont ma trasę w ulubionych (liczy wszystkie konta, także prywatne, bez nazw)
create or replace function public.get_run_favs()
returns table(k text, n bigint)
language sql stable security definer set search_path to 'public' as $$
  select f.key, count(*)
  from public.profiles p
  cross join lateral jsonb_object_keys(case when jsonb_typeof(p.data -> 'favr') = 'object' then p.data -> 'favr' else '{}'::jsonb end) as f(key)
  where length(f.key) < 120
  group by f.key;
$$;
grant execute on function public.get_run_favs() to anon, authenticated;

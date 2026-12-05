-- social13.sql (v518). Uruchom ręcznie w Supabase -> SQL Editor. Można uruchamiać wielokrotnie.
-- 1) powiadomienia o zmianach we wspólnym wyjeździe mówią, co się zmieniło (wydatki / plan / lista zakupów / komentarze)
create or replace function public.trips_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare me text := coalesce(public.my_username(), '?'); o record; n record; k text; msg text; nm text; m text; mu uuid; what text[] := '{}';
begin
  if new.data is not distinct from old.data then return new; end if;
  select * into o from public._trip_counts(old.data);
  select * into n from public._trip_counts(new.data);
  nm := coalesce(nullif(new.data ->> 'name', ''), 'Wyjazd');
  if (new.data -> 'costs') is distinct from (old.data -> 'costs') or (new.data -> 'settle') is distinct from (old.data -> 'settle') then what := what || 'wydatki'::text; end if;
  if (select coalesce(jsonb_agg(e - 'cm' - 'v'), '[]'::jsonb) from jsonb_array_elements(coalesce(new.data -> 'items', '[]'::jsonb)) e)
       is distinct from (select coalesce(jsonb_agg(e - 'cm' - 'v'), '[]'::jsonb) from jsonb_array_elements(coalesce(old.data -> 'items', '[]'::jsonb)) e)
     or (new.data -> 'dn') is distinct from (old.data -> 'dn') or (new.data -> 'from') is distinct from (old.data -> 'from') or (new.data -> 'to') is distinct from (old.data -> 'to')
  then what := what || 'plan'::text; end if;
  if (new.data -> 'shop') is distinct from (old.data -> 'shop') then what := what || 'lista zakupów'::text; end if;
  if n.comments > o.comments then what := what || 'komentarze'::text; end if;
  if (new.data -> 'closed') is distinct from (old.data -> 'closed') or (new.data -> 'fv') is distinct from (old.data -> 'fv') then what := what || 'zakończenie'::text; end if;
  if cardinality(what) = 0 then what := array['inne']; end if;
  k := case when cardinality(what) > 1 then 'trip_edit' when what[1] = 'wydatki' then 'trip_cost' when what[1] = 'plan' then 'trip_item'
            when what[1] = 'lista zakupów' then 'trip_shop' when what[1] = 'komentarze' then 'trip_comment' else 'trip_edit' end;
  msg := '@' || me || ' zmienił(a) w wyjeździe „' || nm || '”: ' || array_to_string(what, ', ');
  if new.owner <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid) then perform public._notify(new.owner, k, new.id::text, msg); end if;
  foreach m in array coalesce(new.members, '{}') loop
    mu := public._uid_of(m);
    if mu is not null and mu <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid) then perform public._notify(mu, k, new.id::text, msg); end if;
  end loop;
  return new;
end $$;

-- 2) ranking społeczności: najwięcej km jednego dnia w ośrodku (tylko publiczne konta, bez nazwisk)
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
    where p.is_public is not false and (d ->> 'km') ~ '^[0-9]+(\.[0-9]+)?$'
  )
  select pid, max(km), count(distinct uid) from days where km > 0 and km < 400 group by pid;
$$;
grant execute on function public.get_community_km() to anon, authenticated;

-- 3) średnie ocen szczegółowych ośrodka (zima)
create or replace function public.get_place_cat_ratings(pid text)
returns table(cat text, avg_rating numeric, n bigint)
language sql stable security definer set search_path to 'public' as $$
  select c.key, round(avg(c.value::numeric), 2), count(*)
  from public.profiles p
  cross join lateral jsonb_each_text(case when jsonb_typeof(p.data -> 'visits' -> pid -> 'rc') = 'object' then p.data -> 'visits' -> pid -> 'rc' else '{}'::jsonb end) c
  where c.key in ('a', 'n', 'f', 'v', 'c') and c.value ~ '^[1-5]$' and p.data -> 'visits' -> pid ->> 's' = 'v'
  group by c.key;
$$;
grant execute on function public.get_place_cat_ratings(text) to anon, authenticated;

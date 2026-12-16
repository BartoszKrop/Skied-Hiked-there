-- Połączone ośrodki (⋮ → „Połącz z…”): oceny i opinie spod starego id od razu widać przy nowym,
-- bez czekania, aż apka autora przeniesie wizytę. Można uruchamiać wielokrotnie.

create or replace function public.place_root(pid text)
returns text
language sql stable security definer set search_path to 'public' as $$
  with recursive c(id, n) as (
    select pid, 0
    union all
    select e.data->>'merge', c.n + 1
    from c join public.extra_places e on e.id = 'ovr:' || c.id
    where c.n < 9 and e.data->>'hidden' = 'true' and coalesce(e.data->>'merge', '') <> ''
  )
  select id from c order by n desc limit 1;
$$;

create or replace function public.get_place_ratings(md text)
returns table(place_id text, avg_rating numeric, n bigint)
language sql stable security definer set search_path to 'public' as $$
  with merged as (
    select substr(e.id, 5) as src, public.place_root(substr(e.id, 5)) as dst
    from public.extra_places e
    where e.id like 'ovr:%' and e.data->>'hidden' = 'true' and coalesce(e.data->>'merge', '') <> ''
  ),
  own as (
    select distinct on (p.user_id, coalesce(m.dst, kv.key))
      coalesce(m.dst, kv.key) as pid, (kv.value->>'r')::numeric as r
    from public.profiles p
    cross join lateral jsonb_each(coalesce(case when md = 's' then p.data->'hvisits' else p.data->'visits' end, '{}'::jsonb)) kv
    left join merged m on m.src = kv.key
    where kv.value->>'s' = 'v' and coalesce((kv.value->>'r')::numeric, 0) > 0
    order by p.user_id, coalesce(m.dst, kv.key), (m.src is null) desc
  )
  select own.pid, round(avg(own.r), 2), count(*) from own group by own.pid;
$$;

create or replace function public.get_place_opinions(pid text, md text)
returns table(author uuid, username text, rating integer, note text, likes bigint, liked boolean, last_visit text)
language sql stable security definer set search_path to 'public' as $$
  with ids as (
    select pid as id
    union
    select substr(e.id, 5) from public.extra_places e
    where e.id like 'ovr:%' and e.data->>'hidden' = 'true' and coalesce(e.data->>'merge', '') <> ''
      and public.place_root(substr(e.id, 5)) = pid
  ),
  own as (
    select distinct on (p.user_id) p.user_id, p.username, p.is_public, x.e
    from public.profiles p
    cross join ids
    cross join lateral (select case when md = 's' then p.data->'hvisits'->ids.id else p.data->'visits'->ids.id end as e) x
    where x.e is not null and x.e->>'s' = 'v'
      and (coalesce(x.e->>'n', '') <> '' or coalesce((x.e->>'r')::int, 0) > 0)
    order by p.user_id, (ids.id = pid) desc
  )
  select o.user_id,
    case when coalesce(o.is_public, true)
           or exists (select 1 from public.friend_requests f where f.status = 'accepted' and lower(f.from_name) = lower(coalesce(public.my_username(), '')) and lower(f.to_name) = lower(coalesce(o.username, '')))
         then nullif(o.username, '') end,
    coalesce((o.e->>'r')::int, 0),
    coalesce(o.e->>'n', ''),
    (select count(distinct l.liker) from public.opinion_likes l where l.author = o.user_id and l.mode = md and l.place_id in (select id from ids)),
    exists (select 1 from public.opinion_likes l where l.author = o.user_id and l.mode = md and l.liker = auth.uid() and l.place_id in (select id from ids)),
    coalesce((select max(coalesce(s->>'y', '') || case when coalesce(s->>'m', '') <> '' then '-' || lpad(s->>'m', 2, '0') else '' end) from jsonb_array_elements(coalesce(o.e->'stays', '[]'::jsonb)) s), '')
  from own o
  order by 5 desc, (coalesce(o.e->>'n', '') <> '') desc, 3 desc
  limit 200;
$$;

grant execute on function public.get_place_ratings(text) to anon, authenticated;
grant execute on function public.get_place_opinions(text, text) to anon, authenticated;

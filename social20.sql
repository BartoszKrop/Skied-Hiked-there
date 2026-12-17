-- social20: liczba komentarzy (opinii z tekstem) na miejsce, do sortowania listy. Można uruchamiać wielokrotnie.
create or replace function public.get_place_comment_counts(md text)
returns table(place_id text, n bigint)
language sql stable security definer set search_path to 'public' as $$
  with merged as (
    select substr(e.id, 5) as src, public.place_root(substr(e.id, 5)) as dst
    from public.extra_places e
    where e.id like 'ovr:%' and e.data->>'hidden' = 'true' and coalesce(e.data->>'merge', '') <> ''
  ),
  own as (
    select coalesce(m.dst, kv.key) as pid, kv.value as e
    from public.profiles p
    cross join lateral jsonb_each(coalesce(case when md = 's' then p.data->'hvisits' else p.data->'visits' end, '{}'::jsonb)) kv
    left join merged m on m.src = kv.key
  )
  select c.pid, count(*)
  from (
    select pid from own where e->>'s' = 'v' and btrim(coalesce(e->>'n', '')) <> ''
    union all
    -- tryb letni: także notatki przy szlakach
    select o.pid from own o
    cross join lateral jsonb_each_text(coalesce(o.e->'hn', '{}'::jsonb)) h
    where md = 's' and btrim(h.value) <> ''
  ) c
  group by c.pid;
$$;
revoke execute on function public.get_place_comment_counts(text) from public;
grant execute on function public.get_place_comment_counts(text) to anon, authenticated;

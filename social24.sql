-- Podgląd wyjazdu z linku zaproszenia, także bez konta: nazwa, daty, cele z bazy na dni i nicki.
-- Celowo bez kosztów, zakupów, notatek, propozycji bez dnia i wpisów własnych (mogą zawierać adres noclegu).
-- Działa tylko z poprawnym kodem z linku; nic nie zapisuje. Bezpieczne do ponownego uruchomienia.
create or replace function public.trip_preview(tid uuid, tok text)
returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'name', t.data ->> 'name',
    'from', t.data ->> 'from',
    'to', t.data ->> 'to',
    'mode', t.data ->> 'mode',
    'base', t.data ->> 'base',
    'owner', t.owner_name,
    'members', to_jsonb(coalesce(t.members, '{}'::text[])),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('p', i ->> 'p', 'n', i ->> 'n', 'day', i -> 'day') order by k)
      from (
        select i, k from jsonb_array_elements(case when jsonb_typeof(t.data -> 'items') = 'array' then t.data -> 'items' else '[]'::jsonb end) with ordinality x(i, k)
        where coalesce(i ->> 'p', '') <> ''
          and not coalesce(i ? 'custom' and i -> 'custom' not in ('0'::jsonb, 'false'::jsonb, 'null'::jsonb), false)
          and jsonb_typeof(i -> 'day') = 'number' and (i ->> 'day')::numeric > 0
        limit 80
      ) q), '[]'::jsonb)
  )
  from public.shared_trips t
  where t.id = tid and t.invite = tok and length(tok) >= 8
$$;
revoke all on function public.trip_preview(uuid, text) from public;
grant execute on function public.trip_preview(uuid, text) to anon, authenticated;

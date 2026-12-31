-- social30: innym pokazujemy notatki tylko z miejsc, w których się było, i z odhaczonych szlaków. Idempotentne.
-- Własny profil widzi wszystko jak dotąd.
create or replace function public._seen_notes(src jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(t.k,
    case when jsonb_typeof(t.e) <> 'object' then t.e
         else (case when t.e ->> 's' = 'v' then t.e - 'hn' else t.e - 'n' - 'hn' end)
              || case when jsonb_typeof(t.e -> 'hn') = 'object' then jsonb_build_object('hn',
                   coalesce((select jsonb_object_agg(h.key, h.value) from jsonb_each(t.e -> 'hn') h
                             where coalesce((t.e -> 'done') ? h.key, false)), '{}'::jsonb))
                 else '{}'::jsonb end
    end), '{}'::jsonb)
  from jsonb_each(coalesce(src, '{}'::jsonb)) as t(k, e)
$$;

create or replace function public.get_public_profile(uname text)
returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare p record; v jsonb; h jsonb;
begin
  select * into p from public.profiles where lower(username) = lower(uname) and is_public;
  if not found then return null; end if;
  v := public._seen_notes(p.data -> 'visits');
  h := public._seen_notes(p.data -> 'hvisits');
  if not p.show_notes then
    v := coalesce((select jsonb_object_agg(k, e - 'n' - 'hn') from jsonb_each(v) as t(k, e)), '{}'::jsonb);
    h := coalesce((select jsonb_object_agg(k, e - 'n' - 'hn') from jsonb_each(h) as t(k, e)), '{}'::jsonb);
  end if;
  return jsonb_build_object('username', p.username, 'visits', v, 'hvisits', h);
end $$;

create or replace function public.get_friend_profile(uname text)
returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare me text := public.my_username(); p public.profiles; mine boolean;
begin
  select * into p from public.profiles where lower(username) = lower(trim(uname)) limit 1;
  if not found then return null; end if;
  mine := me is not null and lower(me) = lower(p.username);
  if me is not null and (mine or public._follows(me, p.username)) then
    return jsonb_build_object('username', p.username,
      'visits', case when mine then coalesce(p.data -> 'visits', '{}'::jsonb) else public._seen_notes(p.data -> 'visits') end,
      'hvisits', case when mine then coalesce(p.data -> 'hvisits', '{}'::jsonb) else public._seen_notes(p.data -> 'hvisits') end,
      'favr', case when jsonb_typeof(p.data -> 'favr') = 'object' then p.data -> 'favr' else '{}'::jsonb end);
  end if;
  if coalesce(p.is_public, true) then return public.get_public_profile(p.username); end if;
  return null;
end $$;

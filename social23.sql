-- „Kto tu był”: znajomy (zaakceptowana obserwacja) widzi też ulubione trasy zjazdowe (favr).
-- Obcy, także przy koncie publicznym, ich nie dostają. Bezpieczne do ponownego uruchomienia.
create or replace function public.get_friend_profile(uname text)
returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare me text := public.my_username(); p public.profiles;
begin
  select * into p from public.profiles where lower(username) = lower(trim(uname)) limit 1;
  if not found then return null; end if;
  if me is not null and (lower(me) = lower(p.username) or public._follows(me, p.username)) then
    return jsonb_build_object('username', p.username, 'visits', coalesce(p.data -> 'visits', '{}'::jsonb), 'hvisits', coalesce(p.data -> 'hvisits', '{}'::jsonb),
      'favr', case when jsonb_typeof(p.data -> 'favr') = 'object' then p.data -> 'favr' else '{}'::jsonb end);
  end if;
  if coalesce(p.is_public, true) then return public.get_public_profile(p.username); end if;
  return null;
end $$;

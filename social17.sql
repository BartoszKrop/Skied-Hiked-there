-- „Możesz znać”: propozycje osób tylko po realnych powiązaniach. Po social7.sql. Idempotentny.
-- wspólny wyjazd, wspólne wyjście albo obserwuje je ktoś, kogo obserwuję.
-- Konta obserwujące ponad 150 osób nie liczą się jako „wspólny znajomy” (inaczej polecałyby obcych).
create or replace function public.suggest_friends()
returns table (username text, is_public boolean, via text[], trip boolean, outing boolean)
language sql stable security definer set search_path = public as $$
  with me as (select lower(public.my_username()) as n),
  fol as (
    select lower(f.to_name) as n from friend_requests f, me
    where f.status = 'accepted' and lower(f.from_name) = me.n
  ),
  fof as (
    select lower(f.to_name) as n, array_agg(distinct fol.n) as via
    from fol join friend_requests f on lower(f.from_name) = fol.n and f.status = 'accepted'
    where (select count(*) from friend_requests x where x.status = 'accepted' and lower(x.from_name) = fol.n) <= 150
    group by 1
  ),
  trips as (
    select array(select lower(m) from unnest(t.members || t.owner_name) m) as ppl from shared_trips t
  ),
  tr as (
    select distinct p as n from trips, me, unnest(trips.ppl) p where me.n = any(trips.ppl)
  ),
  ou as (
    select distinct lower(b.username) as n
    from outing_members a join outing_members b on b.outing_id = a.outing_id
    where a.user_id = auth.uid() and a.status = 'joined' and b.status = 'joined'
  )
  select p.username, coalesce(p.is_public, true), coalesce(fof.via, '{}'), tr.n is not null, ou.n is not null
  from profiles p
  cross join me
  left join fof on fof.n = lower(p.username)
  left join tr on tr.n = lower(p.username)
  left join ou on ou.n = lower(p.username)
  where me.n is not null and lower(p.username) <> me.n
    and (fof.n is not null or tr.n is not null or ou.n is not null)
    -- już obserwowani, zaproszeni (także odrzuceni) i czekający na moją odpowiedź odpadają
    and not exists (select 1 from friend_requests f where lower(f.from_name) = me.n and lower(f.to_name) = lower(p.username))
    and not exists (select 1 from friend_requests f where f.status = 'pending' and lower(f.from_name) = lower(p.username) and lower(f.to_name) = me.n)
  order by (tr.n is not null) desc, (ou.n is not null) desc, cardinality(coalesce(fof.via, '{}')) desc, lower(p.username)
  limit 8
$$;
revoke all on function public.suggest_friends() from public, anon;
grant execute on function public.suggest_friends() to authenticated;

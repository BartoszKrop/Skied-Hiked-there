-- Pełna struktura bazy Mountained (bez danych), zrzut z Supabase 16.12.2026 przez tools/dump-schema.sql.
-- Odtworzenie: w NOWYM projekcie Supabase → SQL Editor → uruchom cały plik (bez włączania RLS z okienka, plik robi to sam).
-- Nie uruchamiać na działającej bazie. Odśwież po większych zmianach (nowy social*.sql).

set check_function_bodies = off;

create table if not exists public.admins (
  user_id uuid not null
);

create table if not exists public.extra_places (
  id text not null,
  mode text not null,
  data jsonb not null,
  created_at timestamp with time zone not null
);

create table if not exists public.friend_requests (
  id uuid not null,
  from_uid uuid not null,
  from_name text not null,
  to_name text not null,
  status text not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null
);

create table if not exists public.hike_opinion_likes (
  author uuid not null,
  place_id text not null,
  hike integer not null,
  liker uuid not null,
  created_at timestamp with time zone not null
);

create table if not exists public.import_places (
  id text not null,
  user_id uuid not null,
  data jsonb not null,
  rejected boolean not null,
  created_at timestamp with time zone not null,
  merge_into text
);

create table if not exists public.notifications (
  id uuid not null,
  user_id uuid not null,
  kind text not null,
  ref text,
  text text not null,
  read boolean not null,
  created_at timestamp with time zone not null
);

create table if not exists public.opinion_likes (
  author uuid not null,
  place_id text not null,
  mode text not null,
  liker uuid not null,
  created_at timestamp with time zone not null
);

create table if not exists public.outing_meet (
  outing_id uuid not null,
  meet text not null
);

create table if not exists public.outing_members (
  outing_id uuid not null,
  user_id uuid not null,
  username text not null,
  status text not null,
  msg text not null,
  created_at timestamp with time zone not null
);

create table if not exists public.outing_messages (
  id uuid not null,
  outing_id uuid not null,
  user_id uuid not null,
  username text not null,
  txt text not null,
  created_at timestamp with time zone not null
);

create table if not exists public.outings (
  id uuid not null,
  owner uuid not null,
  owner_name text not null,
  place_id text not null,
  mode text not null,
  day date not null,
  descr text not null,
  lim integer not null,
  join_mode text not null,
  trip_id text,
  trip_day text,
  created_at timestamp with time zone not null,
  hike text
);

create table if not exists public.profiles (
  user_id uuid not null,
  data jsonb not null,
  updated_at timestamp with time zone not null,
  username text,
  is_public boolean not null,
  show_notes boolean not null
);

create table if not exists public.shared_trips (
  id uuid not null,
  owner uuid not null,
  owner_name text,
  members text[] not null,
  data jsonb not null,
  invite text not null,
  updated_at timestamp with time zone not null
);

create table if not exists public.signup_src (
  user_id uuid not null,
  src text not null,
  created_at timestamp with time zone not null
);

create table if not exists public.suggestions (
  id bigint generated always as identity not null,
  user_id uuid not null,
  username text,
  mode text,
  name text not null,
  country text,
  note text,
  created_at timestamp with time zone not null
);

create table if not exists public.trip_invites (
  id uuid not null,
  trip_id uuid not null,
  trip_name text not null,
  from_name text not null,
  to_name text not null,
  status text not null,
  created_at timestamp with time zone not null
);

CREATE OR REPLACE FUNCTION public._follows(a text, b text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.friend_requests where status = 'accepted' and lower(from_name) = lower(a) and lower(to_name) = lower(b))
$function$
;

CREATE OR REPLACE FUNCTION public._is_friend(a text, b text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.friend_requests where status = 'accepted'
    and ((lower(from_name) = lower(a) and lower(to_name) = lower(b)) or (lower(from_name) = lower(b) and lower(to_name) = lower(a))))
$function$
;

CREATE OR REPLACE FUNCTION public._notify(uid uuid, k text, r text, t text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare nid uuid;
begin
  if uid is null then return; end if;
  select id into nid from public.notifications where user_id = uid and kind = k and ref is not distinct from r and not read order by created_at desc limit 1;
  if nid is not null then update public.notifications set text = t, created_at = now() where id = nid;
  else insert into public.notifications (user_id, kind, ref, text) values (uid, k, r, t); end if;
end $function$
;

CREATE OR REPLACE FUNCTION public._trip_counts(d jsonb, OUT items integer, OUT comments integer, OUT costs integer)
 RETURNS record
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(jsonb_array_length(d -> 'items'), 0),
         coalesce((select sum(coalesce(jsonb_array_length(e -> 'cm'), 0))::int from jsonb_array_elements(coalesce(d -> 'items', '[]'::jsonb)) e), 0),
         coalesce(jsonb_array_length(d -> 'costs'), 0)
$function$
;

CREATE OR REPLACE FUNCTION public._uid_of(uname text)
 RETURNS uuid
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select user_id from public.profiles where lower(username) = lower(uname) limit 1
$function$
;

CREATE OR REPLACE FUNCTION public.admin_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare r jsonb;
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'not admin';
  end if;
  select jsonb_build_object(
    'users',  (select count(*) from auth.users),
    'new7',   (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'new30',  (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'act1',   (select count(*) from public.profiles where updated_at > now() - interval '1 day'),
    'act7',   (select count(*) from public.profiles where updated_at > now() - interval '7 days'),
    'act30',  (select count(*) from public.profiles where updated_at > now() - interval '30 days'),
    'pub',    (select count(*) from public.profiles where is_public),
    'priv',   (select count(*) from public.profiles where not is_public),
    'days',   (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'n', n) order by d), '[]'::jsonb) from (
                 select (created_at at time zone 'Europe/Warsaw')::date d, count(*) n
                 from auth.users where created_at > now() - interval '14 days' group by 1) x),
    'src',    (select coalesce(jsonb_agg(jsonb_build_object('s', src, 'n', n) order by n desc), '[]'::jsonb) from (
                 select src, count(*) n from public.signup_src group by src order by 2 desc limit 15) y),
    'srcnone',(select count(*) from auth.users u where not exists (select 1 from public.signup_src s where s.user_id = u.id))
  ) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.cancel_trip_invite(iid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from public.trip_invites where id = iid and lower(from_name) = lower(coalesce(public.my_username(), ''));
end $function$
;

CREATE OR REPLACE FUNCTION public.create_outing(pid text, pmode text, pday date, pdescr text, plim integer, pjoin text, pmeet text, ptrip text DEFAULT NULL::text, ptday text DEFAULT NULL::text, phike text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); oid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if me is null or me = '' then raise exception 'set username first'; end if;
  if pday < current_date then raise exception 'date in past'; end if;
  if pmode = 's' and coalesce(trim(phike), '') = '' then raise exception 'trail required'; end if;
  insert into public.outings(owner, owner_name, place_id, hike, mode, day, descr, lim, join_mode, trip_id, trip_day)
    values (auth.uid(), me, pid, nullif(left(trim(coalesce(phike, '')), 200), ''), pmode, pday, left(coalesce(pdescr, ''), 300), greatest(2, least(50, coalesce(plim, 6))), pjoin, ptrip, ptday)
    returning id into oid;
  insert into public.outing_members(outing_id, user_id, username, status) values (oid, auth.uid(), me, 'joined');
  insert into public.outing_meet(outing_id, meet) values (oid, left(coalesce(pmeet, ''), 200));
  if ptrip is not null then
    -- wyjście z wyjazdu: tylko właściciel wyjazdu; osoby z wyjazdu są w wyjściu automatycznie
    if not exists (select 1 from public.shared_trips s where s.id::text = ptrip and s.owner = auth.uid()) then raise exception 'only owner invites'; end if;
    insert into public.outing_members(outing_id, user_id, username, status)
      select oid, p.user_id, p.username, 'joined'
      from public.shared_trips s
      cross join lateral jsonb_array_elements_text(to_jsonb(s.members)) mn(name)
      join public.profiles p on lower(p.username) = lower(mn.name)
      where s.id::text = ptrip and p.user_id <> auth.uid()
      on conflict do nothing;
    update public.outings set lim = greatest(lim, (select count(*) from public.outing_members where outing_id = oid)::int) where id = oid;
  end if;
  return oid;
end $function$
;

CREATE OR REPLACE FUNCTION public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); me text := public.my_username();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  -- wyjścia, których jestem właścicielem (razem z członkami, punktem zbiórki i czatem)
  delete from public.outing_meet where outing_id in (select id from public.outings where owner = uid);
  delete from public.outing_messages where outing_id in (select id from public.outings where owner = uid);
  delete from public.outing_members where outing_id in (select id from public.outings where owner = uid);
  delete from public.outings where owner = uid;
  delete from public.outing_messages where user_id = uid;
  delete from public.outing_members where user_id = uid;
  -- wyjazdy: moje znikają, z cudzych wypisuję się
  delete from public.trip_invites where trip_id in (select id from public.shared_trips where owner = uid);
  delete from public.shared_trips where owner = uid;
  if me is not null and me <> '' then
    perform set_config('app.join', '1', true);
    update public.shared_trips set members = array(select x from unnest(members) x where lower(x) <> lower(me)) where lower(me) = any (select lower(x) from unnest(members) x);
    delete from public.trip_invites where lower(to_name) = lower(me) or lower(from_name) = lower(me);
    delete from public.friend_requests where from_uid = uid or lower(to_name) = lower(me);
  else
    delete from public.friend_requests where from_uid = uid;
  end if;
  delete from public.notifications where user_id = uid;
  delete from public.opinion_likes where author = uid or liker = uid;
  delete from public.hike_opinion_likes where author = uid or liker = uid;
  delete from public.suggestions where user_id = uid;
  delete from public.admins where user_id = uid;
  delete from public.profiles where user_id = uid;
  delete from auth.users where id = uid;
end $function$
;

CREATE OR REPLACE FUNCTION public.delete_outing(oid uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  delete from public.outings where id = oid and owner = auth.uid()
$function$
;

CREATE OR REPLACE FUNCTION public.find_users(q text)
 RETURNS TABLE(username text, is_public boolean)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p.username, coalesce(p.is_public, true) from public.profiles p
  where length(trim(q)) >= 2 and p.username is not null and p.username <> ''
    and lower(p.username) like lower(trim(q)) || '%' and lower(p.username) <> lower(coalesce(public.my_username(), ''))
  order by p.username limit 10
$function$
;

CREATE OR REPLACE FUNCTION public.get_community_km()
 RETURNS TABLE(place_id text, km numeric, n bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_community_pies()
 RETURNS TABLE(pie text, place_id text, avg_rating numeric, n_rated bigint, n_ate bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select s.key, kv.key,
         round(avg(nullif((s.value->>'r')::numeric, 0)), 2),
         count(*) filter (where coalesce((s.value->>'r')::numeric, 0) > 0),
         count(*)
  from public.profiles p
  cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
  cross join lateral jsonb_each(coalesce(kv.value->'sz', '{}'::jsonb)) s
  group by s.key, kv.key;
$function$
;

CREATE OR REPLACE FUNCTION public.get_community_stats(md text)
 RETURNS TABLE(place_id text, visited bigint, planned bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select kv.key,
         count(*) filter (where kv.value->>'s' = 'v'),
         count(*) filter (where kv.value->>'s' = 'p')
  from public.profiles p
  cross join lateral jsonb_each(coalesce(case when md = 's' then p.data->'hvisits' else p.data->'visits' end, '{}'::jsonb)) kv
  where kv.value->>'s' in ('v', 'p')
  group by kv.key;
$function$
;

CREATE OR REPLACE FUNCTION public.get_follow_counts(uname text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); p public.profiles;
begin
  select * into p from public.profiles where lower(username) = lower(trim(uname)) limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'username', p.username,
    'is_public', coalesce(p.is_public, true),
    'followers', (select count(*) from public.friend_requests where status = 'accepted' and lower(to_name) = lower(p.username)),
    'following', (select count(*) from public.friend_requests where status = 'accepted' and lower(from_name) = lower(p.username)),
    'i_follow', coalesce(me is not null and public._follows(me, p.username), false),
    'follows_me', coalesce(me is not null and public._follows(p.username, me), false)
  );
end $function$
;

CREATE OR REPLACE FUNCTION public.get_follow_list(uname text, kind text)
 RETURNS text[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); p public.profiles; res text[];
begin
  select * into p from public.profiles where lower(username) = lower(trim(uname)) limit 1;
  if not found then return null; end if;
  if not (coalesce(p.is_public, true) or (me is not null and (lower(me) = lower(p.username) or public._follows(me, p.username)))) then return null; end if;
  if kind = 'followers' then
    select coalesce(array_agg(lower(from_name) order by lower(from_name)), '{}') into res
      from (select from_name from public.friend_requests where status = 'accepted' and lower(to_name) = lower(p.username) limit 300) t;
  else
    select coalesce(array_agg(lower(to_name) order by lower(to_name)), '{}') into res
      from (select to_name from public.friend_requests where status = 'accepted' and lower(from_name) = lower(p.username) limit 300) t;
  end if;
  return res;
end $function$
;

CREATE OR REPLACE FUNCTION public.get_friend_profile(uname text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); p public.profiles;
begin
  select * into p from public.profiles where lower(username) = lower(trim(uname)) limit 1;
  if not found then return null; end if;
  if me is not null and (lower(me) = lower(p.username) or public._follows(me, p.username)) then
    return jsonb_build_object('username', p.username, 'visits', coalesce(p.data -> 'visits', '{}'::jsonb), 'hvisits', coalesce(p.data -> 'hvisits', '{}'::jsonb));
  end if;
  if coalesce(p.is_public, true) then return public.get_public_profile(p.username); end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.get_friend_profiles(have jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare r record; d jsonb; h text; res jsonb := '{}'::jsonb;
begin
  for r in select key, value from jsonb_each_text(have) limit 500 loop
    d := public.get_friend_profile(r.key);
    if d is null then continue; end if;
    h := md5(d::text);
    res := res || jsonb_build_object(r.key,
      case when h = r.value then jsonb_build_object('h', h) else jsonb_build_object('h', h, 'd', d) end);
  end loop;
  return res;
end $function$
;

CREATE OR REPLACE FUNCTION public.get_hike_opinions(pid text)
 RETURNS TABLE(author uuid, username text, hike integer, rating integer, note text, likes integer, liked boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p.user_id as author,
         case when coalesce(p.is_public, true) or exists (select 1 from public.friend_requests f where f.status = 'accepted' and lower(f.from_name) = lower(coalesce(public.my_username(), '')) and lower(f.to_name) = lower(p.username)) then p.username end as username,
         (h.key)::int as hike,
         nullif(p.data -> 'hvisits' -> pid -> 'hr' ->> h.key, '')::int as rating,
         nullif(trim(p.data -> 'hvisits' -> pid -> 'hn' ->> h.key), '') as note,
         (select count(*) from public.hike_opinion_likes l where l.author = p.user_id and l.place_id = pid and l.hike = (h.key)::int)::int as likes,
         exists (select 1 from public.hike_opinion_likes l where l.author = p.user_id and l.place_id = pid and l.hike = (h.key)::int and l.liker = auth.uid()) as liked
  from public.profiles p
  cross join lateral (
    select key from jsonb_object_keys(coalesce(p.data -> 'hvisits' -> pid -> 'done', '{}'::jsonb)) as key
  ) h(key)
  where h.key ~ '^[0-9]+$' and p.user_id is distinct from auth.uid()
$function$
;

CREATE OR REPLACE FUNCTION public.get_hike_ratings()
 RETURNS TABLE(place_id text, hike integer, avg_rating numeric, n bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select kv.key, (h.key)::int, round(avg(h.value::numeric), 2), count(*)
  from public.profiles p
  cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
  cross join lateral jsonb_each_text(coalesce(kv.value->'hr', '{}'::jsonb)) h
  where kv.value->>'s' = 'v'
    and h.value::numeric > 0
  group by kv.key, (h.key)::int;
$function$
;

CREATE OR REPLACE FUNCTION public.get_hike_stats()
 RETURNS TABLE(place_id text, hike integer, visited bigint, planned bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with t as (
    select kv.key as pid, (d.key)::int as hk, 'v'::text as st
    from public.profiles p
    cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
    cross join lateral jsonb_each(coalesce(kv.value->'done', '{}'::jsonb)) d
    where kv.value->>'s' = 'v' and d.value::text not in ('false', '0', 'null', '""')
    union all
    select kv.key, (h.key)::int, 'p'
    from public.profiles p
    cross join lateral jsonb_each(coalesce(p.data->'hvisits', '{}'::jsonb)) kv
    cross join lateral jsonb_each(coalesce(kv.value->'hp', '{}'::jsonb)) h
    where kv.value->>'s' in ('v', 'p') and h.value::text not in ('false', '0', 'null', '""')
      and coalesce(kv.value->'done'->h.key, 'null'::jsonb)::text in ('null', 'false', '0')
  )
  select pid, hk, count(*) filter (where st = 'v'), count(*) filter (where st = 'p')
  from t group by pid, hk;
$function$
;

CREATE OR REPLACE FUNCTION public.get_place_cat_ratings(pid text)
 RETURNS TABLE(cat text, avg_rating numeric, n bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select c.key, round(avg(c.value::numeric), 2), count(*)
  from public.profiles p
  cross join lateral jsonb_each_text(case when jsonb_typeof(p.data -> 'visits' -> pid -> 'rc') = 'object' then p.data -> 'visits' -> pid -> 'rc' else '{}'::jsonb end) c
  where c.key in ('a', 'n', 'f', 'v', 'c') and c.value ~ '^[1-5]$' and p.data -> 'visits' -> pid ->> 's' = 'v'
  group by c.key;
$function$
;

CREATE OR REPLACE FUNCTION public.get_place_opinions(pid text, md text)
 RETURNS TABLE(author uuid, username text, rating integer, note text, likes bigint, liked boolean, last_visit text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_place_ratings(md text)
 RETURNS TABLE(place_id text, avg_rating numeric, n bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_public_profile(uname text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p record; v jsonb; h jsonb;
begin
  select * into p from public.profiles where lower(username) = lower(uname) and is_public;
  if not found then return null; end if;
  v := coalesce(p.data->'visits', '{}'::jsonb);
  h := coalesce(p.data->'hvisits', '{}'::jsonb);
  if not p.show_notes then
    v := coalesce((select jsonb_object_agg(k, e - 'n' - 'hn') from jsonb_each(v) as t(k, e)), '{}'::jsonb);
    h := coalesce((select jsonb_object_agg(k, e - 'n' - 'hn') from jsonb_each(h) as t(k, e)), '{}'::jsonb);
  end if;
  return jsonb_build_object('username', p.username, 'visits', v, 'hvisits', h);
end $function$
;

CREATE OR REPLACE FUNCTION public.import_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select exists (select 1 from admins where user_id = auth.uid()) $function$
;

CREATE OR REPLACE FUNCTION public.import_place(pname text, pcc text, plat double precision, plon double precision)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  nm text := left(btrim(regexp_replace(replace(coalesce(pname, ''), '''', '’'), '[<>"&\\`]', '', 'g')), 60);
  cc text := upper(coalesce(pcc, ''));
  la numeric := round(plat::numeric, 2);  -- ok. 1 km, żeby nie zdradzać miejsca noclegu
  lo numeric := round(plon::numeric, 2);
  hit record;
  pid text;
  d jsonb;
begin
  if uid is null then raise exception 'zaloguj się'; end if;
  if length(nm) < 2 or cc !~ '^[A-Z]{2}$' or la is null or lo is null or abs(la) > 85 or abs(lo) > 180 then
    raise exception 'błędne dane';
  end if;
  select i.id, i.data into hit from import_places i
   where i.user_id = uid and lower(i.data->>'n') = lower(nm)
     and abs((i.data->>'y')::numeric - la) < 0.05 and abs((i.data->>'x')::numeric - lo) < 0.07
   limit 1;
  if found then return jsonb_build_object('id', hit.id, 'mode', 'w', 'data', hit.data); end if;
  if (select count(*) from import_places where user_id = uid) >= 40 then raise exception 'limit nowych miejsc'; end if;
  pid := 'x-w-imp-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  d := jsonb_build_object('n', nm, 'c', cc, 'r', '', 'x', lo, 'y', la, 'k', 0, 'e', 0, 'w', '');
  insert into import_places (id, user_id, data) values (pid, uid, d);
  return jsonb_build_object('id', pid, 'mode', 'w', 'data', d);
end $function$
;

CREATE OR REPLACE FUNCTION public.import_place_merged(pid text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ delete from import_places where id = pid and user_id = auth.uid() and merge_into is not null $function$
;

CREATE OR REPLACE FUNCTION public.invite_to_trip(tid uuid, uname text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); u text := lower(trim(uname)); t public.shared_trips; tgt uuid := public._uid_of(u); iid uuid; nm text;
begin
  select * into t from public.shared_trips where id = tid and owner = auth.uid();
  if not found then raise exception 'only owner invites'; end if;
  if tgt is null then raise exception 'user not found'; end if;
  if u = lower(coalesce(me, '')) or tgt = t.owner then raise exception 'that is you'; end if;
  if u = any (select lower(x) from unnest(t.members) x) then raise exception 'already member'; end if;
  nm := coalesce(nullif(t.data ->> 'name', ''), 'Wyjazd');
  insert into public.trip_invites (trip_id, trip_name, from_name, to_name, status) values (tid, nm, lower(me), u, 'pending')
    on conflict (trip_id, to_name) do update set status = 'pending', trip_name = excluded.trip_name, created_at = now()
    returning id into iid;
  perform public._notify(tgt, 'trip_inv', iid::text, '@' || me || ' zaprasza Cię do wyjazdu „' || nm || '”');
end $function$
;

CREATE OR REPLACE FUNCTION public.is_outing_member(oid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.outing_members m where m.outing_id = oid and m.user_id = auth.uid() and m.status = 'joined')
$function$
;

CREATE OR REPLACE FUNCTION public.is_outing_owner(oid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.outings o where o.id = oid and o.owner = auth.uid())
$function$
;

CREATE OR REPLACE FUNCTION public.join_outing(oid uuid, pmsg text DEFAULT ''::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare o public.outings; me text := public.my_username(); n int; st text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if me is null or me = '' then raise exception 'set username first'; end if;
  select * into o from public.outings where id = oid and day >= current_date;
  if not found then raise exception 'no such outing'; end if;
  if exists (select 1 from public.outing_members where outing_id = oid and user_id = auth.uid()) then raise exception 'already member'; end if;
  select count(*) into n from public.outing_members where outing_id = oid and status = 'joined';
  if o.join_mode = 'open' then
    if n >= o.lim then raise exception 'outing full'; end if;
    st := 'joined';
  else st := 'requested'; end if;
  insert into public.outing_members(outing_id, user_id, username, status, msg) values (oid, auth.uid(), me, st, left(coalesce(pmsg, ''), 200));
  if st = 'requested' then
    insert into public.notifications(user_id, kind, ref, text)
      values (o.owner, 'outing_req', oid::text, '@' || me || ' prosi o dołączenie do Twojego wyjścia „' || to_char(o.day, 'DD.MM') || '”');
  else
    insert into public.notifications(user_id, kind, ref, text)
      values (o.owner, 'outing_join', oid::text, '@' || me || ' dołączył(a) do Twojego wyjścia „' || to_char(o.day, 'DD.MM') || '”');
  end if;
  return st;
end $function$
;

CREATE OR REPLACE FUNCTION public.join_trip(tid uuid, tok text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username();
begin
  if me is null or me = '' then raise exception 'set username first'; end if;
  perform set_config('app.join', '1', true);
  update public.shared_trips set members = case when me = any(members) or owner = auth.uid() then members else array_append(members, me) end where id = tid and invite = tok;
  if not found then raise exception 'bad invite'; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.leave_outing(oid uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  delete from public.outing_members m using public.outings o
   where m.outing_id = oid and m.user_id = auth.uid() and o.id = oid and o.owner <> auth.uid()
$function$
;

CREATE OR REPLACE FUNCTION public.list_outings(pmode text)
 RETURNS TABLE(id uuid, owner_name text, place_id text, hike text, day date, descr text, lim integer, join_mode text, trip_id text, cnt integer, my_status text, mine boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
begin
  delete from public.outings x where x.day < current_date;
  return query
    select o.id, o.owner_name, o.place_id, o.hike, o.day, o.descr, o.lim, o.join_mode, o.trip_id,
           (select count(*) from public.outing_members m where m.outing_id = o.id and m.status = 'joined')::int,
           (select m.status from public.outing_members m where m.outing_id = o.id and m.user_id = auth.uid()),
           o.owner = auth.uid()
    from public.outings o
    where o.mode = pmode and o.day >= current_date
    order by o.day, o.created_at;
end $function$
;

CREATE OR REPLACE FUNCTION public.merge_import_place(pid text, target text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from admins where user_id = auth.uid()) then raise exception 'tylko admin'; end if;
  if coalesce(target, '') = '' or target = pid then raise exception 'błędny ośrodek'; end if;
  update import_places set merge_into = target where id = pid;
end $function$
;

CREATE OR REPLACE FUNCTION public.my_username()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select lower(username) from public.profiles where user_id = auth.uid() $function$
;

CREATE OR REPLACE FUNCTION public.nick_free(q text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select not exists (select 1 from public.profiles where lower(username) = lower(trim(q)))
$function$
;

CREATE OR REPLACE FUNCTION public.place_root(pid text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with recursive c(id, n) as (
    select pid, 0
    union all
    select e.data->>'merge', c.n + 1
    from c join public.extra_places e on e.id = 'ovr:' || c.id
    where c.n < 9 and e.data->>'hidden' = 'true' and coalesce(e.data->>'merge', '') <> ''
  )
  select id from c order by n desc limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public.remove_follower(uname text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from public.friend_requests where lower(to_name) = lower(coalesce(public.my_username(), '')) and from_name = lower(trim(uname));
end $function$
;

CREATE OR REPLACE FUNCTION public.remove_friend(uname text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from public.friend_requests where lower(from_name) = lower(coalesce(public.my_username(), '')) and to_name = lower(trim(uname));
end $function$
;

CREATE OR REPLACE FUNCTION public.respond_friend_request(rid uuid, acc boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); r public.friend_requests;
begin
  select * into r from public.friend_requests where id = rid and lower(to_name) = lower(me) and status = 'pending';
  if not found then raise exception 'no such request'; end if;
  update public.friend_requests set status = case when acc then 'accepted' else 'declined' end, updated_at = now() where id = rid;
  update public.notifications set read = true where user_id = auth.uid() and kind = 'friend_req' and ref = lower(r.from_name);
  if acc then perform public._notify(r.from_uid, 'friend_ok', lower(me), '@' || me || ' zaakceptował(a) Twoją prośbę o obserwowanie'); end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.respond_outing(oid uuid, uid uuid, acc boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare o public.outings; n int;
begin
  select * into o from public.outings where id = oid and owner = auth.uid();
  if not found then raise exception 'only owner'; end if;
  if acc then
    select count(*) into n from public.outing_members where outing_id = oid and status = 'joined';
    if n >= o.lim then raise exception 'outing full'; end if;
    update public.outing_members set status = 'joined' where outing_id = oid and user_id = uid and status = 'requested';
    insert into public.notifications(user_id, kind, ref, text)
      values (uid, 'outing_ok', oid::text, 'Przyjęto Cię do wyjścia @' || o.owner_name || ' (' || to_char(o.day, 'DD.MM') || ')');
  else
    delete from public.outing_members where outing_id = oid and user_id = uid and status = 'requested';
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.respond_trip_invite(iid uuid, acc boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); i public.trip_invites; ow uuid;
begin
  select * into i from public.trip_invites where id = iid and lower(to_name) = lower(me) and status = 'pending';
  if not found then raise exception 'no such invite'; end if;
  select owner into ow from public.shared_trips where id = i.trip_id;
  if acc then
    perform set_config('app.join', '1', true);
    update public.shared_trips set members = case when lower(me) = any (select lower(x) from unnest(members) x) or owner = auth.uid() then members else array_append(members, me) end where id = i.trip_id;
  end if;
  update public.trip_invites set status = case when acc then 'accepted' else 'declined' end where id = iid;
  update public.notifications set read = true where user_id = auth.uid() and kind = 'trip_inv' and ref = iid::text;
  perform public._notify(ow, case when acc then 'trip_ok' else 'trip_no' end, i.trip_id::text,
    '@' || me || case when acc then ' dołączył(a) do wyjazdu „' else ' odrzucił(a) zaproszenie do wyjazdu „' end || i.trip_name || '”');
end $function$
;

CREATE OR REPLACE FUNCTION public.review_import_place(pid text, ok boolean, pname text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d jsonb;
begin
  if not exists (select 1 from admins where user_id = auth.uid()) then raise exception 'tylko admin'; end if;
  if not ok then
    update import_places set rejected = true where id = pid;
    return;
  end if;
  select data into d from import_places where id = pid;
  if d is null then return; end if;
  if length(btrim(coalesce(pname, ''))) >= 2 then d := jsonb_set(d, '{n}', to_jsonb(btrim(pname))); end if;
  insert into extra_places (id, mode, data) values (pid, 'w', d) on conflict (id) do nothing;
  delete from import_places where id = pid;
end $function$
;

CREATE OR REPLACE FUNCTION public.search_profiles(q text)
 RETURNS TABLE(username text, w integer, s integer)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select username,
         (select count(*)::int from jsonb_object_keys(coalesce(data->'visits', '{}'::jsonb))),
         (select count(*)::int from jsonb_object_keys(coalesce(data->'hvisits', '{}'::jsonb)))
  from public.profiles
  where is_public and username is not null and username ilike '%' || q || '%'
  order by username limit 20;
$function$
;

CREATE OR REPLACE FUNCTION public.send_friend_request(uname text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username(); u text := lower(trim(uname)); tgt uuid := public._uid_of(u); pub boolean;
begin
  if me is null or me = '' then raise exception 'set username first'; end if;
  if tgt is null then raise exception 'user not found'; end if;
  if u = lower(me) then raise exception 'that is you'; end if;
  if public._follows(me, u) then return 'already'; end if;
  select coalesce(is_public, true) into pub from public.profiles where user_id = tgt;
  if pub then
    insert into public.friend_requests (from_uid, from_name, to_name, status) values (auth.uid(), lower(me), u, 'accepted')
      on conflict (from_name, to_name) do update set status = 'accepted', updated_at = now();
    perform public._notify(tgt, 'follow', lower(me), '@' || me || ' zaczął(a) Cię obserwować');
    return 'following';
  end if;
  insert into public.friend_requests (from_uid, from_name, to_name, status) values (auth.uid(), lower(me), u, 'pending')
    on conflict (from_name, to_name) do update set status = 'pending', updated_at = now(), created_at = now();
  perform public._notify(tgt, 'friend_req', lower(me), '@' || me || ' prosi o możliwość obserwowania Cię');
  return 'requested';
end $function$
;

CREATE OR REPLACE FUNCTION public.send_outing_msg(oid uuid, ptxt text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me text := public.my_username();
begin
  if not public.is_outing_member(oid) then raise exception 'not member'; end if;
  if char_length(trim(coalesce(ptxt, ''))) = 0 then return; end if;
  insert into public.outing_messages(outing_id, user_id, username, txt) values (oid, auth.uid(), coalesce(me, '?'), left(trim(ptxt), 500));
end $function$
;

CREATE OR REPLACE FUNCTION public.suggest_friends()
 RETURNS TABLE(username text, is_public boolean, via text[], trip boolean, outing boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.trips_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.owner <> old.owner then raise exception 'owner is fixed'; end if;
  if new.invite <> old.invite then raise exception 'invite is fixed'; end if;
  if new.members is distinct from old.members and coalesce(current_setting('app.join', true), '') <> '1' and auth.uid() <> old.owner and new.members is distinct from array_remove(old.members, public.my_username()) then raise exception 'only owner changes members'; end if;
  new.updated_at = now();
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.trips_notify()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$
;

alter table public.extra_places alter column created_at set default now();

alter table public.friend_requests alter column created_at set default now();

alter table public.friend_requests alter column id set default gen_random_uuid();

alter table public.friend_requests alter column status set default 'pending'::text;

alter table public.friend_requests alter column updated_at set default now();

alter table public.hike_opinion_likes alter column created_at set default now();

alter table public.hike_opinion_likes alter column liker set default auth.uid();

alter table public.import_places alter column created_at set default now();

alter table public.import_places alter column rejected set default false;

alter table public.notifications alter column created_at set default now();

alter table public.notifications alter column id set default gen_random_uuid();

alter table public.notifications alter column read set default false;

alter table public.opinion_likes alter column created_at set default now();

alter table public.outing_meet alter column meet set default ''::text;

alter table public.outing_members alter column created_at set default now();

alter table public.outing_members alter column msg set default ''::text;

alter table public.outing_messages alter column created_at set default now();

alter table public.outing_messages alter column id set default gen_random_uuid();

alter table public.outings alter column created_at set default now();

alter table public.outings alter column descr set default ''::text;

alter table public.outings alter column id set default gen_random_uuid();

alter table public.outings alter column join_mode set default 'open'::text;

alter table public.outings alter column lim set default 6;

alter table public.profiles alter column data set default '{}'::jsonb;

alter table public.profiles alter column is_public set default true;

alter table public.profiles alter column show_notes set default true;

alter table public.profiles alter column updated_at set default now();

alter table public.shared_trips alter column data set default '{}'::jsonb;

alter table public.shared_trips alter column id set default gen_random_uuid();

alter table public.shared_trips alter column invite set default substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 12);

alter table public.shared_trips alter column members set default '{}'::text[];

alter table public.shared_trips alter column updated_at set default now();

alter table public.signup_src alter column created_at set default now();

alter table public.suggestions alter column created_at set default now();

alter table public.trip_invites alter column created_at set default now();

alter table public.trip_invites alter column id set default gen_random_uuid();

alter table public.trip_invites alter column status set default 'pending'::text;

alter table public.trip_invites alter column trip_name set default ''::text;

alter table public.admins add constraint admins_pkey PRIMARY KEY (user_id);

alter table public.extra_places add constraint extra_places_pkey PRIMARY KEY (id);

alter table public.friend_requests add constraint friend_requests_from_name_to_name_key UNIQUE (from_name, to_name);

alter table public.friend_requests add constraint friend_requests_pkey PRIMARY KEY (id);

alter table public.friend_requests add constraint friend_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text])));

alter table public.hike_opinion_likes add constraint hike_opinion_likes_pkey PRIMARY KEY (author, place_id, hike, liker);

alter table public.import_places add constraint import_places_pkey PRIMARY KEY (id);

alter table public.notifications add constraint notifications_pkey PRIMARY KEY (id);

alter table public.opinion_likes add constraint opinion_likes_pkey PRIMARY KEY (author, place_id, mode, liker);

alter table public.outing_meet add constraint outing_meet_pkey PRIMARY KEY (outing_id);

alter table public.outing_members add constraint outing_members_pkey PRIMARY KEY (outing_id, user_id);

alter table public.outing_members add constraint outing_members_status_check CHECK ((status = ANY (ARRAY['joined'::text, 'requested'::text])));

alter table public.outing_messages add constraint outing_messages_pkey PRIMARY KEY (id);

alter table public.outing_messages add constraint outing_messages_txt_check CHECK (((char_length(txt) >= 1) AND (char_length(txt) <= 500)));

alter table public.outings add constraint outings_join_mode_check CHECK ((join_mode = ANY (ARRAY['open'::text, 'approval'::text])));

alter table public.outings add constraint outings_lim_check CHECK (((lim >= 2) AND (lim <= 50)));

alter table public.outings add constraint outings_mode_check CHECK ((mode = ANY (ARRAY['w'::text, 's'::text])));

alter table public.outings add constraint outings_pkey PRIMARY KEY (id);

alter table public.profiles add constraint profiles_pkey PRIMARY KEY (user_id);

alter table public.shared_trips add constraint shared_trips_pkey PRIMARY KEY (id);

alter table public.signup_src add constraint signup_src_pkey PRIMARY KEY (user_id);

alter table public.signup_src add constraint signup_src_src_check CHECK ((char_length(src) <= 40));

alter table public.suggestions add constraint suggestions_pkey PRIMARY KEY (id);

alter table public.trip_invites add constraint trip_invites_pkey PRIMARY KEY (id);

alter table public.trip_invites add constraint trip_invites_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text])));

alter table public.trip_invites add constraint trip_invites_trip_id_to_name_key UNIQUE (trip_id, to_name);

alter table public.friend_requests add constraint friend_requests_from_uid_fkey FOREIGN KEY (from_uid) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.import_places add constraint import_places_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.notifications add constraint notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.outing_meet add constraint outing_meet_outing_id_fkey FOREIGN KEY (outing_id) REFERENCES outings(id) ON DELETE CASCADE;

alter table public.outing_members add constraint outing_members_outing_id_fkey FOREIGN KEY (outing_id) REFERENCES outings(id) ON DELETE CASCADE;

alter table public.outing_members add constraint outing_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.outing_messages add constraint outing_messages_outing_id_fkey FOREIGN KEY (outing_id) REFERENCES outings(id) ON DELETE CASCADE;

alter table public.outing_messages add constraint outing_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.outings add constraint outings_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.profiles add constraint profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.shared_trips add constraint shared_trips_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.signup_src add constraint signup_src_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.trip_invites add constraint trip_invites_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES shared_trips(id) ON DELETE CASCADE;

CREATE INDEX notifications_user_idx ON public.notifications USING btree (user_id, created_at DESC);

CREATE INDEX outing_messages_idx ON public.outing_messages USING btree (outing_id, created_at);

CREATE INDEX outings_day_idx ON public.outings USING btree (day);

CREATE UNIQUE INDEX profiles_username_key ON public.profiles USING btree (lower(username));

CREATE UNIQUE INDEX profiles_username_lower_uq ON public.profiles USING btree (lower(username)) WHERE (username IS NOT NULL);

CREATE TRIGGER trips_guard BEFORE UPDATE ON public.shared_trips FOR EACH ROW EXECUTE FUNCTION trips_guard();

CREATE TRIGGER trips_notify_trg AFTER UPDATE ON public.shared_trips FOR EACH ROW EXECUTE FUNCTION trips_notify();

alter table public.admins enable row level security;

alter table public.extra_places enable row level security;

alter table public.friend_requests enable row level security;

alter table public.hike_opinion_likes enable row level security;

alter table public.import_places enable row level security;

alter table public.notifications enable row level security;

alter table public.opinion_likes enable row level security;

alter table public.outing_meet enable row level security;

alter table public.outing_members enable row level security;

alter table public.outing_messages enable row level security;

alter table public.outings enable row level security;

alter table public.profiles enable row level security;

alter table public.shared_trips enable row level security;

alter table public.signup_src enable row level security;

alter table public.suggestions enable row level security;

alter table public.trip_invites enable row level security;

create policy "admin sees self" on public.admins as PERMISSIVE for SELECT to authenticated using ((user_id = auth.uid()));

create policy "admin deletes places" on public.extra_places as PERMISSIVE for DELETE to authenticated using ((EXISTS ( SELECT 1
   FROM admins a
  WHERE (a.user_id = auth.uid()))));

create policy "admin inserts places" on public.extra_places as PERMISSIVE for INSERT to authenticated with check ((EXISTS ( SELECT 1
   FROM admins a
  WHERE (a.user_id = auth.uid()))));

create policy "everyone reads places" on public.extra_places as PERMISSIVE for SELECT to anon, authenticated using (true);

create policy fr_select on public.friend_requests as PERMISSIVE for SELECT to authenticated using (((from_uid = auth.uid()) OR (lower(to_name) = lower(COALESCE(my_username(), ''::text)))));

create policy hol_del on public.hike_opinion_likes as PERMISSIVE for DELETE to authenticated using ((liker = auth.uid()));

create policy hol_ins on public.hike_opinion_likes as PERMISSIVE for INSERT to authenticated with check (((liker = auth.uid()) AND (author <> auth.uid())));

create policy hol_read on public.hike_opinion_likes as PERMISSIVE for SELECT to public using (true);

create policy import_places_read on public.import_places as PERMISSIVE for SELECT to authenticated using (((user_id = auth.uid()) OR import_admin()));

create policy n_delete on public.notifications as PERMISSIVE for DELETE to authenticated using ((user_id = auth.uid()));

create policy n_select on public.notifications as PERMISSIVE for SELECT to authenticated using ((user_id = auth.uid()));

create policy n_update on public.notifications as PERMISSIVE for UPDATE to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy "like as self" on public.opinion_likes as PERMISSIVE for INSERT to authenticated with check (((liker = auth.uid()) AND (author <> auth.uid())));

create policy "likes readable" on public.opinion_likes as PERMISSIVE for SELECT to anon, authenticated using (true);

create policy "unlike as self" on public.opinion_likes as PERMISSIVE for DELETE to authenticated using ((liker = auth.uid()));

create policy omt_sel on public.outing_meet as PERMISSIVE for SELECT to authenticated using (is_outing_member(outing_id));

create policy om_sel on public.outing_members as PERMISSIVE for SELECT to authenticated using (((user_id = auth.uid()) OR is_outing_owner(outing_id) OR is_outing_member(outing_id)));

create policy omsg_sel on public.outing_messages as PERMISSIVE for SELECT to authenticated using (is_outing_member(outing_id));

create policy o_sel on public.outings as PERMISSIVE for SELECT to authenticated using ((day >= CURRENT_DATE));

create policy "own insert" on public.profiles as PERMISSIVE for INSERT to authenticated with check ((auth.uid() = user_id));

create policy "own select" on public.profiles as PERMISSIVE for SELECT to authenticated using ((auth.uid() = user_id));

create policy "own update" on public.profiles as PERMISSIVE for UPDATE to authenticated using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));

create policy "trip delete" on public.shared_trips as PERMISSIVE for DELETE to authenticated using ((owner = auth.uid()));

create policy "trip insert" on public.shared_trips as PERMISSIVE for INSERT to authenticated with check ((owner = auth.uid()));

create policy "trip read" on public.shared_trips as PERMISSIVE for SELECT to authenticated using (((owner = auth.uid()) OR (my_username() = ANY (members))));

create policy "trip update" on public.shared_trips as PERMISSIVE for UPDATE to authenticated using (((owner = auth.uid()) OR (my_username() = ANY (members)))) with check (true);

create policy "signup_src insert own" on public.signup_src as PERMISSIVE for INSERT to authenticated with check ((user_id = auth.uid()));

create policy "admin deletes suggestions" on public.suggestions as PERMISSIVE for DELETE to authenticated using ((EXISTS ( SELECT 1
   FROM admins a
  WHERE (a.user_id = auth.uid()))));

create policy "admin reads suggestions" on public.suggestions as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1
   FROM admins a
  WHERE (a.user_id = auth.uid()))));

create policy "users insert suggestions" on public.suggestions as PERMISSIVE for INSERT to authenticated with check ((user_id = auth.uid()));

create policy ti_select on public.trip_invites as PERMISSIVE for SELECT to authenticated using (((lower(to_name) = lower(COALESCE(my_username(), ''::text))) OR (lower(from_name) = lower(COALESCE(my_username(), ''::text)))));

revoke all on public.admins from anon;

revoke all on public.admins from authenticated; grant select on public.admins to authenticated;

revoke all on public.admins from service_role;

revoke all on public.extra_places from anon; grant select on public.extra_places to anon;

revoke all on public.extra_places from authenticated; grant select, insert, delete on public.extra_places to authenticated;

revoke all on public.extra_places from service_role;

revoke all on public.friend_requests from anon;

revoke all on public.friend_requests from authenticated; grant select on public.friend_requests to authenticated;

revoke all on public.friend_requests from service_role;

revoke all on public.hike_opinion_likes from anon; grant select on public.hike_opinion_likes to anon;

revoke all on public.hike_opinion_likes from authenticated; grant select, insert, delete on public.hike_opinion_likes to authenticated;

revoke all on public.hike_opinion_likes from service_role;

revoke all on public.import_places from anon;

revoke all on public.import_places from authenticated; grant select on public.import_places to authenticated;

revoke all on public.import_places from service_role;

revoke all on public.notifications from anon;

revoke all on public.notifications from authenticated; grant select, delete on public.notifications to authenticated;

revoke all on public.notifications from service_role;

revoke all on public.opinion_likes from anon; grant select on public.opinion_likes to anon;

revoke all on public.opinion_likes from authenticated; grant select, insert, delete on public.opinion_likes to authenticated;

revoke all on public.opinion_likes from service_role;

revoke all on public.outing_meet from anon;

revoke all on public.outing_meet from authenticated; grant select on public.outing_meet to authenticated;

revoke all on public.outing_meet from service_role;

revoke all on public.outing_members from anon;

revoke all on public.outing_members from authenticated; grant select on public.outing_members to authenticated;

revoke all on public.outing_members from service_role;

revoke all on public.outing_messages from anon;

revoke all on public.outing_messages from authenticated; grant select on public.outing_messages to authenticated;

revoke all on public.outing_messages from service_role;

revoke all on public.outings from anon;

revoke all on public.outings from authenticated; grant select on public.outings to authenticated;

revoke all on public.outings from service_role;

revoke all on public.profiles from anon;

revoke all on public.profiles from authenticated; grant select, insert, update on public.profiles to authenticated;

revoke all on public.profiles from service_role; grant select on public.profiles to service_role;

revoke all on public.shared_trips from anon;

revoke all on public.shared_trips from authenticated; grant select, insert, update, delete on public.shared_trips to authenticated;

revoke all on public.shared_trips from service_role;

revoke all on public.signup_src from anon;

revoke all on public.signup_src from authenticated;

revoke all on public.signup_src from service_role;

revoke all on public.suggestions from anon;

revoke all on public.suggestions from authenticated; grant select, insert, delete on public.suggestions to authenticated;

revoke all on public.suggestions from service_role;

revoke all on public.trip_invites from anon;

revoke all on public.trip_invites from authenticated; grant select on public.trip_invites to authenticated;

revoke all on public.trip_invites from service_role;

revoke execute on function _follows(text,text) from public, authenticated, anon, service_role;

revoke execute on function _is_friend(text,text) from public, authenticated, anon, service_role;

revoke execute on function _notify(uuid,text,text,text) from public, authenticated, anon, service_role;

revoke execute on function _trip_counts(jsonb) from public, authenticated, anon, service_role; grant execute on function _trip_counts(jsonb) to authenticated, anon, service_role;

revoke execute on function _uid_of(text) from public, authenticated, anon, service_role;

revoke execute on function admin_stats() from public, authenticated, anon, service_role; grant execute on function admin_stats() to authenticated;

revoke execute on function cancel_trip_invite(uuid) from public, authenticated, anon, service_role; grant execute on function cancel_trip_invite(uuid) to authenticated, anon, service_role;

revoke execute on function create_outing(text,text,date,text,integer,text,text,text,text,text) from public, authenticated, anon, service_role; grant execute on function create_outing(text,text,date,text,integer,text,text,text,text,text) to authenticated, anon, service_role;

revoke execute on function delete_my_account() from public, authenticated, anon, service_role; grant execute on function delete_my_account() to authenticated;

revoke execute on function delete_outing(uuid) from public, authenticated, anon, service_role; grant execute on function delete_outing(uuid) to authenticated, anon, service_role;

revoke execute on function find_users(text) from public, authenticated, anon, service_role; grant execute on function find_users(text) to authenticated, anon, service_role;

revoke execute on function get_community_km() from public, authenticated, anon, service_role; grant execute on function get_community_km() to authenticated, anon, service_role;

revoke execute on function get_community_pies() from public, authenticated, anon, service_role; grant execute on function get_community_pies() to authenticated, anon, service_role;

revoke execute on function get_community_stats(text) from public, authenticated, anon, service_role; grant execute on function get_community_stats(text) to authenticated, anon, service_role;

revoke execute on function get_follow_counts(text) from public, authenticated, anon, service_role; grant execute on function get_follow_counts(text) to authenticated, anon, service_role;

revoke execute on function get_follow_list(text,text) from public, authenticated, anon, service_role; grant execute on function get_follow_list(text,text) to authenticated, anon, service_role;

revoke execute on function get_friend_profile(text) from public, authenticated, anon, service_role; grant execute on function get_friend_profile(text) to authenticated, anon, service_role;

revoke execute on function get_friend_profiles(jsonb) from public, authenticated, anon, service_role; grant execute on function get_friend_profiles(jsonb) to authenticated, anon, service_role;

revoke execute on function get_hike_opinions(text) from public, authenticated, anon, service_role; grant execute on function get_hike_opinions(text) to authenticated, anon, service_role;

revoke execute on function get_hike_ratings() from public, authenticated, anon, service_role; grant execute on function get_hike_ratings() to authenticated, anon, service_role;

revoke execute on function get_hike_stats() from public, authenticated, anon, service_role; grant execute on function get_hike_stats() to authenticated, anon, service_role;

revoke execute on function get_place_cat_ratings(text) from public, authenticated, anon, service_role; grant execute on function get_place_cat_ratings(text) to authenticated, anon, service_role;

revoke execute on function get_place_opinions(text,text) from public, authenticated, anon, service_role; grant execute on function get_place_opinions(text,text) to authenticated, anon, service_role;

revoke execute on function get_place_ratings(text) from public, authenticated, anon, service_role; grant execute on function get_place_ratings(text) to authenticated, anon, service_role;

revoke execute on function get_public_profile(text) from public, authenticated, anon, service_role; grant execute on function get_public_profile(text) to authenticated, anon, service_role;

revoke execute on function import_admin() from public, authenticated, anon, service_role; grant execute on function import_admin() to authenticated, anon, service_role;

revoke execute on function import_place(text,text,double precision,double precision) from public, authenticated, anon, service_role; grant execute on function import_place(text,text,double precision,double precision) to authenticated;

revoke execute on function import_place_merged(text) from public, authenticated, anon, service_role; grant execute on function import_place_merged(text) to authenticated;

revoke execute on function invite_to_trip(uuid,text) from public, authenticated, anon, service_role; grant execute on function invite_to_trip(uuid,text) to authenticated, anon, service_role;

revoke execute on function is_outing_member(uuid) from public, authenticated, anon, service_role; grant execute on function is_outing_member(uuid) to authenticated, anon, service_role;

revoke execute on function is_outing_owner(uuid) from public, authenticated, anon, service_role; grant execute on function is_outing_owner(uuid) to authenticated, anon, service_role;

revoke execute on function join_outing(uuid,text) from public, authenticated, anon, service_role; grant execute on function join_outing(uuid,text) to authenticated, anon, service_role;

revoke execute on function join_trip(uuid,text) from public, authenticated, anon, service_role; grant execute on function join_trip(uuid,text) to authenticated, anon, service_role;

revoke execute on function leave_outing(uuid) from public, authenticated, anon, service_role; grant execute on function leave_outing(uuid) to authenticated, anon, service_role;

revoke execute on function list_outings(text) from public, authenticated, anon, service_role; grant execute on function list_outings(text) to authenticated, anon, service_role;

revoke execute on function merge_import_place(text,text) from public, authenticated, anon, service_role; grant execute on function merge_import_place(text,text) to authenticated;

revoke execute on function my_username() from public, authenticated, anon, service_role; grant execute on function my_username() to authenticated, anon, service_role;

revoke execute on function nick_free(text) from public, authenticated, anon, service_role; grant execute on function nick_free(text) to authenticated, anon, service_role;

revoke execute on function place_root(text) from public, authenticated, anon, service_role; grant execute on function place_root(text) to authenticated, anon, service_role;

revoke execute on function remove_follower(text) from public, authenticated, anon, service_role; grant execute on function remove_follower(text) to authenticated, anon, service_role;

revoke execute on function remove_friend(text) from public, authenticated, anon, service_role; grant execute on function remove_friend(text) to authenticated, anon, service_role;

revoke execute on function respond_friend_request(uuid,boolean) from public, authenticated, anon, service_role; grant execute on function respond_friend_request(uuid,boolean) to authenticated, anon, service_role;

revoke execute on function respond_outing(uuid,uuid,boolean) from public, authenticated, anon, service_role; grant execute on function respond_outing(uuid,uuid,boolean) to authenticated, anon, service_role;

revoke execute on function respond_trip_invite(uuid,boolean) from public, authenticated, anon, service_role; grant execute on function respond_trip_invite(uuid,boolean) to authenticated, anon, service_role;

revoke execute on function review_import_place(text,boolean,text) from public, authenticated, anon, service_role; grant execute on function review_import_place(text,boolean,text) to authenticated;

revoke execute on function search_profiles(text) from public, authenticated, anon, service_role; grant execute on function search_profiles(text) to authenticated, anon, service_role;

revoke execute on function send_friend_request(text) from public, authenticated, anon, service_role; grant execute on function send_friend_request(text) to authenticated, anon, service_role;

revoke execute on function send_outing_msg(uuid,text) from public, authenticated, anon, service_role; grant execute on function send_outing_msg(uuid,text) to authenticated, anon, service_role;

revoke execute on function suggest_friends() from public, authenticated, anon, service_role; grant execute on function suggest_friends() to authenticated;

revoke execute on function trips_guard() from public, authenticated, anon, service_role; grant execute on function trips_guard() to authenticated, anon, service_role;

revoke execute on function trips_notify() from public, authenticated, anon, service_role; grant execute on function trips_notify() to authenticated, anon, service_role;

alter publication supabase_realtime add table public.friend_requests;

alter publication supabase_realtime add table public.notifications;

alter publication supabase_realtime add table public.outing_members;

alter publication supabase_realtime add table public.outing_messages;

alter publication supabase_realtime add table public.outings;

alter publication supabase_realtime add table public.shared_trips;

alter publication supabase_realtime add table public.trip_invites;

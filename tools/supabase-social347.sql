-- Mountained social347: zmiana nicku przenosi powiązania, pseudonim w opiniach kont prywatnych, węższe uprawnienia, błędy aplikacji.
-- Uruchomione 2.01.2027 (wymaga social346 tylko przez kolejność); można uruchamiać wielokrotnie.

-- ===== 1. Nick jest kluczem znajomych i wyjazdów: przy zmianie przepisujemy go wszędzie =====
-- podmienia nick w danych wyjazdu tylko w polach, które trzymają osobę (teksty wpisane przez ludzi zostają)
create or replace function public._nick_swap(j jsonb, k text, o text, n text) returns jsonb
language plpgsql immutable set search_path to '' as $f$
begin
  case jsonb_typeof(j)
    when 'object' then
      return coalesce((select jsonb_object_agg(
          case when k in ('v', 'sh', 'rsvp', 'fv', 'finBy') and lower(e.key) = o then n else e.key end,
          public._nick_swap(e.value, case when k = 'dnb' then 'by' else e.key end, o, n))
        from jsonb_each(j) e), '{}'::jsonb);
    when 'array' then
      return coalesce((select jsonb_agg(public._nick_swap(a.e, case when k in ('sp', 'fo') then 'by' else '' end, o, n) order by a.i)
        from jsonb_array_elements(j) with ordinality a(e, i)), '[]'::jsonb);
    when 'string' then
      if k in ('ad', 'by', 'u', 'who', 'from', 'to', 'okby', 'ed') and lower(j #>> '{}') = o then return to_jsonb(n); end if;
      return j;
    else return j;
  end case;
end $f$;
revoke all on function public._nick_swap(jsonb, text, text, text) from public, anon, authenticated;

create or replace function public.nick_move() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare o text := case when tg_op = 'UPDATE' then lower(coalesce(old.username, '')) else '' end; n text := lower(coalesce(new.username, ''));
begin
  if o = n then return null; end if;
  if n = '' then raise exception 'nick required'; end if;
  if n !~ '^[a-z0-9_-]{3,20}$' then raise exception 'bad nick'; end if;
  perform set_config('app.join', '1', true);
  perform set_config('app.rename', '1', true);
  -- resztki po kimś, kto kiedyś miał ten nick, nie mogą dać dostępu nowej osobie
  delete from friend_requests where lower(from_name) = n or lower(to_name) = n;
  delete from trip_invites where lower(from_name) = n or lower(to_name) = n;
  update shared_trips set members = array(select x from unnest(members) x where lower(x) <> n)
    where owner <> new.user_id and n = any (select lower(x) from unnest(members) x);
  if o <> '' then
    update friend_requests set from_name = n where lower(from_name) = o;
    update friend_requests set to_name = n where lower(to_name) = o;
    update trip_invites set from_name = n where lower(from_name) = o;
    update trip_invites set to_name = n where lower(to_name) = o;
    update shared_trips set
      owner_name = case when owner = new.user_id then n else owner_name end,
      members = array(select case when lower(x.m) = o then n else x.m end from unnest(members) with ordinality x(m, i) order by x.i),
      data = _nick_swap(data, '', o, n)
      where owner = new.user_id or o = any (select lower(x) from unnest(members) x) or position('"' || o || '"' in lower(data::text)) > 0;
    update outings set owner_name = n where owner = new.user_id;
    update outing_members set username = n where user_id = new.user_id;
    update outing_messages set username = n where user_id = new.user_id;
    update notifications set ref = n where lower(ref) = o;
    if o ~ '^[a-z0-9_-]+$' then
      update notifications set text = regexp_replace(text, '@' || o || '(?![a-z0-9_-])', '@' || n, 'gi') where position('@' || o in lower(text)) > 0;
    end if;
  end if;
  perform set_config('app.join', '', true);
  perform set_config('app.rename', '', true);
  return null;
end $f$;
revoke all on function public.nick_move() from public, anon, authenticated;
drop trigger if exists nick_move on public.profiles;
create trigger nick_move after insert or update of username on public.profiles for each row
  when (new.username is not null and new.username <> '') execute function public.nick_move();
-- usunięcie nicku zerwałoby powiązania
create or replace function public.nick_keep() returns trigger language plpgsql set search_path to '' as $f$
begin
  if coalesce(old.username, '') <> '' and coalesce(new.username, '') = '' then new.username := old.username; end if;
  return new;
end $f$;
revoke all on function public.nick_keep() from public, anon, authenticated;
drop trigger if exists nick_keep on public.profiles;
create trigger nick_keep before update of username on public.profiles for each row execute function public.nick_keep();

-- ===== 2. Opinie kont prywatnych: „Anonim” ma w każdym miejscu inny identyfikator =====
create schema if not exists prywatne;
revoke all on schema prywatne from public, anon, authenticated;
create table if not exists prywatne.sol (jeden boolean primary key default true check (jeden), klucz text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
alter table prywatne.sol enable row level security;
insert into prywatne.sol default values on conflict do nothing;

create or replace function public._autor(uid uuid, pid text, md text) returns uuid
language sql stable security definer set search_path to '' as $f$
  select md5((select klucz from prywatne.sol) || '|' || uid::text || '|' || md || '|' || pid)::uuid
$f$;
revoke all on function public._autor(uuid, text, text) from public, anon, authenticated;

-- polubienie przez funkcję: telefon zna tylko identyfikator zastępczy
create or replace function public.like_opinion(author uuid, pid text, md text, hk integer, ison boolean) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare me uuid := auth.uid(); who uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  select p.user_id into who from profiles p
    where p.user_id = like_opinion.author or (p.data -> (case when md = 's' then 'hvisits' else 'visits' end) ? pid and public._autor(p.user_id, pid, md) = like_opinion.author)
    order by (p.user_id = like_opinion.author) desc limit 1;
  if who is null or who = me then raise exception 'bad author'; end if;
  if hk is null then
    if ison then insert into opinion_likes (author, place_id, mode, liker) values (who, pid, md, me) on conflict do nothing;
    else delete from opinion_likes l where l.author = who and l.place_id = pid and l.mode = md and l.liker = me; end if;
  else
    if ison then insert into hike_opinion_likes (author, place_id, hike, liker) values (who, pid, hk, me) on conflict do nothing;
    else delete from hike_opinion_likes l where l.author = who and l.place_id = pid and l.hike = hk and l.liker = me; end if;
  end if;
end $f$;
revoke all on function public.like_opinion(uuid, text, text, integer, boolean) from public, anon;
grant execute on function public.like_opinion(uuid, text, text, integer, boolean) to authenticated;


-- funkcje opinii oddają identyfikator zastępczy zamiast konta prywatnego
do $f$
declare d text; e text;
  w text := '(coalesce(%1$s.is_public, true) or %1$s.user_id = auth.uid() or exists (select 1 from public.friend_requests f where f.status = ''accepted'' and lower(f.from_name) = lower(coalesce(public.my_username(), '''')) and lower(f.to_name) = lower(coalesce(%1$s.username, ''''))))';
begin
  d := replace(pg_get_functiondef('public.get_place_opinions(text,text)'::regprocedure), E'\r\n', E'\n');
  if position('_autor' in d) = 0 then
    e := replace(d, E'  select o.user_id,\n    case when', '  select case when ' || format(w, 'o') || E' then o.user_id else public._autor(o.user_id, pid, md) end,\n    case when');
    if e = d then raise exception 'get_place_opinions: inny tekst'; end if;
    execute e;
  end if;
  d := replace(pg_get_functiondef('public.get_hike_opinions(text)'::regprocedure), E'\r\n', E'\n');
  if position('_autor' in d) = 0 then
    e := replace(d, 'select p.user_id as author,', 'select case when ' || format(w, 'p') || ' then p.user_id else public._autor(p.user_id, pid, ''s'') end as author,');
    if e = d then raise exception 'get_hike_opinions: inny tekst 1'; end if;
    d := e;
    e := replace(d, 'and p.user_id is distinct from auth.uid()', E'and p.user_id is distinct from auth.uid()\n    -- „Anonim” tylko tam, gdzie coś napisał albo ocenił\n    and (coalesce(p.is_public, true) or coalesce(p.data -> ''hvisits'' -> pid -> ''hr'' ->> h.key, '''') not in ('''', ''0'') or coalesce(trim(p.data -> ''hvisits'' -> pid -> ''hn'' ->> h.key), '''') <> '''')');
    if e = d then raise exception 'get_hike_opinions: inny tekst 2'; end if;
    execute e;
  end if;
end $f$;

drop policy if exists "likes readable" on public.opinion_likes;
drop policy if exists "likes own" on public.opinion_likes;
create policy "likes own" on public.opinion_likes for select to authenticated using (liker = (select auth.uid()));
drop policy if exists hol_read on public.hike_opinion_likes;
create policy hol_read on public.hike_opinion_likes for select to authenticated using (liker = (select auth.uid()));
revoke select on public.opinion_likes, public.hike_opinion_likes from anon;

-- ===== 3. Błędy aplikacji (src/js/02b-bledy.js), czyta tylko admin =====
create table if not exists public.app_errors (
  sig text primary key, ver text not null, msg text not null, stack text not null default '', env text not null default '',
  n integer not null default 1, first_at timestamptz not null default now(), last_at timestamptz not null default now()
);
alter table public.app_errors enable row level security;
revoke all on public.app_errors from public, anon, authenticated;
grant select, delete on public.app_errors to authenticated;
drop policy if exists "admin reads errors" on public.app_errors;
create policy "admin reads errors" on public.app_errors for select to authenticated using (public.import_admin());
drop policy if exists "admin deletes errors" on public.app_errors;
create policy "admin deletes errors" on public.app_errors for delete to authenticated using (public.import_admin());
create or replace function public.log_error(pver text, pmsg text, pstack text, penv text) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare s text; v text := left(coalesce(pver, ''), 12); m text := left(coalesce(pmsg, ''), 300);
begin
  if m = '' then return; end if;
  s := md5(v || '|' || m || '|' || left(coalesce(pstack, ''), 200));
  update app_errors set n = n + 1, last_at = now(), env = left(coalesce(penv, ''), 120) where sig = s;
  if found then return; end if;
  delete from app_errors where last_at < now() - interval '60 days';
  if (select count(*) from app_errors) >= 300 then return; end if;
  insert into app_errors (sig, ver, msg, stack, env) values (s, v, m, left(coalesce(pstack, ''), 1500), left(coalesce(penv, ''), 120)) on conflict (sig) do nothing;
end $f$;
revoke all on function public.log_error(text, text, text, text) from public;
grant execute on function public.log_error(text, text, text, text) to anon, authenticated;

-- ===== 4. Uprawnienia =====
-- zmiana nicku to nie zmiana wyjazdu: bez powiadomień
do $f$
declare d text := replace(pg_get_functiondef('public.trips_notify()'::regprocedure), E'\r\n', E'\n'); e text;
begin
  if position('app.rename' in d) > 0 then return; end if;
  e := replace(d, E'begin\n  if new.data is not distinct', E'begin\n  if coalesce(current_setting(''app.rename'', true), '''') = ''1'' then return new; end if; -- zmiana nicku to nie zmiana wyjazdu\n  if new.data is not distinct');
  if e = d then raise exception 'trips_notify: inny tekst'; end if;
  execute e;
end $f$;

alter function public._trip_counts(jsonb) set search_path to '';
do $f$
declare r record;
begin
  for r in select p.oid::regprocedure::text as fn from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'cancel_trip_invite','create_outing','delete_outing','find_users','import_admin','invite_to_trip','is_outing_member','is_outing_owner','join_outing','join_trip',
    'leave_outing','my_username','remove_follower','remove_friend','respond_friend_request','respond_outing','respond_trip_invite','search_profiles','send_friend_request','send_outing_msg') loop
    execute 'revoke all on function ' || r.fn || ' from public, anon';
    execute 'grant execute on function ' || r.fn || ' to authenticated';
  end loop;
  for r in select p.oid::regprocedure::text as fn from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('trips_guard','trips_notify','tracks_guard') loop
    execute 'revoke all on function ' || r.fn || ' from public, anon, authenticated';
  end loop;
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', r.tablename);
  end loop;
end $f$;

-- social7: „Wyjścia” (jednodniowe, publiczne lobby z czatem). Uruchom w Supabase (SQL Editor).
-- Wymaga wcześniejszych plików: social.sql (notifications), trips2.sql (my_username).
-- Wyjście znika dzień po terminie (czyszczenie przy każdym wywołaniu list_outings).

create table if not exists public.outings (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  owner_name text not null,
  place_id text not null,
  mode text not null check (mode in ('w','s')),
  day date not null,
  descr text not null default '',
  lim int not null default 6 check (lim between 2 and 50),
  join_mode text not null default 'open' check (join_mode in ('open','approval')),
  trip_id text,
  trip_day text,
  created_at timestamptz not null default now()
);
-- szlak (nazwa w obrębie huba); latem wymagany: wyjście dotyczy konkretnego szlaku, nie miejscowości
alter table public.outings add column if not exists hike text;
create index if not exists outings_day_idx on public.outings (day);

create table if not exists public.outing_members (
  outing_id uuid not null references public.outings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  status text not null check (status in ('joined','requested')),
  msg text not null default '',
  created_at timestamptz not null default now(),
  primary key (outing_id, user_id)
);

-- punkt zbiórki widoczny tylko dla przyjętych
create table if not exists public.outing_meet (
  outing_id uuid primary key references public.outings(id) on delete cascade,
  meet text not null default ''
);

create table if not exists public.outing_messages (
  id uuid primary key default gen_random_uuid(),
  outing_id uuid not null references public.outings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  txt text not null check (char_length(txt) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists outing_messages_idx on public.outing_messages (outing_id, created_at);

create or replace function public.is_outing_member(oid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.outing_members m where m.outing_id = oid and m.user_id = auth.uid() and m.status = 'joined')
$$;
create or replace function public.is_outing_owner(oid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.outings o where o.id = oid and o.owner = auth.uid())
$$;

alter table public.outings enable row level security;
alter table public.outing_members enable row level security;
alter table public.outing_meet enable row level security;
alter table public.outing_messages enable row level security;

drop policy if exists o_sel on public.outings;
create policy o_sel on public.outings for select to authenticated using (day >= current_date);
drop policy if exists om_sel on public.outing_members;
create policy om_sel on public.outing_members for select to authenticated
  using (user_id = auth.uid() or public.is_outing_owner(outing_id) or public.is_outing_member(outing_id));
drop policy if exists omt_sel on public.outing_meet;
create policy omt_sel on public.outing_meet for select to authenticated using (public.is_outing_member(outing_id));
drop policy if exists omsg_sel on public.outing_messages;
create policy omsg_sel on public.outing_messages for select to authenticated using (public.is_outing_member(outing_id));
-- zapisy tylko przez funkcje poniżej (security definer)

drop function if exists public.list_outings(text);
create function public.list_outings(pmode text) returns table(
  id uuid, owner_name text, place_id text, hike text, day date, descr text, lim int, join_mode text, trip_id text,
  cnt int, my_status text, mine boolean)
language plpgsql security definer set search_path = public as $$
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
end $$;
grant execute on function public.list_outings(text) to authenticated;

drop function if exists public.create_outing(text, text, date, text, int, text, text, text, text);
drop function if exists public.create_outing(text, text, date, text, int, text, text, text, text, text);
create function public.create_outing(pid text, pmode text, pday date, pdescr text, plim int, pjoin text, pmeet text, ptrip text default null, ptday text default null, phike text default null)
returns uuid language plpgsql security definer set search_path = public as $$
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
end $$;
grant execute on function public.create_outing(text, text, date, text, int, text, text, text, text, text) to authenticated;

create or replace function public.join_outing(oid uuid, pmsg text default '') returns text
language plpgsql security definer set search_path = public as $$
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
end $$;
grant execute on function public.join_outing(uuid, text) to authenticated;

create or replace function public.respond_outing(oid uuid, uid uuid, acc boolean) returns void
language plpgsql security definer set search_path = public as $$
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
end $$;
grant execute on function public.respond_outing(uuid, uuid, boolean) to authenticated;

create or replace function public.leave_outing(oid uuid) returns void
language sql security definer set search_path = public as $$
  delete from public.outing_members m using public.outings o
   where m.outing_id = oid and m.user_id = auth.uid() and o.id = oid and o.owner <> auth.uid()
$$;
grant execute on function public.leave_outing(uuid) to authenticated;

create or replace function public.delete_outing(oid uuid) returns void
language sql security definer set search_path = public as $$
  delete from public.outings where id = oid and owner = auth.uid()
$$;
grant execute on function public.delete_outing(uuid) to authenticated;

create or replace function public.send_outing_msg(oid uuid, ptxt text) returns void
language plpgsql security definer set search_path = public as $$
declare me text := public.my_username();
begin
  if not public.is_outing_member(oid) then raise exception 'not member'; end if;
  if char_length(trim(coalesce(ptxt, ''))) = 0 then return; end if;
  insert into public.outing_messages(outing_id, user_id, username, txt) values (oid, auth.uid(), coalesce(me, '?'), left(trim(ptxt), 500));
end $$;
grant execute on function public.send_outing_msg(uuid, text) to authenticated;

-- uprawnienia do odczytu (zapisy tylko przez funkcje powyżej)
grant select on public.outings, public.outing_members, public.outing_meet, public.outing_messages to authenticated;
grant execute on function public.is_outing_member(uuid), public.is_outing_owner(uuid) to authenticated;

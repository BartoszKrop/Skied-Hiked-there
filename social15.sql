-- Import z pliku: miejsce spoza bazy widzi tylko autor, do ogólnej bazy trafia po zatwierdzeniu przez admina. Idempotentny.
create table if not exists public.import_places (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  rejected boolean not null default false,   -- odrzucone zostaje u autora, nie wraca do kolejki
  created_at timestamptz not null default now()
);
alter table public.import_places enable row level security;
-- odczyt: własne wiersze i admin; zapisy tylko przez funkcje poniżej
create or replace function public.import_admin() returns boolean language sql stable security definer set search_path = public as
  $$ select exists (select 1 from admins where user_id = auth.uid()) $$;
grant execute on function public.import_admin() to authenticated;
drop policy if exists import_places_read on public.import_places;
create policy import_places_read on public.import_places for select to authenticated
  using (user_id = auth.uid() or public.import_admin());
grant select on public.import_places to authenticated;

create or replace function public.import_place(pname text, pcc text, plat double precision, plon double precision)
returns jsonb language plpgsql security definer set search_path = public as $$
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
end $$;

-- zatwierdzenie (to samo id, więc wizyty autora zostają) albo odrzucenie; tylko admin
create or replace function public.review_import_place(pid text, ok boolean, pname text default null)
returns void language plpgsql security definer set search_path = public as $$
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
end $$;

revoke all on function public.import_place(text, text, double precision, double precision) from public, anon;
grant execute on function public.import_place(text, text, double precision, double precision) to authenticated;
revoke all on function public.review_import_place(text, boolean, text) from public, anon;
grant execute on function public.review_import_place(text, boolean, text) to authenticated;

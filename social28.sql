-- social28: ślady nagrań i importu na koncie (spakowane punkty); tylko właściciel widzi i zmienia. Idempotentne.
-- id = początek nagrania w ms; kind: s wędrówka, w narty, i ślad dnia z importu; pts null + gone = usunięte (inne urządzenia też usuną)
create table if not exists public.tracks (
  user_id uuid not null references auth.users(id) on delete cascade,
  id bigint not null,
  kind text not null check (kind in ('s','w','i')),
  meta jsonb not null default '{}'::jsonb,
  pts text,
  gone boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint tracks_size check (coalesce(length(pts),0) < 700000 and pg_column_size(meta) < 30000)
);
alter table public.tracks enable row level security;
drop policy if exists tracks_own on public.tracks;
create policy tracks_own on public.tracks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.tracks to authenticated;
-- limit na konto (chroni miejsce w bazie) i czas zmiany
create or replace function public.tracks_guard() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' and (select count(*) from public.tracks t where t.user_id = new.user_id) >= 2000 then
    raise exception 'limit nagrań na koncie';
  end if;
  return new;
end $$;
drop trigger if exists tracks_guard on public.tracks;
create trigger tracks_guard before insert or update on public.tracks for each row execute function public.tracks_guard();

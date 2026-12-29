-- social27: dni na nartach zjazd po zjeździe (nagrania i import); tylko właściciel widzi i zmienia. Idempotentne.
create table if not exists public.ski_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id text not null,
  day date not null,
  src text not null default 'nr',
  t0 bigint not null,
  t1 bigint not null,
  lifts integer not null default 0,
  runs jsonb not null default '[]'::jsonb,
  breaks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, place_id, day),
  constraint ski_days_size check (pg_column_size(runs) < 60000 and pg_column_size(breaks) < 8000)
);
alter table public.ski_days enable row level security;
drop policy if exists ski_days_own on public.ski_days;
create policy ski_days_own on public.ski_days for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.ski_days to authenticated;

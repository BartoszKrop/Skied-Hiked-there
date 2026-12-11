-- social14.sql: statystyki dla admina (admin_stats) + źródło pierwszego wejścia konta (signup_src). Idempotentny.
create table if not exists public.signup_src (
  user_id uuid primary key references auth.users(id) on delete cascade,
  src text not null check (char_length(src) <= 40),
  created_at timestamptz not null default now()
);
alter table public.signup_src enable row level security;
drop policy if exists "signup_src insert own" on public.signup_src;
create policy "signup_src insert own" on public.signup_src for insert to authenticated with check (user_id = auth.uid());
-- brak polityki select: czyta tylko admin_stats()

create or replace function public.admin_stats() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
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
end $$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

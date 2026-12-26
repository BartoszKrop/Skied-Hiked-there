-- Wyjście z cudzego wspólnego wyjazdu. Zwykły UPDATE members odrzuca RLS (po zmianie wiersz przestaje być widoczny dla wychodzącego).
create or replace function public.leave_trip(tid uuid)
returns void language sql security definer set search_path to 'public' as $$
  update public.shared_trips
     set members = array_remove(members, public.my_username())
   where id = tid and public.my_username() = any (members);
$$;
revoke all on function public.leave_trip(uuid) from public, anon;
grant execute on function public.leave_trip(uuid) to authenticated;

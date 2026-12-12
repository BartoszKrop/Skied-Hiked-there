-- „Scal z”: admin wskazuje istniejący ośrodek dla miejsca z importu; wizyty i oceny przenosi aplikacja autora. Po social15.sql. Idempotentny.
alter table public.import_places add column if not exists merge_into text;

create or replace function public.merge_import_place(pid text, target text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from admins where user_id = auth.uid()) then raise exception 'tylko admin'; end if;
  if coalesce(target, '') = '' or target = pid then raise exception 'błędny ośrodek'; end if;
  update import_places set merge_into = target where id = pid;
end $$;

-- autor potwierdza, że przeniósł dane: wiersz znika
create or replace function public.import_place_merged(pid text)
returns void language sql security definer set search_path = public as
  $$ delete from import_places where id = pid and user_id = auth.uid() and merge_into is not null $$;

revoke all on function public.merge_import_place(text, text) from public, anon;
grant execute on function public.merge_import_place(text, text) to authenticated;
revoke all on function public.import_place_merged(text) from public, anon;
grant execute on function public.import_place_merged(text) to authenticated;

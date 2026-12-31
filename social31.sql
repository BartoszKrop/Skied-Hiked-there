-- social31.sql: czy kont jest mniej niż 1000. Dopóki tak, każdy dostaje w tle wszystkie szlaki i trasy (14w-lekka.js);
-- potem tylko zainstalowana aplikacja (limit transferu GitHub Pages). Zwraca tylko tak/nie. Idempotentny.
create or replace function public.few_users() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select count(*) < 1000 from public.profiles $$;
revoke all on function public.few_users() from public;
grant execute on function public.few_users() to anon, authenticated;

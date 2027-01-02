-- Mountained social346: kopie zapasowe. Uruchomione 2.01.2027; można uruchamiać wielokrotnie.
-- Przywrócenie: dane z dnia są w tabelach kopie.<tabela>_RRRRMMDD (np. select * from kopie.profiles_20270102). Nie obejmuje kont logowania (auth.users).
-- Codzienna kopia tabel w tej samej bazie (chroni przed pomyłką i błędem aplikacji, nie przed utratą całego projektu).
create schema if not exists kopie;
revoke all on schema kopie from public, anon, authenticated;
create extension if not exists pg_cron;

create or replace function kopie.zrob() returns text
language plpgsql security definer set search_path to '' as $f$
declare t record; d text := to_char(now() at time zone 'Europe/Warsaw', 'YYYYMMDD'); n int := 0; stare record;
begin
  -- zostaje 14 dni, a duże ślady 4 dni; tylko tabele w „kopie” z datą na końcu nazwy
  for stare in
    select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace
    where s.nspname = 'kopie' and c.relkind = 'r' and c.relname ~ '_[0-9]{8}$'
      and to_date(right(c.relname, 8), 'YYYYMMDD') < (now() at time zone 'Europe/Warsaw')::date - case when c.relname like 'tracks\_%' then 4 else 14 end
  loop
    execute format('drop table kopie.%I', stare.relname);
  end loop;
  -- darmowa baza ma 500 MB: przy 380 MB przestajemy dokładać
  if pg_database_size(current_database()) > 380 * 1024 * 1024 then return 'za duża baza, kopia pominięta'; end if;
  for t in select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'public' and c.relkind = 'r' loop
    if to_regclass(format('kopie.%I', t.relname || '_' || d)) is null then
      execute format('create table kopie.%I as table public.%I', t.relname || '_' || d, t.relname);
      execute format('alter table kopie.%I enable row level security', t.relname || '_' || d);
      n := n + 1;
    end if;
  end loop;
  return n || ' tabel, ' || d;
end $f$;
revoke all on function kopie.zrob() from public, anon, authenticated;

select cron.schedule('kopia-bazy', '20 2 * * *', 'select kopie.zrob()');
select kopie.zrob();

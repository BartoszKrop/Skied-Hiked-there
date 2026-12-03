-- social11.sql: logowanie nickiem (funkcja Edge login-nick).
-- Funkcja szuka konta po lower(username), więc nick musi być unikalny bez względu na wielkość liter
-- (inaczej maybeSingle() zwróciłoby błąd i nick nie zalogowałby nikogo). Indeks przyspiesza też to wyszukiwanie.
-- Idempotentne. Najpierw sprawdź duplikaty (powinno zwrócić 0 wierszy):
--   select lower(username), count(*) from public.profiles where username is not null group by 1 having count(*) > 1;
-- Jeśli coś zwróci, zmień nicki tych kont i dopiero uruchom resztę.

create unique index if not exists profiles_username_lower_uq
  on public.profiles (lower(username))
  where username is not null;

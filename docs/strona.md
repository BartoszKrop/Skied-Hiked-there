# Strona startowa i prawna

- `start/` – strona startowa pod link z bio; trzy wejścia: „Zacznij bez konta”, „Zaloguj się” i „Załóż konto” (jeden dialog `#lg` w dwóch trybach, `setReg`;
  bezpośrednio do Supabase Auth REST: `/auth/v1/token`, `/auth/v1/signup` z `data.nick`, RPC `nick_free`;
  teksty PL/EN/DE/IT w `T`/`PLX`). Logowanie przyjmuje e-mail albo nick (bez „@” → funkcja Edge `login-nick`, kod w `supabase/functions/login-nick/index.ts`, wdrażana ręcznie przez właściciela: `supabase functions deploy login-nick --no-verify-jwt`;
  to samo w `pw` w `10g-account-stats.js`, sesja przez `setSession`;
  unikalny indeks nicków: `social11.sql`, uzupełnienie nicków starych kont: `social12.sql`;
  bez wdrożonej funkcji logowanie nickiem pokazuje komunikat „niedostępne”, e-mail działa).
  Nowa osoba (bez `skibeen.seen`) z linku `#u/nick` widzi najpierw mapę;
  flaga `sessionStorage skibeen.rofresh` (ustawiana w `src/index.html`) sprawia, że „Wróć” i systemowe „wstecz” prowadzą na `start/` (`goStart` w `03-state.js`).
  `og.png` – obraz podglądu linku. Strona startowa linkuje manifest aplikacji (`../manifest.webmanifest`), więc „Dodaj do ekranu początkowego” zrobione na niej instaluje całą aplikację (start w katalogu głównym, nie na `start/`).
- `prawne/index.html` – statyczna strona z regulaminem, polityką prywatności i źródłami danych (kotwice `#regulamin`, `#prywatnosc`, `#zrodla`;
  tylko po polsku, szkic z polami `.todo` do uzupełnienia danymi administratora).
  Linki do niej: stopka Ustawień (`settingsCard` w `10d-settings-tour.js`), formularz rejestracji w aplikacji (`#ltos` w `10b-social.js`, pokazywany przez przełącznik `#lsw` w `10g-account-stats.js`) i na stronie startowej (stopka plus `#ltos` w dialogu rejestracji, teksty PL/EN/DE/IT w `T`).
  Service worker pomija ścieżki `start/` i `prawne/` (inaczej dostają powłokę aplikacji);
  nowa osobna podstrona potrzebuje takiego samego wyjątku w `src/sw.js`.
  Zmieniając dane, które aplikacja zbiera, lub usługi zewnętrzne, zaktualizuj tę stronę.
- `tools/sprawdz_wspolrzedne.ipynb` – notatnik Colab do porównania współrzędnych z OSM.
- `tools/trasy_trudnosc.ipynb` – notatnik Colab: km tras wg trudności z OpenSkiMap (PL/CH/IT/AT).
- `miejsca/` – publiczne strony miejsc dla Google (generuje `tools/seo.mjs` wołany z `build.mjs`, nie edytuj): `miejsca/narty/<slug z nazwy>/` i `miejsca/szlaki/<id huba bez h->/` (adresy mają być stałe), indeks `miejsca/`, `sitemap.xml`, `robots.txt`; bez hubów filmowych (`fo`) i Scranton. Przycisk prowadzi do `/?p=<id>` (`PLINK` w `17-app-init.js`: ustawia tryb, pomija „Od czego zaczynasz?”, otwiera kartę). SW pomija `miejsca/`.
- Źródło wejścia: `skibeen.src` w localStorage (utm_source, `?src=`, domena odsyłająca; ten sam fragment w `03-state.js`, `start/index.html`, `tools/seo.mjs`), po zalogowaniu raz do `signup_src` (`attachUser`, tylko konta założone w ostatnich 3 dniach). Link z bio: `mountained.pl/start/?src=tiktok`.

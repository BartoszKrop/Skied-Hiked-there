# Strona startowa i prawna

- Adresy `miejsca/`: `tools/adresy.json` (generuje build, commitować) pamięta opublikowane adresy; po zmianie nazwy powstaje przekierowanie. Id huba/ośrodka i kolejność `hikes` nie mogą się zmieniać.

- `start/` – strona startowa pod link z bio (wygląd v1046). Pierwszy ekran: hasło, plakietki na szczytach (`.pk`), ten sam obraz zima/lato co ekran startowy aplikacji (kopia CSS/SVG z `src/index.html`, przy zmianie tam popraw i tu), jeden pełny przycisk „Zaznacz pierwsze miejsce” (→ `../`, nowa osoba dostaje pierwsze wejście z `16h-wejscie.js`; kliknięcie zdejmuje `skibeen.haveacct`, żeby porzucone „Zaloguj z…” go nie pominęło) i „Mam już konto”.
  Niżej trzy pasy z powodami (`.why`): `sezon-<język>.webp`, `trasa.webp` (cała trasa z apki bez terenu; liczby obok muszą się z nią zgadzać: km, punkty, łańcuchy), `koszty-<język>.webp` (ekrany z `tools/ekrany.py` na przykładowych danych; całe ekrany, nic nie ucinać; po dużej zmianie wyglądu Statów lub kosztów zrób nowe), na końcu drugi obraz z przyciskiem. Teksty PL/EN/DE/IT w `T`, język w `#lang`. Czcionki Barlow z `../fonts/` (`start/fonts/` zostaje dla `tools/og.py`).
  Logowanie, rejestracja i Google/Discord są w jednym dialogu `#lg` w dwóch trybach (`setReg`;
  bezpośrednio do Supabase Auth REST: `/auth/v1/token`, `/auth/v1/signup` z `data.nick`, RPC `nick_free`;
  teksty w `T`). Logowanie przyjmuje e-mail albo nick (bez „@” → funkcja Edge `login-nick`, kod w `supabase/functions/login-nick/index.ts`, wdrażana ręcznie przez właściciela: `supabase functions deploy login-nick --no-verify-jwt`;
  to samo w `pw` w `10g-account-stats.js`, sesja przez `setSession`;
  unikalny indeks nicków: `social11.sql`, uzupełnienie nicków starych kont: `social12.sql`;
  w tym samym dialogu przyciski Google i Discord (tylko włączone w `/auth/v1/settings`; przejście na `/auth/v1/authorize` z `redirect_to` = katalog główny, aplikacja odbiera sesję i prosi nowe konto o nick – `oauthNick` w `10l-google.js`);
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
- `miejsca/` – publiczne strony dla Google (generuje `tools/seo.mjs` z `build.mjs`, nie edytuj): `miejsca/narty/<slug z nazwy>/`, `miejsca/szlaki/<id huba bez h->/` i pojedyncze szlaki `miejsca/szlaki/<hub>/<slug nazwy szlaku>/` (adresy mają być stałe), indeks `miejsca/` z kotwicami krajów, `sitemap.xml`, `robots.txt`; bez hubów filmowych (`fo`) i Scranton. Mapa: wspólny `miejsca/mapa.js` (MapLibre + OpenFreeMap doczytywane, gdy mapa wjedzie w ekran; punkty szlaków tylko z `ll`, numery i kolory trudności jak na liście). Wygląd jak w aplikacji: Barlow + Barlow Condensed, kolory trybu (szlaki i indeks = lato, `body.s`; ośrodki = zima, `body.w`), jasny/ciemny wg systemu. Przyciski prowadzą do `/?p=<id>` (`PLINK` w `17-app-init.js`). SW pomija `miejsca/`.
- Współrzędne szlaków (`ll`): `tools/szlaki_wspolrzedne.ipynb` (Colab, Nominatim) → `szlaki_ll.json` → `python3 tools/szlaki_ll_import.py szlaki_ll.json`; zasilają mapy na stronach i mapę huba w aplikacji (`openHubMap`).
- Źródło wejścia: `skibeen.src` w localStorage (utm_source, `?src=`, domena odsyłająca; ten sam fragment w `03-state.js`, `start/index.html`, `tools/seo.mjs`), po zalogowaniu raz do `signup_src` (`attachUser`, tylko konta założone w ostatnich 3 dniach). Link z bio: `mountained.pl/start/?src=tiktok`.
- Strony `miejsca/` (`tools/seo.mjs`, styl i skrypty w `src/miejsca/`, wspólne pliki zamiast kopii w każdej stronie): jasne domyślnie; ciemne tylko przy `skibeen.theme` = dark/auto (`THEME_SNIP`). Kolejność: okładka (`okladka` z `05b-sceny`), „@nick poleca”, nazwa, „Też tu byłem” (jedyny pełny przycisk) i „Planuję”, mapa (zimą trasy z `pistes/`), trasy albo „Od czego zacząć”, niżej opis, szlaki, okolica, ścieżka. Wysokości nie pokazujemy (tylko w nazwie).
  - Polecający: `?od=nick` w adresie (`REC_SNIP`: tylko `[a-z0-9_-]{3,20}`, wstawiany jako tekst). Aplikacja sama nie dopisuje `od` do linków.
  - Przyciski zostawiają `skibeen.mark` = `{p, h, s}` i otwierają `/?p=<id>`; zapisuje `markApply` (`16h-wejscie.js`): bez konta przy starcie, z kontem po wczytaniu jego danych. Niczego nie kasuje; sam link bez kliknięcia niczego nie zaznacza.
  - Liczba szlaków (nagłówek, tytuł, opis, filtry, dane strukturalne, indeks) = `liveN` w aplikacji: bez połączeń „A – B” (`trails()` w `seo.mjs`). Połączenia mają osobną sekcję „Trasy między punktami” ze znakiem ↔ zamiast numeru i własne strony; adresy nadaje się wspólnie, więc kolejności `p.T` nie zmieniaj.
  - Lubiane trasy: liczby z `get_run_favs` (Supabase, bez logowania); bez serc trzy najdłuższe z nazwą.
  - Obrazy linków `podglady/` (okładka z nazwą; szlak ma obraz swojego miejsca): po dodaniu lub zmianie nazwy miejsca `npm run build`, `python3 tools/podglady.py`, potem ship; do tego czasu sama okładka.

- Współrzędne szlaków bez `ll` (`tools/geocode.py`, workflow `geocode.yml`): codziennie ok. 1500 zapytań do Nominatim, kolejność wg liczby szlaków w kraju (reszta świata na końcu); wynik w `tools/ll.json`, do `data.js` przez `python3 tools/geocode.py --apply` + ship.
- Góra strony miejsca w 3D (`src/miejsca/gora.js`): teren i trasy na okładce, dane z `#map[data-m]`; rysowana okładka zostaje, dopóki teren się nie wczyta, i przy braku WebGL2, oszczędzaniu danych albo sieci 2G. Biblioteka mapy wspólna z `mapa.js` (`window.mapLib`, własna kopia z `lib/`, przy zmianie wersji zmień też tam).
- Obrazy linków w 3D: `tools/podglady3d.py` w GitHub Actions (`podglady3d.yml`, raz w miesiącu, ręcznie i po zmianie skryptu) robi zdjęcie góry strony (`window.__OG` w `gora.js`) → `podglady/<adres>.jpg`, spis `podglady/3d.json`; wszystkie miejsca i cele w Polsce z pinezką. Do czasu wykonania zostaje rysowana okładka. `tools/podglady.py` (okładki) uruchamiaj tylko dla nowych miejsc, bo nadpisałby zdjęcie 3D przy zmianie nazwy; wtedy Actions zrobi je od nowa.

- Strony `/miejsca/`: okładka z górami (przycisk „Mapa” zamienia ją w mapę z numerami, wczytywaną po stuknięciu), nazwa, opis, małe przyciski, średnia ocen (`#ops`, RPC `get_hike_opinions`), potem szlaki jako wiersze. Do trzech opinii z `get_public_opinions` (`social26.sql`, baza nie wysyła nicków; bez tej funkcji widać same oceny), zawsze jako „Anonim” (decyzja właściciela 27.12, `prawne/index.html` pkt 11).
- Liczenie wejść: GoatCounter `kropek77` (`GC` w `10g-account-stats`, zdarzenia `track()`; osobny znacznik w `start/index.html`). Strony `miejsca/` nie są liczone.

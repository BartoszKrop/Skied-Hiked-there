# Mountained (Skied there / Hiked there)

Strona statyczna, deploy z gałęzi `main`. Źródła w `src/`; `index.html`, `sw.js`, `assets/` w katalogu głównym **generuje build** (nie czytaj, nie edytuj).

## Tryb pracy: jak najmniej czytania
1. Znajdź: `python3 tools/f.py -s "wzorzec"` (trafienia z numerem linii i nazwą funkcji), potem `python3 tools/f.py nazwa` (sama funkcja; olbrzymia pokazuje spis części). Spis pliku: `f.py -l 16b`, reguły CSS: `f.py -c .klasa`. `Read` tylko z `offset`/`limit`, nigdy całych plików.
2. Dokumentacja: otwórz tylko plik z tabeli niżej, którego dotyczy zmiana, a najlepiej `grep -n słowo docs/*.md`. Przy drobnej poprawce nie otwieraj żadnego.
3. Edytuj tylko `src/`. Zmiany hurtowe jednym skryptem pythona.
4. Opublikuj jednym poleceniem: `tools/ship.sh "opis zmiany"` (format, podbicie `APPV`, build, test zima+lato, commit, push). Nie buduj i nie testuj po każdej edycji.
5. Po `ship.sh` nie czytaj diffów ani nie sprawdzaj ponownie. Odpowiedź dla właściciela: 1–3 zdania.
6. Bez subagentów, zrzutów ekranu tylko gdy zmienia się wygląd (`tools/ekrany.py`, tylko zmienione ekrany).

## Zasady
- Zmieniaj tylko to, o co poproszono; wyglądu i zachowania innych miejsc nie ruszaj.
- **Kliknięcie nic nie przerzuca**: bez samoczynnego przewijania, zmiany zakładki, zoomu mapy czy powrotu na górę. Przy przebudowie przez `innerHTML` zachowaj `scrollTop` (wzory: `renderSheet`, `openFriends`, `pcRender(keep)`).
- Dwie mapy (SVG `12`/`13` i MapLibre `14`): zachowanie mapy zmieniaj w obu.
- Nie nazywaj lokalnych zmiennych `tr` (zasłania tłumaczenie `tr()`).
- Opisy miejsc uniwersalne (bez odległości od miejsc właściciela).
- **Ikony, nie emoji**: w interfejsie tylko liniowe ikony `IC` z `02-core.js` (te same co ikony wyjazdów), np. nawigacja `IC.plane`. Brakującą dorysuj do `IC` w tym samym stylu.
- Nowe dane lub usługi zewnętrzne: zaktualizuj `prawne/index.html`. Nowa osobna podstrona: wyjątek w `src/sw.js`.
- Nowy `social*.sql` (kolejny numer, idempotentny): przypomnij właścicielowi o uruchomieniu w Supabase → SQL Editor.
- Gdy właściciel pyta „co mogę zmienić / co jeszcze zrobić”: przypomnij listę z `docs/publikacja.md` (#PRZED-PUBLIKACJĄ).

## Kod
Zwykły skrypt (nie moduły): `src/js/NN-*.js` sklejane w kolejności nazw, funkcje globalne (też z `onclick`).
- `00-boot` tryb, `APPV` · `02b-bledy` zgłaszanie błędów · `02-core`, `04-logic` rdzeń · `03-state` stan, zapis, synchronizacja, `03b-kopia` kopia konta i scalanie
- `05-header`, `05b-sceny` grań, odciski, `05c-okladki` okładki wyjazdów, `05d-sceny-okien` rysunki w wyjazdach i usuwanie z „Cofnij”, `06-list` lista i filtry · `07`–`09` tier lista, grupy, staty (`09c-staty` krajobraz i ekran Rankingi, `09e-dni` Staty → Dni, `09f-szczyty` rysunki szczytów, `09g-ksiazeczka` korony)
- `10-share-social`, `10b-social` znajomi, `10c-widgets`, `10d-settings-tour`, `10e-opinions`, `10f-places-admin`, `10g-account-stats` konto i `renderStats`, `10h-health-import`, `10i-person`, `10j-db-import`, `10k-ai`/`10k-gust`/`10k-import-edit`, `10l-google`/`10l-merge`, `10m-obrazy` obrazy 9:16; `07b-recommend`, `09b-crowns`
- `11-sheet` karta miejsca i strona szlaku, `11b-edit-dlg`, `11c-routes` moja trasa, `11d-pins` pinezki (admin), `11e-skipass`, `11f-place-map` niska karta punktu, „wstecz”, mapa i układ pełnego widoku, `11g-porownaj` porównanie dwóch miejsc, `11h-strona` części stron, dolot mapy i plan dnia trasy, `11i-trasa-mapa` podgląd trasy na głównej mapie, `11j-podobne` „Podobne miejsca” · `13b-teren` wysokości terenu (jedno źródło `dem://`) · `12`–`14e` mapy (`14b` trasa, `14c` ślad, `14d` szczegół, `14e` trasy narciarskie, `14f` kolor krajów, `14g` szlaki piesze i trasa z mapy, `14h` góry w 3D, `14i` obrazy z 3D, `14j` linia trasy po szlakach, `14k` 3D na głównej mapie, `14l` kolor gór w 3D, `14m` film „Przejdź trasę” i postacie (`14m-narty` narciarz i snowboardzista), `14n` „Jestem na trasie”, `14o`–`14q` nagrywanie „Idę” i „Jeżdżę”, `14r` dni na nartach zjazd po zjeździe (`14r-dzien` dzień bez zjazdów, pasek sezonu), `14s` ślady na koncie, `14t` film z dnia, `14u` zapis dnia na szlaku, `14v` wędrówki na karcie miejsca i punktu, `14x` dolot do miejsca, `14y` miernik płynności dla admina) · `15-tabs-mode`, `15b-mgla` brak internetu
- `16-trips`, `16b` widok wyjazdu, `16c` narzędzia, `16d` plus z menu, `16e` wyjścia, `16f` kafelki, `16g` paragon, `16h` pierwsze wejście, `16i` pakowanie, `16j` nowy wyjazd, `16k` co teraz w wyjeździe i szybkie wyjście, `16l` „Gdzie jestem”, kropka położenia i „Jesteś przy punkcie”, `16m` zaproszenie z linku, `16n` mapa wyjazdu bez zasięgu, `16p` trasa z aplikacji w wyjeździe · `17-app-init`
- `src/app.css` style (rozmiary, rogi i kolory tylko ze zmiennych, wzorce na końcu pliku: `docs/ui.md`), `src/index.html` znaczniki, `src/sw.js` service worker, `lib/` biblioteki z wersją w nazwie (`docs/mapa.md`).

## Dane i teksty
- `data.js`: jedno miejsce w linii; zmieniaj przez `tools/data.py` (`load`/`save`/`places`). **Zmieniając nazwę szlaku, ustaw `on` = stara nazwa** (klucz pinezek, edycji, list i wyjazdów); nie usuwaj wpisów (oceny po indeksie), ukrywaj `del:true`.
- Tłumaczenia UI (klucz = polski tekst): `tools/add_translations.py plik.json` → `src/i18n/{en,de,it}.json` (nie czytaj; build robi z nich osobny plik na język, ładowany przed aplikacją tylko dla wybranego języka). Opisy PL/EN: `tools/add_descriptions.py` (`--missing KRAJ`). `tools/translation/descriptions.json` nie czytaj; po jego zmianie `python3 tools/import_descriptions.py` → `src/desc/{en,it,de}.json` (nie czytaj; `DS_EN` ma pierwszeństwo).
- Nowy kraj w danych: `tools/countries.py`. Obraz linku: `tools/og.py`; strony miejsc: `tools/podglady.py` (po dodaniu miejsca, `docs/strona.md`).
- **Nowe cele, miejsca, pinezki: `tools/cele.py`** (dane i tłumaczenia z jednego pliku JSON), źródła współrzędnych: `docs/gdzie.md`, „Dane miejsc i celów”.
- **Przed dodaniem miejsca lub celu sprawdź dodane ręcznie w apce**: `tools/extra.json` (kopia z bazy co noc, `ovr:<hub>` → `addHikes`; świeżo dodane sprawdź w tabeli `extra_places`). `cele.py` odrzuca powtórki, a wpis z apki zastępuje nowym, zachowując indeks.

## Dokumentacja (czytaj tylko potrzebny plik)
| Plik | Temat |
|---|---|
| `docs/jak-to-dziala.md` | **całość po ludzku**: mechaniki, animacje, dlaczego (aktualizuj przy ich zmianie) |
| `docs/gdzie.md` | **gdzie czego szukać**: funkcje i sekcje CSS według tematu, podgląd w testach |
| `docs/mapa.md` | mapy, trasa sezonu, trasy szlaków |
| `docs/nawigacja.md` | plan nawigacji (wdrożone etapy 1 i 2), Strava |
| `docs/nagrywanie.md` | nagrywanie wędrówki i dnia na nartach: zasady, liczenie zjazdów, awarie |
| `docs/karta.md` | stan, wizyty, karta miejsca, oceny, lista, filtry |
| `docs/social.md` | znajomi, konto, karta osoby, import Apple Health/GPX |
| `docs/wyjazdy.md` | wyjazdy, koszty, wyjścia, poradnik, instalacja |
| `docs/statystyki.md` | statystyki, sezony, rankingi |
| `docs/ui.md` | decyzje o wyglądzie (v514+), cofnięte pomysły |
| `docs/supabase.md` | tabele, RPC, SQL, realtime |
| `docs/testy.md` | pułapki Playwright |
| `docs/strona.md` | `start/`, `prawne/`, logowanie |
| `docs/publikacja.md` | #PRZED-PUBLIKACJĄ |

## Aktualność (obowiązkowe)
Zmiana struktury, funkcji, bazy, flagi lub konwencji: w tym samym commicie popraw odpowiedni plik w `docs/` (krótko, usuń nieaktualne). Ten plik ma zostać krótki. Zwykłych poprawek nie opisuj. Nowa funkcja od ok. 15 linii: jednolinijkowy komentarz nad nią (pokazuje go `f.py -l`); przerobiony nieopisany fragment opisz przy okazji. Skrypt pisany drugi raz trafia do `tools/`.

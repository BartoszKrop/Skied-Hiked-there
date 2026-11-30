# Mountained (Skied there / Hiked there)

Strona statyczna na GitHub Pages (gałąź `main`, katalog główny). Kod źródłowy jest w `src/`, a pliki w katalogu głównym (`index.html`, `sw.js`, `assets/`) są **generowane** przez `npm run build`. Nie edytuj ich ręcznie.

## Struktura
- `src/index.html` – znaczniki strony; `<!--@CSS-->` i `<!--@JS-->` podmienia build.
- `src/app.css` – wszystkie style.
- `src/js/NN-nazwa.js` – kod aplikacji w kolejności ładowania. To zwykły skrypt (nie moduł ES): pliki są sklejane w jeden `assets/app.<hash>.js`, funkcje są globalne i wołane m.in. z atrybutów `onclick`. Podział jest tylko po sekcjach (nazwy `NNx-…`, litera utrzymuje kolejność; pierwsza linia każdego pliku to opis zawartości); żeby znaleźć funkcję, użyj `grep -n "function nazwa(" src/js/*.js`.
- `src/js/data.js` – baza miejsc (`const DATA = {...}`), ładowana jako osobny plik przed kodem.
- `src/js/01-i18n.js` – tłumaczenia EN/DE: klucze to polskie teksty interfejsu.
- `src/sw.js` – szablon service workera (`__VER__`, `"__ASSETS__"` wypełnia build).
- `start/` – strona startowa pod link z bio; trzy wejścia: „Zacznij bez konta”, „Zaloguj się” i „Załóż konto” (jeden dialog `#lg` w dwóch trybach, `setReg`; bezpośrednio do Supabase Auth REST: `/auth/v1/token`, `/auth/v1/signup` z `data.nick`, RPC `nick_free`; teksty PL/EN/DE/IT w `T`/`PLX`). Nowa osoba (bez `skibeen.seen`) z linku `#u/nick` widzi najpierw mapę; flaga `sessionStorage skibeen.rofresh` (ustawiana w `src/index.html`) sprawia, że „Wróć” i systemowe „wstecz” prowadzą na `start/` (`goStart` w `03-state.js`). `og.png` – obraz podglądu linku.
- `tools/sprawdz_wspolrzedne.ipynb` – notatnik Colab do porównania współrzędnych z OSM.

## Praca
1. `npm install` (raz), potem edycja plików w `src/`.
2. Podbicie wersji: `const APPV = "vNNN"` w `src/js/` (build bierze z niej też nazwę cache service workera).
3. `npm run build`, sprawdzenie w przeglądarce, commit zarówno `src/`, jak i wygenerowanych plików.

## #PRZED-PUBLIKACJĄ (lista do zweryfikowania, gdy właściciel zacznie publikować aplikację)
Jeśli właściciel zapyta „co mogę zmienić / co jeszcze zrobić”, przypomnij o tej liście. Nie jest widoczna dla użytkowników ani admina.
- Atrybucja map i danych: stopka Ustawień (`src/js/10d-settings-tour.js`, komentarz `#PRZED-PUBLIKACJĄ`). Atrybucja MapLibre w rogu mapy jest ukryta w CSS (`body.mlon .maplibregl-ctrl-attrib`), a wymagane przez licencje (OSM/ODbL, OpenMapTiles, OpenFreeMap, Mapzen/AWS Terrain) uznanie autorstwa jest tylko w Ustawieniach. Sprawdzić z prawnikiem lub w warunkach dostawców, czy to wystarcza.
- Nominatim (wyszukiwanie miejsc w zgłoszeniach): publiczny serwer ma limity użycia (ok. 1 zapytanie/s, wymagana identyfikacja aplikacji); przy większym ruchu potrzebny własny lub płatny geokoder.
- OpenFreeMap i kafelki terenu: sprawdzić warunki użycia przy większym ruchu.
- Polityka prywatności i regulamin (konta, Supabase, profile publiczne, notatki), zgody RODO, ewentualny baner cookies.
- Polityka prywatności: dopisek o wyjściach i czatach wyjść (`outings`, `outing_messages`).
- Zdjęcia, nazwy i znaki towarowe ośrodków oraz nazwa aplikacji (dostępność nazwy, znak towarowy).

## Aktualność tego pliku (obowiązkowe)
Gdy zmieniasz strukturę (nowy lub przeniesiony plik, funkcja, tabela/RPC w Supabase, nowy plik `social*.sql`, flaga, pułapka w testach, nowa konwencja), w tym samym commicie zaktualizuj odpowiednią sekcję tego pliku. Usuń też zapisy, które przestały być prawdziwe (np. znacznik `/*TEST*/` po cofnięciu). Nie opisuj zwykłych poprawek ani treści danych.

## Oszczędzanie tokenów (czytaj to przed szukaniem w kodzie)
- **Nigdy nie czytaj całych plików.** `data.js` (450 KB, praktycznie 1 linia!) i `01-i18n*.js` mają bardzo długie linie. Największe pliki kodu: `16b-trips-render.js` (56 KB), `16d-trips-fab.js` (41 KB), `10f-places-admin.js` (37 KB). Zawsze: `grep -n "function nazwa(" src/js/*.js | cut -c1-200`, potem `sed -n 'A,Bp' plik | cut -c1-600`. `Read` tylko z `offset`/`limit`. Pierwsza linia pliku mówi, co w nim jest: `head -1 src/js/*.js`.
- **Dane (`data.js`) czytaj i zmieniaj pythonem**, nie przez Read/Edit: `json.loads` po obcięciu `const DATA = ` i końcowego `;`, zapis `ensure_ascii=False, separators=(',',':')` plus `;`.
- **Tłumaczenia** dopisuj na końcu `01-i18n.js` jako `Object.assign(I18N.en, {...})` (klucz = polski tekst). Opisy miejsc EN: `DS_EN` w `01-i18n-ds-en.js` (id → tekst). DE/IT nie mają opisów.
- **Skrypty w `tools/` (używaj zamiast pisać od nowa):** `data.py` (`load`/`save`/`places` dla `data.js`), `add_descriptions.py` (opisy PL→`ds`, EN→`DS_EN` z JSON `{id:{pl,en}}`; `--missing [KRAJ]` listuje miejsca bez opisu), `add_translations.py` (tłumaczenia UI z JSON `{en:{pl:tekst}}`), `smoke.py` (test strony), `supabase-social345.sql`.
- **Nie buduj i nie testuj po każdej drobnej edycji** – jeden build i jeden test na zmianę.
- Zmiany robione hurtowo (np. opisy 40 miejsc) pisz jednym skryptem pythona, nie wieloma edycjami.

## Mapa kodu
- Dwa tryby: `MODE === "w"` zima (ośrodki `DATA.resorts` → `R`), `MODE === "s"` lato (huby `DATA.hubs` → `SUMMER.R`, szlaki w hubie, kategorie `ct` g/j/w/k). `setMode()` w `15-tabs-mode.js`.
- **Dwie mapy**: stara SVG (`12-map.js`, `13-map-terrain.js`, kliknięcie → `tapAt`) i nowa MapLibre (`14-map-maplibre.js`, kliknięcie → `ML.on("click")`). Zmiany zachowania mapy rób w obu. Mini lista przy kilku kropkach: `tapPick(ids, x, y)`.
- Stan użytkownika: `03-state.js` (`visits[id]` = `newEntry('v'|'p')`: s, stays, r, n, done{}, sz{}, hr{}, hp{}, hn{}; ustawienia, localStorage, synchronizacja z Supabase). Okładki wyjazdów (kolor/ikona) są per konto: `TCOV[idWyjazdu] = {c, e}` w `profiles.data.tcov` (localStorage `skibeen.tcov`); wspólne `t.cover` to tylko stara wartość startowa (`myCover`/`tripCover` w `16c-trips-tools.js`). Powiadomienia o wyjazdach pokazują tę okładkę w ikonie (`nIcon(kind, ref)`).
- Oceny: `RATE[MODE][id] = {a, n}` (miejsce), `RATEH[hubId][hikeIdx] = {a, n}` (szlak), `rateOf(id)`. Oceny hubów latem ukryte flagą `HUBRATE=false` (`02-core.js`, `rateOn()`).
- Karta miejsca: `11-sheet.js` (`openSheet`, `renderSheet`, `noteUi`, szlaki `hikeOps`). Przy notatkach przycisk „Zapisz” (`.svbtn`; w ośrodku po prawej od gwiazdek, w szlaku obok zębatki, w hubie bez ocen pod notatką, obsługa w `17-app-init.js`): zapis i tak dzieje się na bieżąco przy pisaniu, przycisk tylko wymusza natychmiastowy zapis (`scheduleSave` + `flush`) i pokazuje „Zapisano ✓”. Lista i filtry: `06-list.js` (`passF0`, `fMinR`, `fMinN`, `fView`); chipy aktywnych filtrów i reset: `13-map-terrain.js`, `15-tabs-mode.js`.
- Pliki `10*` (eksport i social): `10-share-social` (GPX/KML, obraz do udostępnienia `shareCanvasBase`/`drawMapPanel`, `accountCard`), `10b-social` (znajomi `FRD`, `SOC`, skrzynka; w skrzynce przeczytane tylko 5 ostatnich; filtr kategorii Znajomi/Wyjazdy/Wyjścia (`NCAT`, `SOC.cat`); Obserwowani to pełny ekran: klasa `#acctov.full`, wpis w historii `{fov:1}` zamykany systemowym „wstecz”), `10c-widgets` (dropdowny, `dlgBox`, wybór daty), `10d-settings-tour` (Ustawienia, wycieczka), `10e-opinions` (`RATE`, `RATEH`, opinie), `10f-places-admin` (zgłoszenia, edycja miejsc, panel admina), `10g-account-stats` (konto, `renderStats`, zgłoszenie błędu). **`APPV`** jest w `00-boot.js`.
- Pliki `16*` (wyjazdy, wyjścia i start): `16-trips` (dane wyjazdów, waluty, pogoda), `16b-trips-render` (`renderTrips`), `16c-trips-tools` (ICS, mapa, nawigacja, podział kosztów), `16d-trips-fab` (przycisk Obecny wyjazd, szybkie akcje, wybór szlaku), `16e-outings` (wyjścia: `loadOutings`, `outForm`, `outOpen`, czat odpytywany co 7 s tylko przy otwartym oknie; filtr mapy/listy `OUTF` w `passF0`), `17-app-init` (`renderAll`, instalacja PWA, powitanie, `mapSearch`). Instalacja PWA: `instEnv`/`installInfo`/`instStepsHtml` rozpoznają system i przeglądarkę (UA) i dają kroki instalacji (osobne teksty = klucze tłumaczeń); pokazują je pasek `#instbar` (40 s po zakończeniu/odrzuceniu poradnika) i sekcja APLIKACJA w Ustawieniach (`instSettingsHtml` w `10d-settings-tour.js`, bez zależności od Supabase).
- Rankingi: `07-ranking.js`; statystyki: `09-stats.js`, `08-groups.js`; zimą między kafelkami a rankingami jest karta „Sezony narciarskie” (5 ostatnich, reszta pod „Pokaż wszystkie”; kolumna dni, gdy dodano dni; `seasOf`/`seBody` w `renderStats`, `10g-account-stats.js`; sezon X/X+1 = lipiec–grudzień X + styczeń–czerwiec X+1, ta sama reguła co `periodOptions`; wizyta bez miesiąca liczy się do sezonu kończącego się w jej roku), a „Pokaż na mapie” ustawia filtr `OUTF`; tłumaczenia: `tr()`, `I18N`, `I18P`.

## Supabase
- Tabele używane z kodu: `outings`, `outing_members`, `outing_meet`, `outing_messages`, `profiles`, `suggestions`, `extra_places`, `shared_trips`, `trip_invites`, `friend_requests`, `notifications`, `opinion_likes`, `hike_opinion_likes`, `admins`. RPC m.in. `get_place_ratings`, `get_hike_ratings`, `get_place_opinions`, `get_hike_opinions`, `get_friend_profile`, `get_community_stats`, `find_users`, `send_friend_request`, `join_trip`, `invite_to_trip`, `list_outings`, `create_outing`, `join_outing`, `respond_outing`, `leave_outing`, `delete_outing`, `send_outing_msg`, `nick_free`.
- `tools/schema-snapshot.sql` – zrzut struktury tabel z Supabase (30.11.2026), tylko do wglądu, nie do uruchamiania; bez funkcji, RLS i uprawnień. Po większych zmianach bazy poproś właściciela o nowy zrzut (Supabase → Table Editor/Schema).
- Zmiany bazy: pliki `social*.sql` w katalogu głównym (nowe numerujemy dalej). Właściciel uruchamia je ręcznie w Supabase → SQL Editor; po dodaniu nowego pliku przypomnij mu o tym. Wersje SQL są idempotentne (`create or replace`, `if not exists`).
- Flaga `profiles.show_notes` jest martwa (od `social6.sql` domyślnie true i ignorowana w `get_hike_opinions`): komentarze są zawsze publiczne, ale tylko do odhaczonych szlaków (`done`).
- Serwer zwraca profile znajomych w całości; ukrywanie (np. notatek do nieodhaczonych szlaków) robi UI, a przy opiniach publicznych – SQL.

- Odświeżanie na żywo (`social8.sql` dodaje tabele do publikacji `supabase_realtime`): jeden kanał `live-<uid>` w `socRealtime()` (`10b-social.js`) nasłuchuje `notifications`, `friend_requests`, `trip_invites` (→ `socLoad`), `shared_trips` (→ `loadShared`), `outings`/`outing_members` (→ `loadOutings`, tylko gdy lista widoczna, inaczej `OUT.stale`) i `outing_messages` (→ `outRefresh` otwartego wyjścia). `SOC.live` = kanał połączony; wtedy stare odpytywanie (powiadomienia 15 s, wyjazdy 20 s, czat 7 s) działa 3–4× rzadziej jako zapas. Oceny i dane znajomych (`profiles` – za duże do realtime) odświeża `liveSoft()` po powrocie do karty/fokusie, max raz na minutę.
- Wyjścia (`social7.sql`): latem dotyczą konkretnego szlaku (`outings.hike` = nazwa szlaku w hubie, wymagana w `create_outing`), zimą miejsca (ośrodki nie mają szlaków); wygasają dzień po terminie (czyszczenie w `list_outings`, bez crona); punkt zbiórki w osobnej tabeli `outing_meet` widocznej tylko dla przyjętych. „Zaproś innych na ten dzień”: wiersz „Wyjście publiczne: zaproś innych” pod szlakami dnia wyjazdu (`.tdout`, `outDayRow` i `outFromTrip` w `16e-outings`; po utworzeniu pokazuje „Wyjście publiczne”, dopasowanie po `trip_id` + dacie dnia) → `create_outing` z `ptrip`/`ptday`; osoby z wyjazdu (`shared_trips.members`) trafiają do wyjścia automatycznie, tylko właściciel wyjazdu.

## Testy (Playwright, szablon)
- Gotowy skrypt: `python3 tools/smoke.py "kod JS" [w|s]` (serwer, splash, `#wpick`, błędy strony). Ręcznie:
- Serwer: `(pgrep -f "http.server 8123" >/dev/null || (setsid nohup python3 -m http.server 8123 >/dev/null 2>&1 &))`.
- Strona ma splash 4 s: po `goto` czekaj ~6,5 s. Nakładka pierwszego uruchomienia `#wpick` blokuje kliknięcia – usuń ją w teście (`document.getElementById('wpick').remove()`). Nowa mapa (`ML`) w teście bywa niewłączona (CDN) – funkcje testuj bezpośrednio przez `page.evaluate`.
- Przycisk `#fabw` jest tworzony przez aplikację; stan sprawdzaj po `updateFab()`.

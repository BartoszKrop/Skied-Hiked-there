# Gdzie czego szukać (czytaj fragmentarycznie)

Dni na nartach (zjazdy, lista w karcie ośrodka, zapis dnia, rekordy): `src/js/14r-dni.js`; film z dnia 9:16: `src/js/14t-film-dnia.js`. Zapis dnia na szlaku: `src/js/14u-wedrowka.js`. Wędrówki na karcie miejsca i stronie punktu: `src/js/14v-wedrowki.js`.

**Olbrzymie funkcje** (`renderTrips`, `renderSheet0`, `m3Open`, `renderStats`, `openTripPicker`, `openAdmin`): `f.py nazwa` daje spis części z numerami linii, potem `sed` na jeden fragment.

Zasada: najpierw `python3 tools/f.py -s "wzorzec"` (plik, linia, funkcja), potem `python3 tools/f.py funkcja` albo `sed -n 'A,Bp' plik`. Numerów linii nie zapamiętuj (przesuwają się), szukaj po nazwie funkcji lub komentarzu sekcji.
Styl: `grep -n "komentarz sekcji\|#id\|.klasa" src/app.css`, potem `sed -n` na ten zakres. Reguły późniejsze w pliku nadpisują wcześniejsze (sprawdź ostatnią).

## Funkcje (plik → co)
| Temat | Plik: funkcje |
|---|---|
| Formularz logowania i rejestracji (znaczniki, pola `#lnick/#lemail/#lpass`) | `10b-social`: `accountCard` |
| Logowanie, rejestracja, przełącznik „Załóż konto” (`#lsw`), reset hasła | `10g-account-stats`: `bindAccount` (`pw`) |
| Panel „Profil i ustawienia”, sekcje | `10g`: `openAccount`, `setPages`, `setGo` · `10d-settings-tour`: `settingsCard`, `instSettingsHtml`, `bindSettings` |
| Przełącznik języka (PL/EN/DE/IT) | `10d`: `langBar` (klasa `.slang`) |
| Kolor przycisków, motyw | `10d`: `applyAccent`, `accSwatches` · `16-trips`: `applyTheme`, `syncBars` |
| Znajomi: lista, zaproszenia, powiadomienia | `10b-social`: `friendsCard`, `bindFriends`, `inboxCard`, `bindInbox`, `socLoad`, `nFmt` · `10g`: `openFriends`, `renderFriends` |
| Karta osoby (mapa, statystyki, listy) | `10i-person`: `openPerson`, `pcLoad`, `pcCalc` (dane), `pcBody` (treść), `pcRender` (ramka, zdarzenia, mapa), `pcList`, `pcMini` |
| Obrazy 9:16 na TikToka (sezon jako góry, odcisk ośrodka) | `10m-obrazy`: `obrGory`, `obrOdcisk`, `obrBtn` · okno `openShare` w `10-share-social` |
| Mapa na canvasie (karta osoby, obrazy do udostępnienia) | `10-share-social`: `drawMapPanel`, `loadGeo` · `10i`: `pcLandLoad` |
| Karta miejsca, szlaki, oceny | `11-sheet`: `openSheet`, `renderSheet0`, `hikeOps`, `catHtml` · edycja wizyt: `11b-edit-dlg` |
| Lista, filtry, sortowanie | `06-list`: `renderList`, `initListControls`, `matchR` |
| Mapy | `12-map` (SVG), `13-map-terrain`, `14-map-maplibre` (MapLibre), `14b` trasy, `14c` ślad |
| Góry w 3D | `14h-3d`: okno i karty `m3Open`, wejście `open3d`, układanie trasy `m3Route`, sąsiednie miejsca `m3Near`, kamera `m3Fly`/`m3Fit`, wygląd terenu `m3Style`, kolory `M3_PAL`; na głównej mapie `14k` (`m3mGo`/`m3mOff`), malowanie koloru `14l` (`m3fFala`, `m3fShader`); wyjazd `trip3d`, trasa `route3d` · mapa u góry karty: `11f` `pmStart` |
| Punkty i szlaki latem na mapach | `11f`: `pmPts`/`pmPt`, `pmSummer`, `pmTrails` · duża mapa: `14d` (punkty), `14g` (szlaki) |
| Moja trasa | lista, zapis, widok `11c-routes` (`rtView`, `rtBuild`; dodawanie i usuwanie punktu `rtTog`, `rtDrop`) · krążki, lista i panel `rtNo`, `rtRows`, `rtCard`, `rtMarks` · z dużej mapy `14g` (`trTap`, `trHoldBind`) · linia po szlakach `14j` (`rtLine`) · film „Przejdź trasę” `14m` (`wkPlan`, `wkOpen`) · „Jestem na trasie” `14n` (`naRead`, `naAt`, `naHint`) |
| Trasy narciarskie, ulubione | `14e-pistes`: `psTap`, `psToggle`, `psCard` · w 3D `m3Runs` |
| Gdzie jestem | `16l-tutaj` |
| Wygląd stron miejsca i szlaku, dolot, plan dnia trasy | `11h-strona`: `pgDet`, `pgNote`, `opRow`, `pgThumb`, `flyPlace`, `trGo`, `rtDay` · podgląd na mapie bez sieci: `tools/lot.py` |
| Nagrywanie „Idę” / „Jeżdżę” | odczyty, zapis i liczenie `14o-slad` (`nrStep`, `nrWalk`, `nrSki`) · w drodze `14p-nagrywanie` (`nrStart`, `nrPaint`, `nrAhead`, `nrDark`) · podsumowanie, zapis, lista, GPX, film `14q-podsumowanie` (`nrSum`, `nrSave`, `nrFilm`) · CSS `.nr…` |
| Statystyki | `10g`: `renderStats` · `09e-dni` Staty → Dni (`dnDays`, `dnTop`, `dnMap`) · `09g-ksiazeczka` + `09f-szczyty` · `09c-staty`: Staty → Rankingi `renderRank`/`rkData` · zakładka Tier lista `07-ranking` (`renderTiers`) |
| Grań, okładki wyjazdów, odciski ośrodków, wysokości szlaków | `05b-sceny` (`docs/ui.md`, „Klocki przebudowy”) |
| Wyjazdy i koszty | `16-trips`, `16b`–`16f` |
| Pakowanie | `16i-packs`: `renderPacks` |
| Nowy wyjazd | `16j`: `newTrip`, `tripInvite` |
| Logowanie | `10b-social`: `loginCard` · `10g`: `openLogin`, `bindAccount` |
| Brak internetu | `15b-mgla`: `mglaDraw` |
| Dolny pasek, zakładki, tryb zima/lato | `15-tabs-mode`: `NAVG`, `show`, `setMode` · plus: `16d` `fabActs` |
| Start aplikacji, instalacja, powitanie | `17-app-init`, `00-boot` (`APPV`) |
| Tłumaczenia UI | teksty `src/i18n/*.json` (dopisuj przez `tools/add_translations.py`), logika `01-i18n.js` (`tr`, `I18P`, `I18C`) |
| Import Apple Health/GPX | `10h-health-import` |

## Dane miejsc i celów (gotowe narzędzia, nie pisz skryptów od nowa)
| Zadanie | Polecenie |
|---|---|
| Co już jest w okolicy | `python3 tools/cele.py -p siusi` (nazwa, kraj albo `x1,y1,x2,y2`) |
| Nowe cele, miejsca i pinezki z tłumaczeniami | `python3 tools/cele.py plik.json` (wzór pliku w nagłówku skryptu) |
| Współrzędne | 1. `tools/ll.json` (nocne geokodowanie, wynik nie zawsze dobry: sprawdź) · 2. stacje kolejek: `python3 tools/wyciagi.py nazwa` · 3. szczyty i schroniska: wyszukiwarka ograniczona do Wikipedii, kilka nazw w jednym zapytaniu, współrzędne są od razu w wynikach. Nominatim i Overpass są niedostępne z powłoki Claude |
| Czy pinezki leżą przy szlaku | `node tools/szlaki_test.mjs IT` |
| Czy działa w 3D | `python3 tools/test3d.py h-seceda s` |

## CSS (`src/app.css`: reguły jednego selektora `python3 tools/f.py -c .klasa`, obszar po komentarzu sekcji)
| Temat | Szukaj |
|---|---|
| Karta osoby | `karta osoby (10i-person.js)`, selektory `#pc`, `#pcbg` |
| Panel „Profil i ustawienia” | `#acctov`, `v528: ustawienia`, `profil i ustawienia: karta profilu`, `.setf`, `.sbox`, `.slang`, `.prow` |
| Logowanie | `#acctov .lg`, `.lgi`, `.lin` |
| Znajomi, Obserwowani | `znajomi: chipy`, `Obserwowani:` |
| Karta miejsca / szlaków | `arkusz`, `#sheet`, `karty szlaków`, `.hike` |
| Wyjazdy, koszty | `wyjazdy`, `koszty wyjazdu`, `#trips` |
| Nagłówek, liczniki | `/* header */`, `#hstats` |
| Motyw jasny/ciemny | `motyw jasny`, zmienne `--bg --bg2 --text --mute --line --glass --accent` |

## Dokumentacja i testy
- Opis zachowania obszaru: tabela w `CLAUDE.md` → jeden plik `docs/`; wybieraj `grep -n słowo docs/*.md` zamiast otwierania.
- Podgląd wyglądu karty osoby bez konta: w Playwright ustaw `PC` na sztucznych danych (`PC.open=true; PC.u="x"; PC.mode="w"; PC.d={visits:{<id miejsca>:{s:"v",stays:[{y:2024,m:2,d:3,km:40,vm:60}],r:4}},hvisits:{}}; PC.cnt={followers:1,following:1,is_public:true}; pcBox().classList.add("on"); pcRender()`), potem jeden zrzut. Panel ustawień: `openAccount()` (po ~1 s).
- Zrzut tylko, gdy zmienia się wygląd; jeden, wycięty. Publikacja: `tools/ship.sh`; sama dokumentacja: zwykły commit bez `ship.sh` (bez podbicia wersji i buildu).

## Karty cech i podobieństwo („Podobne miejsca”)
- `tools/cechy.py` (Actions `cechy.yml`, parametr: `tatry`, id huba albo kody krajów; kraje idą przez `tools/cechy_kolejka.sh`, push `tools/cechy.zam` też uruchamia) → `tools/cechy/<region>.json`: droga od parkingu lub przystanku, trudność, łańcuchy, przepaście, widok, woda, las, popularność. Tylko cele ze współrzędnymi.
- `tools/podobne.py tatry "Kościelec"`: najbardziej podobne cele; wagi w `OSIE`. Łączy pomiary z `tools/cechy/<region>-wiedza.json` (oceny AI: rodzaj miejsca, skała, łańcuchy, ekspozycja, spokój; `pomin` = tylko dla wspinaczy lub z przewodnikiem). Położenie się nie liczy. Wyniki: projekt, `rekomendacje-gust-koncepcja.md`.
- `tools/narty/cechy.py` (Actions `narty.yml`): km, kolory i szczyt z aplikacji (nadrzędne), reszta (wyciągi, dół, brakujące kolory) z OpenSkiMap → `tools/narty/pomiary.json` .
- `tools/narty/podobne.py "Livigno"`: najbardziej podobne ośrodki; łączy `pomiary.json` z `wiedza.json` (oceny AI: widoki, różnorodność, spójność, śnieg, tłok, klimat, freeride, klasa). Dwie ligi (`liga`): alpejska (Alpy, US, CA, JP, ES, AD) i reszta świata. `--zapisz` → `src/podobne-narty.json` (build scala z `podobne.json`), w aplikacji „Podobne ośrodki” (`simResorts` w `11j`). Nowy ośrodek: przebieg `narty.yml`, ocena w `wiedza.json`, `--zapisz`.

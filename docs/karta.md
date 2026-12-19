# Stan użytkownika, karta miejsca, lista, filtry

- Gesty karty na telefonie (`sheetSwipe` w `11-sheet.js`): w dół zamyka, na stronie szlaku w bok = poprzedni/następny. Linia trasy animuje się raz (`trvGrow`).

- Dwa tryby: `MODE === "w"` zima (ośrodki `DATA.resorts` → `R`), `MODE === "s"` lato (huby `DATA.hubs` → `SUMMER.R`, szlaki w hubie, kategorie `ct` g/j/w/k).
  `setMode()` w `15-tabs-mode.js`.
- Stan użytkownika: `03-state.js` (`visits[id]` = `newEntry('v'|'p')`: s, stays, r, n, done{}, sz{}, hr{}, hp{}, hn{};
  `stays[]` = `{y, m, d}` (rok, miesiąc, dni narciarskie), po imporcie z Apple Health także `km`, `vm` (max km/h) i `dl:[{t:"RRRR-MM-DD", km, vm}]`, zachowywane przez `stayKeep` w `migrate`;
  ustawienia, localStorage, synchronizacja z Supabase). Okładki wyjazdów (kolor/ikona;
  8 gotowych kolorów to odcienie koloru domyślnego: `CGRW` zima, `CGRS` lato, `cgrFor(t)`) są per konto: `TCOV[idWyjazdu] = {c, e, k}` (kolor obejmuje cały kafelek wyjazdu na liście i tło karty nagłówka (`tripCover` zwraca `g0`,`g1`,`bg`);
  `k` = własny kolor `#rrggbb` z kafelka 🎨 w oknie okładki: jeden wiersz 9 kafelków, po kliknięciu suwaki odcień/nasycenie/jasność (`covHex`/`covHsl`), bez natywnego input color, ma pierwszeństwo przed `c`;
  gradient do ciemniejszego odcienia liczy `covDark`) w `profiles.data.tcov` (localStorage `skibeen.tcov`);
  wspólne `t.cover` to tylko stara wartość startowa (`myCover`/`tripCover` w `16c-trips-tools.js`).
  Powiadomienia o wyjazdach pokazują tę okładkę w ikonie (`nIcon(kind, ref)`).
- Wizyty zimowe w karcie ośrodka: wiersz `.stay` (rok, miesiąc, dni) + wiersz `.stkm` (km przejechane, max km/h) – wszystkie sumy są edytowalne także dla wizyt z importu;
  `stayKeep` zachowuje `km`/`vm` również bez `dl`; podsumowanie pod wizytą (`hiStayDet`, `hiOwn` w `10h-health-import.js`) pokazuje edytowane `d/km/vm`, a lista dni z `dl` zostaje surowym szczegółem.
  Ponowny import nie rusza istniejących wizyt z `dl` (dodaje tylko nowe dni).
- Opisy: PL z danych (`ds`, `o` szlaku; `o` build wycina z `assets/data` do `assets/hdesc.<hash>.json`, pobieranego w tle od razu przy starcie – `HDESC` na końcu `11-sheet.js` uzupełnia `h.o` i odświeża otwartą kartę; kod, który czyta `h.o`, musi znieść jego brak przez pierwsze chwile); IT/DE i EN poza `DS_EN` z `src/desc/*.json` (`descTr`/`loadDesc` w `11-sheet.js`, klucz = skrót tekstu PL).
- Oceny: `RATE[MODE][id] = {a, n}` (miejsce), `RATEH[hubId][hikeIdx] = {a, n}` (szlak), `rateOf(id)`.
  Oceny hubów latem ukryte flagą `HUBRATE=false` (`02-core.js`, `rateOn()`).
- Karta miejsca: `11-sheet.js` (`openSheet`, `renderSheet`; w sekcji „Opinie” znajomi są pierwsi na zwykłej liście (`friendRows` w `opinionsHtml`; osobne `friendsHtml` tylko bez tej sekcji, np. po wizycie);
  latem `hikeOps`), a „Chcą tu pojechać/Planujecie razem” to jedna skromna linia pod przyciskami Byłem/Planuję (`friendWant` w `03-state.js`), `noteUi`, szlaki `hikeOps`);
  przycisk szarlotki 🥧 (`hkpie`, pole `sk` szlaku) pojawia się dopiero po „Byłem” przy szlaku, a stan jest wspólny dla wszystkich szlaków z tą samą chatą (`v.sz[sk]`).
  Wizyty zimą i notatki (ośrodek, hub, szlak) są tylko do odczytu: wiersz wizyty (`stayRoHtml`) i widok notatki (`noteView`) mają zębatkę (szlak: ołówek), która otwiera mini okno `editDlg` (`stayEdit` – rok, miesiąc, dni, km, max km/h, Usuń;
  `noteEdit`; plik `11b-edit-dlg.js`); zmiany zapisują się na bieżąco przy każdym wpisaniu/zmianie pola (przycisk „Zapisz” tylko zamyka okno), a każde zamknięcie (przycisk, Esc, tło) odświeża widok i wymusza zapis;
  nie ma „Anuluj”; nowa wizyta powstaje przy pierwszej zmianie w oknie (zasada: nic nie może zginąć, gdy ktoś wyjdzie bez klikania).
  Latem „Kiedy byłem” (rok/miesiąc) zostaje edytowane w wierszu.
  Etapy tras wielodniowych: sekcja szlaków z wpisami „Etap N: A → B” (min.
  3; dziś Camino Francés) dostaje pod nagłówkiem narzędzie „Zakres etapów” (`stageList`/`stageRangeHtml`/`stageApply` w `11-sheet.js`: od etapu – do etapu → Byłem/Planuję/Odznacz, zapis do `done`/`hp` jak przy pojedynczych szlakach;
  wybór zakresu w pamięci `STG`). Kolejność państw we wszystkich listach wyboru (filtr, powitanie, wybór celu wyjazdu) daje `ctryOrder(liczby)` w `06-list.js`: Polska, Szwajcaria, Włochy, Austria, Islandia, Norwegia, Nowa Zelandia, Kirgistan, Kazachstan, Kanada, Portugalia, USA, Gruzja, potem reszta wg liczby (Liechtenstein wymuszony po Chile, przed Rumunią);
  bez linii oddzielającej w filtrze miejsc (`ctryCnt`: zimą ośrodki, latem szlaki, nie huby).
  Lista i filtry: `06-list.js` (`passF0`, `fMinR`, `fMinN`, `fView`);
  chipy aktywnych filtrów i reset: `13-map-terrain.js`, `15-tabs-mode.js`.

- Małe ośrodki PL/CZ/SK i kontrola linków: `tools/osrodki_sync.py` (`geocode` → przejrzeć `tools/osrodki_nowe.json` → `import`; `links` → `tools/linki_raport.md`). Wymaga internetu, uruchamiane lokalnie.
- Podział tras wg trudności (zimą, karta ośrodka): pole `d` w danych = km `[zielone, niebieskie, czerwone, czarne]` (OpenSkiMap, dla PL/CH/IT/AT); `pisteTile(r)` w `11-sheet.js` rysuje pasek i procenty, bez `d` kafelka nie ma. Dane liczy `tools/trasy_trudnosc.ipynb` (Colab → `trasy_wynik.json`).
- Strona szlaku w aplikacji: rozwinięty szlak → klik w nazwę (`.hkn`) → `trvOpen(id, i)` (koniec `11-sheet.js`): ten sam `#sheet` z klasą `.trv`, widoczne tylko elementy `.trvk` (nagłówek `trvHead`: ←hub, kafelki, Mapa/Dojazd/Udostępnij), jedna karta szlaku rozbita na sekcje `.trvsec` (bez pudełek i nagłówków wersalikami, oddzielone liniami), pod nią `trvFoot` (mapka, profil, poprzedni/następny; pojedynczy przycisk na cały rząd); `trvClose` wraca na to samo przewinięcie. Na stronie: pasek koloru trudności, mała mapa `trvMap` (gdy `ll`), opinie w osobnym bloku (pusty stan, gdy brak), „Inne szlaki tutaj” (`trvOthers`, na dole arkusza). `trvUrl` liczy adres publicznej strony tą samą regułą co `tools/seo.mjs` (zmieniasz jedno – zmień drugie). Układ (v656): pasek (wstecz, licznik; `trvFix()` przenosi tu kółka „Byłem”/„Planuję” i zębatkę; admin ma w niej „Edytuj szlak” = `openHikeEdit`), tytuł, podtytuł z flagą, pigułki `.trvp` (trudność, czas, ocena, km/podejście/wysokość), opis, Byłem/Planuję, rząd `.trvpills` (Mapa, Dojazd, Udostępnij, Więcej informacji, trasa, kto, data), Opinie, mapka, poprzedni/następny, inne szlaki.
- Lista szlaków (lato, `renderHikeList`): wiersz ma `data-hi` (indeks szlaku); klik otwiera od razu stronę szlaku (`trvOpen`), a nie kartę huba.
- „Moja trasa” (`11c-routes.js`, dla wszystkich; PL, CH, IS, KG, NO, GB, CA, NZ: `RT_C`): zakładka „Trasy” zamiast „Połączenia”, kreator, zapis w `ROUTES` (`profiles.data.routes`), link do Mapy.com, „Przeszedłem” odhacza punkty; starty w `RT_STARTS`; punkty po nazwie. Kreator `.rtfull`: telefon pełny ekran, komputer mapa obok listy. Własna pinezka = klucz `!lon,lat` w trasie.
- Punkty i trasy (huby PL, alpejskie, IS, NZ, CA, NO, PT, KG): wpis w `hikes` z `rt: [nazwy punktów]` to trasa, reszta to punkty; szlak z własną nazwą (Weg, pętla, Perć) ma dodatkowo `own:1` i liczy się jak punkt; karta ma zakładki „Punkty i szlaki” / „Połączenia” (A – B, nieliczone), liczniki i tier lista liczą tylko punkty, `splitSync()` (`04-logic`) przenosi „Byłem” z trasy na punkty (`v.pm`). Nowe punkty dopisuj na końcu `hikes` (zapis jest po indeksie).
- **Priorytet lata: punkty** (szlaki też zostają). Nowe treści dodawaj przede wszystkim jako punkty.
- Dodawanie latem: `openAddSummer` (`10f`): „co” (punkt/szlak) + „gdzie” (istniejące miejsce albo nowe); zimą zostaje `openSuggest`. W obu oknach (punkt, szlak, istniejące i nowe miejsce, ośrodek) zawsze jest współrzędne + mapka (`xyHTML`/`xyWire`: klik lub przeciągnięcie pinezki, „Sprawdź po nazwie”); współrzędne trafiają do zgłoszenia jako `#xy:`.
- „Pinezki” (`11d-pins.js`, admin, ustawienia): uzupełnia `ll` punktów; zapis w `extra_places` `ovr:<hub>`, pole `ll` (po nazwie), czytane w `applyExtra`. „Pomiń” zapamiętane w localStorage `pinSkip` („Przywróć pominięte”), „Cofnij” usuwa ostatnio zapisaną pinezkę. Tryb „⚡ Uzupełnij automatycznie” (`pinAuto`): jak ręczne „Szukaj” i pierwszy wynik (bez wyniku pomija), 1 zapytanie na 1,2 s; reszta ręcznie.
- Widok ośrodka „Skipass” (test, zima; Ustawienia → Wygląd, `skibeen.sheetview`): `11e-skipass.js` klasyczny widok zimą układa `classicCard`, lato `summerCard` z mapką `miniMap` (klik → `openHubMap`; styl `#sheet.cl`/`.sm`), skipass przenosi gotowe elementy karty pod karnet i zakładki Ośrodek/Dziennik; Dziennik domyślny tylko przy konkretnych dniach. Zmieniając układ karty, sprawdź oba widoki.
- „Więcej filtrów”: sekcje Ośrodek / Opinie / Pogoda (CSS `#fextra`); selecty ukrywaj przez `ddShow()`, nie `style.display`. Długa nazwa w karcie: `fitTitle()`.
- Zdjęcia w widoku szlaku (`trvPhotos`, `11-sheet`): tylko z pinezką, do 8, pobierane w przeglądarce, brak wyników = brak paska. Kolejność: przypięte przez admina, główne zdjęcie artykułu Wikipedii pl/en (3 km), kategoria Commons miejsca (Wikidata P373), nazwa w opisie (3 km), reszta spod pinezki (600 m); odsiew `TRVPH_JUNK`, max 3 od autora. Admin: „Na początek” / „Ukryj” (`extra_places` `ovr:<hub>`, pole `ph`: nazwy plików). Pasek ma strzałki; klik = pełny ekran `trvZoom` (przewijanie z zatrzaskiem).
- Nazwy szlaków: bez dopisków w nawiasach; stara nazwa w `on` (klucz danych, porównuj `hkIs`), wysokość szczytu zostaje w nazwie.

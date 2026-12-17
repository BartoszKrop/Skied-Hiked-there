# Mapa

- Mapa i „Pokaż wszystkie”: `showAll` włącza się samo (`autoAll` w `03-state.js`) tylko gdy dane są wczytane i nic nie odznaczono;
  przy starcie z zapisaną sesją konta (`authPending`, klucz `sb-…-auth-token`) mapa nie pokazuje wszystkich miejsc, dopóki `attachUser` nie wczyta wizyt (`authReady` zdejmuje flagę też przy braku sesji, błędzie sync i po 10 s).
- Kolory pasków przeglądarki: `syncBars()` (`16-trips.js`, wołana z `applyTheme` i `setMode`) ustawia `meta theme-color` i tło `html` na bieżące `--bg` (zima/lato × jasny/ciemny);
  nagłówek i dolna nawigacja mają to samo `--bg` (ostatni blok `src/app.css`).
  Wersja v508 (stały pomarańcz u góry, granat na dole) została cofnięta w v510: na iOS 26 dawała pomarańczową poświatę nad mapą zimą.
- **Dwie mapy**: stara SVG (`12-map.js`, `13-map-terrain.js`, kliknięcie → `tapAt`) i nowa MapLibre (`14-map-maplibre.js`, kliknięcie → `ML.on("click")`).
  Zmiany zachowania mapy rób w obu. Mini lista przy kilku kropkach: `tapPick(ids, x, y)`.
  Stara mapa SVG pokazuje etykiety miejsc, w których nie byłeś, od z 8 (zima, `k` > 80), 10 (`k` > 30), 13 (reszta) lub 8 (lato);
  w MapLibre etykiety od 7 (reszta) i 6.5 (byłem/planuję/zaznaczone), a kolizje etykiet liczy ręcznie `13-map-terrain.js` (ważniejsze pierwsze).
  Etykiety na mapie używają `mname(r)` (`15-tabs-mode.js`: pole `mn` w danych = nazwa bez nawiasu, ustawione ręcznie tam, gdzie dodatek mało mówi;
  ważne dodatki jak „(Tatry)”, „(Zillertal)” nie mają `mn` i zostają;
  pełna nazwa jest w karcie/liście; nowe miejsce z nawiasem oceń tak samo);
  w MapLibre kolejność warstw to etykiety pod kropkami (`pu-l`, `pm-l`, potem `pu-p`, `pm-h`, `pm-p`), priorytet etykiety = zaznaczone > byłem/planuję > reszta, potem `k`;
  kolizje załatwia `text-variable-anchor` + `text-padding`.
- Wydajność MapLibre: etykiety miast przy kropkach znikają dzięki warstwom kolizji `pu-b`/`pm-b` (przezroczysta ikona 60×60 px przy każdej kropce, `minzoom` 5, tuż nad `wname`, więc układają się przed miastami, a po górach i wodach); `setFilter` i `setPaintProperty` z wyrażeniem zależnym od danych przeładowują kafelki, więc nie używać ich do ukrywania miast. `sw.js` trzyma bibliotekę MapLibre z jsDelivr w osobnym cache `lib-<wersja>`.
- Nazwy z podkładu (MapLibre, warstwy `city`/`peak`) wchodzą później niż ośrodki: stolice i największe miasta od 5, mniejsze miasta od ok. 8–9,5, miasteczka od 10,5, szczyty od 12,5.
- `14c-track.js` (**wyłączone** flagą `TRK_ON = false`, przycisk ukryty;
  pola `rid` w danych zostają): „Pokaż trasę” przy szlaku z polem `rid` (numer relacji OSM albo lista wariantów `[{l:"Bez kolejki",id:…},{l:"Z kolejką",id:…}]` z przełącznikiem w oknie;
  dziś 4 szlaki w Zermatt, bez wariantów; podkład domyślnie OpenFreeMap liberty, w Szwajcarii przełącznik na mapę swisstopo): `openTrack(rid, tytuł)` otwiera okno z osobną małą mapą MapLibre, geometria z API Waymarked Trails (`/api/v1/details/relation/<rid>`, współrzędne w EPSG:3857, `trkLL` zamienia na lon/lat) pobierana dopiero po kliknięciu;
  `rid` dopasowuje się ręcznie po sprawdzeniu nazwy i itinerary (nazwy w OSM są ogólne).
- `14b-map-route.js`: trasa sezonu na mapie (`SEAROUTE`, ważna tylko gdy `OUTF` to ten sam zbiór): numerowane ośrodki ze strzałkami w kolejności wizyt (`routeOrder`;
  MapLibre warstwy `rt-l`/`rt-a`/`rt-n` w `mlRoute`, stara mapa SVG `rtSvg`), `rtFit` dopasowuje widok;
  `rtBar` rysuje na mapie przycisk „✕ Wyjdź z sezonu” (`#rtx`, mały, w lewym dolnym rogu mapy;
  czyści `OUTF`/`SEAROUTE`), okno obrazka (`openShare`) zamyka też klik w tło, Esc i „✕” (`#shx`);
  „Pokaż na mapie” przy sezonie i przycisk „Obraz sezonu” (`openShare("period")`) są w `renderStats`;
  obrazek sezonu zimą pokazuje tylko dostępne kafelki (dni, km przejechane, max km/h), na mapie nazwy i strzałki między ośrodkami (bez numerów), a pod mapą listę miesiąc + ośrodek w kolejności.
- Wydajność, zasady: `vbHeavy` przy MapLibre liczy tylko stan kropek (bez zapisów do ukrytego SVG); `applyVB` woła `mlData(true)` po własnym `vbHeavy` (bez drugiego przebiegu); `mlTheme` pomija `setStyle`, gdy motyw/sezon/język się nie zmieniły (`mlSig`); teren (`dem`) ma kafelki 512 px, `maxzoom` 11 (4× mniej kafelków, cieniowanie nieco miększe); `sw.js` przycina cache kafelków co 100. zapis, nie przy każdym.
- Mapka huba (lato): przycisk „Mapa” obok „Więcej informacji” na karcie huba, połowa szerokości (`.hkmap`, tylko gdy któryś szlak ma pole `ll` = `[lon, lat]` celu trasy; dziś Zermatt i Zakopane) otwiera `openHubMap(r)` w `14c-track.js`: okno z mapą MapLibre z wyborem podkładu (standardowa OpenFreeMap; w Szwajcarii też topograficzna i zdjęcia swisstopo), numerowane punkty celów z nazwami (nazwy chowane przy nachodzeniu, `lay`), szara kropka huba, klik w punkt lub wiersz listy pod mapą otwiera opis (`closeOnClick:false`, inaczej klik mapy zamyka okienko); zoom własnym `wheel` (kółko, gładzik, szczypanie) plus przyciski +/−, widok z marginesem (`maxZoom` 13). Szlaki bez pewnego celu nie mają `ll`. Połączenia „A – B” nie są pokazywane na mapach (`onMap`/`MAP_LINKS` w `04-logic.js`; włączyć, gdy będą przebiegi tras).

- „Więcej informacji” (hub i szlak, lato) to zwykły link do wyszukiwania w Google; okno z Komoot/AllTrails itd. (`openHubLinks`) usunięto na prośbę właściciela (12.2026).
- W okienku punktu mapki huba nazwa jest linkiem: zamyka mapkę, rozwija ten szlak na karcie (`hkOpen`) i przewija do niego (`ix` = indeks szlaku w `r.hikes`).
- Service worker: MapLibre z jsDelivr w cache `sht-lib` (bez wersji aplikacji, odświeżany w tle); plik tłumaczeń (`assets/i18n-xx`) nie jest w SHELL, ale przy instalacji nowej wersji SW dociąga go dla języka znalezionego w starym cache (`oldLangs` w `src/sw.js`).
- Mapa szlaków huba (`openHubMap(r, focus)` w `14c-track.js`, style `/* mapa szlaków huba */`): punkty `ll` w kolorach trudności (#2fbf87/#e8a93a/#e0566a jak `.db0-2`), ✓ = byłem, przerywana obwódka = planuję, filtr trudności, lista pod mapą (1. klik = pokaż, 2. klik = otwórz na karcie), okienko z opisem (nazwa = link do szlaku na karcie; bez przycisków); przycisk „Na mapie” przy szlaku (`hkmap1`) otwiera mapę z tym szlakiem. Publiczne strony (`tools/seo.mjs`) używają tych samych kolorów, numerów i zachowania (klik w punkt = karta na mapie).

## Trasy szlaków (v586)
- Dane z Colaba `tools/szlaki_trasy.ipynb` (OSM Overpass + Open-Meteo) → `python3 tools/trasy_import.py szlaki_trasy.json` → `src/trasy.json` (klucz `idHuba|nazwa szlaku`: line, km, up, dn, mx, mn, prof, pk, wt); brakujące `ll` szlaku = najwyższy punkt trasy.
- Build kopiuje plik do `assets/trasy.<hash>.json` (`window.TRASY_URL`); aplikacja ładuje go dopiero przy stronie szlaku/mapie huba (`trasyLoad`, `trasa`, `trvRoute`, `trvProf` w `11-sheet.js`). Strona szlaku: kafelki długość/podejście/najwyższy punkt, profil, linia i znaczniki P/woda na mini mapie; mapa huba rysuje trasę wybranego szlaku. `seo.mjs` dodaje te kafelki na publicznych stronach.
- Przybliżenie dużej mapy (`14d-map-detail.js`, tylko MapLibre): od progu zależnego od rozrzutu punktów najbliższego huba (`hkZoom`, 8–9.4; Ustawienia → Mapa może włączyć ten podkład na stałe, `skibeen.mapdet`) `mlDet` podmienia styl na OpenFreeMap liberty z cieniowaniem w kolorach sezonu (`detColors`, zima: `DET_W`; zimą na wierzchu własne trasy i wyciągi); latem ścieżki z podkładu od zoomu 11 (`pathsEarly`: protokół `pth://` skleja ścieżki z 4 kafelków o poziom głębiej; trasy narciarskie od 9.4, obwódki i wyciągi od 10.4) i dochodzą kropki szlaków (`hk-*`; kolor = status, zawsze z nazwą; państwa, drogi i POI wycięte, miasta od zoomu 10.5, wsie od 11.5, ścieżki od 12 (`hkClean`)), a kropka huba znika, gdy punkty ma co najmniej połowa jego szlaków. Stuknięcie w punkt lub linię na dużej mapie otwiera stronę szlaku (`goHike`); dymek (`hkPopHtml`) został na mapce huba.
- Przejście hub ↔ punkty: `mlVeil` przykrywa podmianę stylu zdjęciem starej mapy i wygasza je, `hkFly` (warstwy `hk-a`, `hk-ah`) wypuszcza punkty z huba i przy oddalaniu zbiera je z powrotem; przy „ogranicz ruch” bez animacji. Przy „szczegółowa mapa: cały czas” styl się nie zmienia (`hkToggle`).
- Przebiegi na dużej mapie: warstwy `hk-c`/`hk-l` (od zoomu 11) z `TRASY`; pojawią się same po imporcie tras.
- Z bliska (lato) kropka huba znika, gdy hub ma choć jeden punkt z `ll`.
- Zimowe trasy (`14e-pistes.js`, od zoomu 9): linie z `pistes/<x>_<y>.json` (kafelki 0.25°), które z danych OpenSkiMap/OSM robi `tools/pistes.py` w GitHub Actions (`pistes.yml`, raz w miesiącu i po zmianie skryptu; po dodaniu ośrodków uruchomić ręcznie). Katalogu `pistes/` nie edytować.
- Zima z bliska ma w podkładzie las, rzeki, drogi i budynki (`winterNear`), teren do zoomu 13. Nasze warstwy trzyma na wierzchu `mlRaise` (lista `ML_TOP`; nową warstwę dopisz).
- Odhaczone trasy (kraje alpejskie i PL, `ALPS` w `tools/pistes.py` i `PS_CC`): menu ⋮ ośrodka (zima) → `psStart(r)` (albo przytrzymanie trasy, `psHoldBind`), stuknięcie w trasę zapisuje `RUNS[ośrodek|numer|kolor]` (`profiles.data.runs`), przycisk „Gotowe” kończy; poświata `ps-d` widoczna tylko w tym trybie. Nic nie liczy i nie zmienia wizyt.

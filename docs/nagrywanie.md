# Nagrywanie wyjścia: „Idę” (lato) i „Jeżdżę” (zima)

Kod: `14o-slad.js` (odczyty, zapis, liczenie, bez ekranu), `14p-nagrywanie.js` (ekran w drodze), `14q-podsumowanie.js` (podsumowanie, lista, GPX, film 3D). Flaga `NR_ON`. Test: `python3 tools/test_nagrywanie.py`.
Zasada: **nagranie nie może zginąć, a na mapę trafia dopiero to, co człowiek zatwierdzi w podsumowaniu.** Prowadzenie do celu zostaje w Mapy.com.

## Droga człowieka
1. Start (`nrGo`): kółko z kropką na mapie obok celownika (`#nrbtn`), „Zacznij nagrywanie” na karcie dzisiejszego dnia w aktywnym wyjeździe i w menu „Aktywny wyjazd”, panel „Gdzie jestem” → „Idę” albo „Jeżdżę”. Za pierwszym razem krótkie wyjaśnienie (ekran, bateria, gdzie leży ślad).
2. W drodze panel na mapie. Lato: szlak, następny punkt, czas, km, podejście, odhaczone punkty, tabliczki na rozejściach. Zima: mały panel (numer, trasa albo wyciąg z wynikiem ostatniego zjazdu, liczby, pauza); po wysunięciu uchwytu dziennik zjazdów i przerw oraz „Do kieszeni”. „Zakończ dzień” tylko w przerwie.
3. „Do kieszeni”: całkiem czarny ekran (mapa się nie rysuje); stuknięcie pokazuje na 3 s numer zjazdu (latem czas), powrót po przytrzymaniu. Ekran świeci (Wake Lock), więc GPS działa, a czarny obraz oszczędza baterię.
4. „Głos” (wyłączony na start): czyta rozejścia, punkty i numer zjazdu.
5. „Zakończ” → podsumowanie. Można wrócić do nagrywania, odłożyć na później, poprawić (punkty, liczba zjazdów, ośrodek) i zapisać.
6. Potem w „Moje nagrania”: film z przejścia, GPX, usuwanie.

## Odczyty GPS (`nrRead`)
| Sytuacja | Co robimy |
|---|---|
| dokładność gorsza niż 50 m | odczyt pominięty, „Słaby GPS” |
| pojedynczy skok (szybciej niż 12 m/s latem, 45 zimą) | czeka na następny odczyt: potwierdzi się → oba zostają, nie → skok wypada |
| stoję | drgania nie dokładają km: nowy punkt dopiero po 6–25 m (zależnie od dokładności); postój zapisany jako drugi punkt w tym samym miejscu, żeby czas marszu był prawdziwy |
| odczyt sprzed startu albo cofnięty zegar | pominięty |
| przerwa ponad 60 s | punkt z flagą przerwy, bez prostej kreski i bez km |

## Lato
- **Punkt**: droga (odcinek śladu, nie sam odczyt) przeszła do 60 m od celu (jezioro 200 m, bo pinezka jest na środku) albo do 60 m od najbliższego mu miejsca na szlaku, gdy pinezka leży obok szlaku (do 250 m, `nrPin`); wolniej niż 4,5 m/s (kolejka i auto nie odhaczają); wysokość z GPS, gdy jest, różni się o mniej niż 150 m.
- W „Idę” punkt odhacza się sam na liście wyjścia, z „Cofnij”. Na mapę i do Statów trafia przy „Zapisz”, z datą wyjścia; punkt już zaliczony dostaje kolejną datę.
- **Szlak i następny punkt**: graf `rnBuild` z okolicy, najbliższy odcinek i kierunek z ostatnich 25 m.
- **Rozejście**: do 120 m przed węzłem z co najmniej 3 drogami tabliczka dla każdej drogi oprócz tej, którą przyszedłem: strzałka, kolor, do dwóch najbliższych nazwanych punktów i czas (4,5 km/h + podejście, gdy znamy wysokość). Informacja, nie polecenie.
- **Przerwa** (zablokowany telefon): gdy oba końce leżą przy szlaku, droga szlakiem jest realna na ten czas (do 8 km/h) i nie dłuższa niż 3 × prosta + 300 m, luka jest uzupełniana po szlaku przerywaną linią. Jej km są podane osobno, a punkty na niej oznaczone „w przerwie”.
- **Przerwy** (`nrRests`): co najmniej 5 min w miejscu, pauza albo zablokowany telefon bez drogi. Postój przed ruszeniem i po dojściu (do 150 m od końca śladu) nie jest przerwą: czas wyjścia liczy się od ruszenia do dojścia.
- **Zapis dnia** (`14u-wedrowka.js`, `wdOpen`): ten sam ekran co na nartach (`skdPane`, `skdView`, `skdPics`). Pasek godzin to wykres wysokości w czasie z przerwami. Wyjście dzieli się na przystanki (start, punkty, przerwy, koniec) i odcinki między nimi (`wdPlan`); przerwa przy punkcie to jeden wiersz. Otwiera się z „Moje nagrania” po zapisaniu i z podsumowania („Zobacz dzień”).
- **Poza górami** (różnica wysokości do 120 m) tłem mapy i filmu jest zwykła mapa z ulicami i budynkami (`o3Ulice`), a nie 3D; ta sama mapa zastępuje góry, gdy teren się nie wczyta. Film włączony przed końcem rysowania tła czeka na nie do 20 s. Bez punktów z bazy krótkie wyjście nazywa się „Spacer”.
- „Trasy” na karcie miejsca: „Przeszedłeś …” przy trasie, której wszystkie punkty są w jednym nagraniu.
- **Gdzie widać wędrówki** (`14v-wedrowki.js`): karta miejsca, „Cele” → „Punkty i szlaki / Trasy / Wędrówki” (Trasy = plany, Wędrówki = to, co się odbyło) i „Twoje wędrówki” na stronie każdego punktu, przez który szedł ślad, też gdy nie był celem („tu o 08:35, przerwa 44 min”). Wejście ze strony punktu od razu wybiera go w zapisie dnia. Dni wpisane ręcznie (`hd`, pełna data) są pod spodem bez nagrania.
- Listy biorą skrót z opisu nagrania (`m.sum`, liczy `wdSum`: punkty z czasem i przerwą, kształt), więc nie wczytują śladów i działają na innych urządzeniach. Starsze nagrania przeliczają się po kolei w tle (`wdLoad`).
- Nazwa wędrówki = najwyższy punkt; gdy nazwa nie ma wysokości („Rysy”), decyduje wysokość ze śladu.
- Dojazd autem na początku i końcu (ponad 8,5 m/s przez co najmniej minutę) jest odcinany, z informacją.

## Zima (`nrSki`)
1. **Wyciąg** (spoza mapy: niżej): kolejne odczyty do 30 m od linii wyciągu z `pistes/`, postęp w jedną stronę przez co najmniej 55% długości, bez spadku wysokości. Bez wysokości z GPS decyduje prosta droga i spokojne tempo. Zjazd gondolą w dół nie jest zjazdem.
2. **Zjazd**: to, co między wyciągami. Gdy wyciągu nie ma w danych, dzieli wysokość (zmiana kierunku o 25 m). Liczy się od 20 m w dół i 150 m drogi. Postój w połowie nie dzieli zjazdu.
3. **Trasa**: cały zjazd dopasowany naraz (Viterbi): odległość od linii, kierunek i kara za skakanie między trasami, więc trasa równoległa 40 m dalej nie miga. Trasa jest zaliczona do zjazdu, gdy pokryto co najmniej 35% jej długości (min. 100 m) albo 500 m. Jeden zjazd może zaliczyć kilka tras, każdą raz.
4. **Przerwa**: gdy przed nią byłem wyżej o ponad 40 m, a dalej nie ma śladu, dochodzi 1 zjazd bez trasy („w przerwie”). Więcej nie zgadujemy; liczby można poprawić w podsumowaniu.
5. Auto i autobus: droga daleko od tras i wyciągów (250 m) nie jest zjazdem.
6. **Zapis**: dzień w wizycie ośrodka (`stays`): do dnia z importu dodaje km, do wizyty wpisanej ręcznie dodaje dzień i km (bez drugiego dnia, gdy dziś był już dopisany). Liczba zjazdów na trasach: `visits[id].rz = { "RRRR-MM-DD": { klucz trasy: ile } }`, widoczna na karcie ośrodka jako suma.

## Dni zjazd po zjeździe (`14r-dni.js`)
- Po „Zapisz” dzień (godziny, zjazdy, przerwy, liczba wyciągów) idzie do `localStorage` (`skibeen.skid`), a po zalogowaniu do tabeli `ski_days` (`social27.sql`, tylko właściciel). Wysyłka: po zapisie, po zalogowaniu przy starcie, po powrocie internetu i do aplikacji. Ślady (`recs`) nagrań i importu leżą w jednym magazynie IndexedDB (import: `mode: "i"`, poza „Moje nagrania”); na innym urządzeniu dzień znajduje je po czasie (`trkOfDay`).
- Dzień żyje razem z wizytą (`skdLive`: ten sam dzień w `dl` albo miesiąc wizyty). Usunięta wizyta go chowa, „Cofnij” oddaje, po 60 dniach znika też z konta. „Usuń zapis dnia” w zapisie dnia.
- Widać: karta ośrodka „Dni na nartach” (Wszystkie / Sezony / Lata) → zapis dnia (`skdOpen`); na dole Statów „Analiza jazdy”.
- Zapis dnia: mapa i pasek godzin zostają u góry, pod nimi zwarta lista zjazdów z cienkimi wyciągami. Kolejne zjazdy tą samą trasą to jeden wiersz „×4” (`skdGroups`). Przewijanie listy podświetla zjazd na mapie; kształt, liczby i wykres prędkości po stuknięciu, od 900 px szerokości od razu i w dwóch kolumnach.
- Mapa dnia (`skdView`): najpierw płaski rysunek z danych aplikacji (`skdFlat`, bez internetu), potem jedno zdjęcie gór w 3D zrobione poza ekranem (`skdShot3` → `o3Shot`), a trasy leżą na nim jako SVG. Mapa 3D znika z pamięci, więc przewijanie nie obciąża telefonu. Nazwa wyciągu jest zgadywana z końców zjazdów (`skdGeo`), bez pewności zostaje sam czas.
- **Dzień z samymi sumami** (dawny import, `14r-dzien.js`, `skdLite`): `skdOpen` bez zapisu zjazdów pokazuje góry z trasami całego ośrodka, km, prędkość, miejsce w sezonie i „Dołóż zjazdy” (ponowny import tego samego pliku). Pasek dni sezonu (`skdStrip`) jest w obu oknach i przechodzi między dniami.
- Mapa, góry i film pokazują ośrodek, w którym leżą zjazdy (`skdAt`), nawet gdy dzień jest zapisany w sąsiednim. Trasy ośrodka są blado w swoich kolorach (białe ginęły na śniegu).
- „Film z dnia” (`14t-film-dnia.js`): płótno 1080 × 1920 z tego samego zdjęcia, nagrywane w telefonie w czasie oglądania (`MediaRecorder`, mp4, w starszych przeglądarkach webm); nic nie idzie na serwer. Najwyżej 30 s: pierwszy przejazd trasą w całości, powtórki 0,3 s z „×4”, wyciągi 0,2 s. Ukryta karta wstrzymuje nagranie. Bez `MediaRecorder` film da się tylko obejrzeć.
- Import (`hiRuns` w `10h`): GPX, trasy z export.zip (czytane po jednej przy liczeniu) i `MapRoutes` z .db → `nrDay` → te same wiersze (`src: gpx`). Kilka plików dnia się dokłada, ten sam czas się pomija, własne nagranie ma pierwszeństwo. „Cofnij” zatrzymuje liczenie i oddaje stare dni (`hiRunsBack`).
- Pod górę poza liniami wyciągów też jest wjazdem (`nrClimbs`: ≥50 m, ≥90 s, <7 m/s), także podchodzenie z nartami (decyzja właściciela).
- Dzień trwa od pierwszego wjazdu do ostatniego zjazdu (`skdSpan`): dojazd i zapomniane „Zakończ” się nie liczą. Przerwa jest tylko między zjazdami (decyzja właściciela): tę przed pierwszym i po ostatnim ucina `skdTrim` przy odczycie, także w dniach zapisanych wcześniej.
- Dzień przeniesiony do innego ośrodka (edycja importu, połączone ośrodki): zapis idzie za wizytą (`skdHeal`).
- Postoje (`nrStays`: ≥2 min w promieniu 50 m) nie wliczają się do czasu zjazdu. Przerwy na nartach (`nrBreaks`, `NR_BRKW`): ręczna i sama (≥15 min, decyzja właściciela; krótsze w dawnych zapisach chowa `skdTrim`); do 15 min przed wjazdem to kolejka, na wyciągu to stojący wyciąg.
- Ręczna przerwa: co 60 s i po każdym powrocie do aplikacji jeden odczyt, ruch >150 m ją kończy. Przy zgaszonym ekranie strona nie działa, więc tego, co przejechane przed powrotem, nie ma.

## Ślady na koncie (`14s-slady-konto.js`, tabela `tracks`, `social28.sql`)
- Zakończone nagrania i ślady dni z importu wysyłają się same (`trkSync`: po zmianie, starcie, powrocie internetu i do aplikacji). Punkty spakowane bez strat, ok. 20 KB na dzień. Zmiana opisu nie wysyła punktów ponownie.
- Inne urządzenie dostaje najpierw same opisy (`far`), punkty dopiero przy otwarciu (`trkLoad`) i wtedy zostają na nim.
- Usunięcie zostawia na koncie pusty wpis `gone`, żeby inne urządzenia też usunęły. Ślady importu bez dnia sprząta `trkSweep`.
- Kto miał nagrania wcześniej, dostaje jedno pytanie (`trkAsk`), bo obiecywaliśmy, że ślad nie opuszcza telefonu. Wyłącznik w ustawieniach („Zapisuj ślady na koncie”) usuwa je z konta.
- Bez tabeli albo sieci nic się nie zmienia: ślady są w telefonie i tak mówi ekran (`trkLive`).

## Awarie
| Co się stało | Zachowanie |
|---|---|
| brak zasięgu | nagrywanie nie potrzebuje sieci. Przy starcie dociągane są szlaki albo trasy z okolicy; gdy ich zabraknie, ślad się zapisuje, a podsumowanie liczy punkty i zjazdy po powrocie zasięgu („Policz jeszcze raz”) |
| telefon zabił aplikację, padła bateria, odświeżenie | każdy przyjęty odczyt jest od razu w `localStorage` (`skibeen.nr`), co 40 trafia do IndexedDB (`sht-slady`). Po otwarciu: do 3 h nagrywanie rusza dalej z przerwą, później otwiera się podsumowanie |
| zablokowany ekran, inna aplikacja | GPS stoi (tak działają strony), po powrocie przerwa i jej uzupełnienie; Wake Lock wraca sam |
| Wake Lock niedostępny | jednorazowa rada: ustaw dłuższe wygaszanie |
| brak zgody na położenie | komunikat, nagranie czeka |
| pełna pamięć albo brak IndexedDB | ogon zostaje w `localStorage`, komunikat raz |
| druga karta z aplikacją | nagrywa tylko jedna (blokada `navigator.locks`) |
| zapomniane „Zakończ” | po 3 h bez odczytu pyta podsumowaniem; dojazd autem odcięty |
| północ, zmiana czasu | data = dzień startu, czas z odczytów GPS |
| bateria do 15% (Android) | ostrzeżenie raz |
| nagranie krótsze niż 100 m | „Za krótkie”, bez śmieci na liście |
| „Idę” włączone na nartach albo odwrotnie | podsumowanie ma „To był dzień na nartach” / „To była wędrówka” i liczy ten sam ślad drugim sposobem |
| podgląd cudzej mapy | start ukryty |
| zmiana lato/zima w trakcie | nagranie trzyma swój tryb |
| „Jestem na trasie” w tym samym czasie | działa razem; o punkty nie pyta, bo odhacza je nagranie |

## Dane i prywatność
Ślad leży w telefonie, a po zalogowaniu też na koncie (niżej). Safari bez dodania do ekranu początkowego może skasować ślady po 7 dniach bez otwierania strony, więc podsumowanie to mówi. GPX to pełny ślad: zawiera miejsce startu.

## Czego nie ma
- Nagrywania przy zablokowanym ekranie i powiadomień na nim: strona tego nie może, potrzebna aplikacja ze sklepu.
- „Wyślij do Stravy”: `nawigacja.md`. GPX, którego potrzebuje, już jest (`nrGpx`).
- Śladu u znajomych.

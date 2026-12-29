# Plan: nagrywanie i dni na nartach (wybór właściciela z rundy 2, 29.12.2026)

Do wdrożenia etapami. Makiety: artefakt `1b6fa65e-dda3-4f73-ab69-c8d9532369c4` (ekrany w `ekrany.js`, id wariantów w nawiasach).
Zasady z CLAUDE.md bez zmian. Po każdym etapie `tools/ship.sh`. Po wdrożeniu całości usuń ten plik.

Bez zmian: arkusz startu nagrywania, ekran „jeden zjazd” (prędkość kolorem), widok latem (poza mniejszymi rozmiarami).

## Poza planem (nie wdrażać)
**Przyciski na mapie.** Właściciel nic nie wybrał, koncepcja do zrobienia osobno (mocniejszym modelem, najpierw makiety).
Potrzeba: w prawym dolnym rogu i „Zacznij nagrywanie”, i zarządzanie obecnym wyjazdem, przy możliwie małej liczbie przycisków.
Stan: plus (`#fabw`, `16d`) jest tylko przy aktywnym wyjeździe i już ma w menu nagrywanie (`fabActs`); osobne `#nrbtn` stoi obok celownika.
Punkt wyjścia: jeden przycisk w rogu; z wyjazdem otwiera menu (nagrywanie na górze, większe), bez wyjazdu od razu nagrywa.

## Etap 1: dane zjazdów
- `nrSki` (`14o`) daje już zjazdy `D` (`t0,t1,m,vm,drop,runs,a,b`) i wyciągi `U`. Dziś `nrSaveW` (`14q`) zapisuje tylko km, vm i liczby tras.
- Nowa tabela `ski_days(user_id, place_id, day, src, t0, t1, lifts, runs jsonb, breaks jsonb)`, RLS tylko właściciel, nowy `social*.sql` (przypomnij o SQL Editor). Zjazd: `{s,d,m,dr,v,e0,e1,k}`, przerwa: `{t0,t1,hand}`.
- W `stays[].dl` tylko skróty `n` (zjazdy) i `dr`; dopisz do `stayKeep` (`03-state`), inaczej znikną.
- Czas zjazdu: przytnij początek i koniec do ruchu ponad 2,5 m/s (stanie pod wyciągiem to nie zjazd). Długi postój w środku zapisz osobno.
- Bez sieci dzień czeka lokalnie i wysyła się później. `prawne/index.html`: nowe dane na koncie.

## Etap 2: wykrywanie wyciągów i przerw
- Wyciąg z mapy (`nrRides`) zostaje: 30–45 m od linii, postęp w jedną stronę ≥55% długości. Postęp liczony wzdłuż linii, więc załamania trasy wyciągu są uwzględnione, o ile są w danych. Sprawdź testem z łamaną linią.
- **Nowe: wyciąg spoza mapy.** Poza liniami wyciągów: w górę ≥50 m przez ≥90 s, bez zejścia o więcej niż 15 m, wolniej niż 7 m/s (auto odpada) → „Wyciąg (brak na mapie)”. Właściciel: każda droga pod górę to „wjazd”, także podchodzenie z nartami. Tylko gdy GPS daje wysokość i okolica to ośrodek.
- Sprawdź, czy progi z mapy nie są za surowe (krótkie orczyki, słaby GPS w gondoli): testy w `tools/test_nagrywanie.py`.
- **Przerwa sama** (b2): ≥5 min bez większego ruchu. Kończy ją ruszenie. Stanie pod dolną stacją, po którym jest wjazd, to kolejka, nie przerwa.
- **Przerwa ręczna** (b1): pauza → „Przerwa”, GPS odpoczywa. Zabezpieczenie: co 60 s jeden odczyt; ruch ponad 150 m kończy przerwę z komunikatem (inaczej zapomniana pauza gubi zjazdy).
- Obie liczą się do czasu dnia, osobno od jazdy, i są wierszem na liście dnia („Przerwa · 12:10–12:25”).

## Etap 3: ekrany w drodze
- **Jazda** (j1): mapa, mały panel (~75 px), uchwyt wysuwa dziennik (wiersz 30 px) i resztę przycisków. „Do kieszeni” po rozsunięciu. „Zakończ dzień” tylko w przerwie.
- **Na wyciągu** (l1): w panelu nazwa i ikona wyciągu oraz wynik ostatniego zjazdu. Bez osobnego ekranu.
- **Do kieszeni** (k2): całkiem czarny, mapa i odświeżanie ekranu stoją, stuknięcie pokazuje numer zjazdu na 3 s; powrót przez przytrzymanie. Wake Lock zostaje.

## Etap 4: po dniu
- **Zapis dnia** (d2): przełącznik Wykres / Mapa. Na mapie wybrany zjazd kolorem prędkości, reszta szara (żadnego żółtego). Pasek „na co poszedł dzień” (jazda, wyciągi, przerwa, kolejki i postoje), lista zjazdów i przerw.
- **Dni w ośrodku**: cienka linijka 36 px (data, start–koniec, km, maks. prędkość), bez wykresów. Nad listą trzy przełączniki obok siebie: **Wszystkie / Sezony / Lata** (sezon np. 25/26, lata kalendarzowe), grupy z sumą, zwijane.

## Etap 5: import (i1)
- Jeden ekran, dni jako te same linijki, bez wykresów, ze znacznikiem: zjazdy czy same sumy.
- Punkty GPX → `[lon,lat,s,ele,acc,gap]` → `nrDay`. Przełącznik uzupełnia stare dni (porównaj przy pokryciu ≥90%), zachowuje ich km i vm. Pasek postępu.

## Etap 6: warstwy i śnieg
- **Warstwy w filtrach** (w2): właściciel chce, ale martwi go wysokość i spójność. Zrób jeden wiersz w stylu pozostałych filtrów „Warstwy mapy · Zwykła ›”, który rozwija cztery obrazki w jednym rzędzie (rogi i obrys jak chipy, bez osobnej karty). Pod nimi tylko opcje wybranej warstwy. Śnieżka znika z mapy i staje się tu warstwą. Pokaż zrzut właścicielowi.
- **Śnieg dzień po dniu** (s1): pasek 58 px z dniami.

## Etap 7: Staty (t1)
- Góra Statów bez zmian. Na dole jedna linijka „Analiza jazdy” (rekordy zjazdów na pierwszym miejscu) → osobny ekran. To dodatek dla chętnych: bez zachęt i bez pokazywania gdzie indziej; bez nagrań ani importu linijki nie ma.

## Sprawdzenie
`tools/test_nagrywanie.py` i `tools/smoke.py` w obu trybach; nowe przypadki: łamany wyciąg, wyciąg spoza mapy, przerwa sama, zapomniana przerwa ręczna, dzień bez wysokości, import dnia, który już jest.

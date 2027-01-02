# Przegląd

**Wdrożone 2.01 (v1121):** 1, 2, 3, 5, 6, 7, 11, 12, 13 i menu z 15. Punkt 4 odpada: to czas samej biblioteki, nie naszej łaty.
**Wdrożone 2.01 (v1122):** 8 (mapka karty wielokrotnego użytku, obraz co do piksela ten sam) i usunięta ukryta mapa `m3Warm`, której nikt już nie używał. Punkt 9 odłożony: warianty shaderów zależą od włączonego terenu, więc składanie na zapas może dać zły wariant; wrócić, gdy miernik (10) pokaże, że to boli na telefonie.
**Wdrożone 2.01 (v1123):** 10, miernik płynności (`14y`, Ustawienia → Mapa, tylko admin).
**Zostało na noc:** 14 (wspólne czasy i krzywe) i okna z 15, z pokazaniem przed i po.

## Płynność mapy i animacje (2.01.2027, wieczór)

Pomiar: Playwright, procesor spowolniony 4×, sztuczny teren i pusty podkład, obraz liczony programowo. Czasy JS są porównywalne między sobą; karty graficznej i prawdziwych kafelków tu nie zmierzono. Skrypt i wyniki: `/home/claude/przeglad/`.

## Wynik
- Przesuwanie z daleka: 0 zadań dłuższych niż 50 ms. Lista i zakładki: najwyżej 105 ms.
- Przybliżenie 6→11 (podmiana stylu + 3D): najdłuższe 1,0–1,2 s (w tym rysowanie programowe); `useProgram`/`getShaderParameter` ok. 130–140 ms, `_updateRetainedTiles` (`underPatch`) 142–149 ms.
- Każde otwarcie karty tworzy nową mapę WebGL (zmierzone: 1 na kartę), `m3Warm` dokłada w tle kolejną. Składanie shaderów ok. 120–130 ms za każdym razem. `openSheet1` własne 92–105 ms (wymuszony układ `void sh.offsetWidth`).
- Po puszczeniu mapy: zapis `skibeen.vb` + `m3mBounds` średnio 6 ms, najwyżej 14 ms.

## Bez zmiany wyglądu (można wdrożyć po testach)
1. `actping` (app.css ok. 1557): nieskończona animacja `box-shadow` na przycisku z rozmyciem nad mapą. Zamienić na pierścień `::after` z `transform: scale` + `opacity`.
2. Zapis `skibeen.vb` (14-map-maplibre, `moveend`): do `requestIdleCallback`; `m3mBounds` policzone raz na klatkę.
3. `mapPix`/`liteApply` (14w): `clientWidth` czytane przy każdym `idle`; zapamiętać do `resize`.
4. `underPatch`: wynik szukania kafelka zastępczego pamiętać w obrębie jednego wywołania.
5. Śnieg i słońce w nagłówku (`#fx`, 16 płatków): zatrzymać po ok. 20 s bez dotyku.

## Lekko widoczne (pokazać przed/po)
6. `#sheetbg`, `#appdlg`: `blur(2px)` na cały ekran nad żywą mapą podczas ruchu karty. Na telefonie samo przyciemnienie.
7. Lżejszy pierwszy stopień mapy płaskiej: dziś automat rusza dopiero powyżej 45 ms; przy 28–45 ms zejść z ostrości 1,75 na 1,4, zmiana tylko na postoju.

## Większe
8. Jedna mapka karty używana ponownie (`placeMap`/`miniDrop`, 11f) zamiast nowej na każde otwarcie; zwalniana po ok. 60 s i przy ukryciu aplikacji.
9. Shadery 3D (`m3fProgram`, 14l) składane z wyprzedzeniem w wolnej chwili po starcie, z `KHR_parallel_shader_compile`.
10. Miernik płynności na telefonie (tylko admin): klatki, najgorsza klatka, co się wtedy działo.

## Animacje
11. Niska karta → pełna i powrót (`growEnd`, `sheetToLow`, `lowDrag`): stały czas 0,26 s niezależnie od ruchu palca. Czas z prędkości i pozostałej drogi (0,16–0,34 s).
12. `lowDrag`: po zbyt krótkim pociągnięciu karta wraca skokiem (`transform = ""` bez przejścia). Powrót 0,2 s.
13. Wybieg mapy: domyślny MapLibre. Do próby dłuższe, łagodniejsze wytracanie.
14. Ok. 38 różnych czasów i 11 krzywych w CSS. Cztery czasy (0,12 / 0,18 / 0,26 / 0,4) i trzy krzywe (wejście, wyjście, sprężyste) jako zmienne.
15. Menu, listy wyboru i okna: wejście jest animowane, zamknięcie zwykle natychmiastowe. Wyjście 0,12 s.

## Przegląd techniczny (2.01.2027, 21:00)
Sprawdzone: definicje funkcji i reguły RLS w bazie, funkcje brzegowe, waga plików, start, martwy kod, tłumaczenia, audyt ekranów, repo. Danych użytkowników nie czytano (same liczby).

Wdrożone: kopie zapasowe, zmiana nicku i opinie kont prywatnych (`docs/supabase.md`, 346 i 347), zgłaszanie błędów, testy w Actions, bot „Karty cech” zapisuje co 10 miejsc albo 15 minut, brakujące tłumaczenia, okna bez przewijania w bok, 4 martwe funkcje.

Zostało: 47 klas CSS bez użycia (sprawdzić klasy składane dynamicznie). Wysokości 38/39 px w rozwinięciach zostają: decyzja właściciela (`docs/ui.md`).

# Testy (Playwright)

- `tools/smoke.py` sam uruchamia serwer wewnątrz procesu (wolny port); kod wyjścia 1 przy błędach strony.
- Testy nie mają dostępu do sieci (`--host-resolver-rules`), więc nie dotykają prawdziwej bazy. Po każdym wypchnięciu `src/` Actions → „Testy aplikacji” (`testy.yml`) puszcza smoke, nawigację, 3D i wszystkie ekrany (zrzuty do pobrania, 14 dni).
- Gotowy skrypt: `python3 tools/smoke.py "kod JS" [w|s]` (serwer, splash, pierwsze wejście, błędy strony).
- Trasy, „Jestem na trasie” i trasa w wyjeździe: `python3 tools/test_nawigacja.py` (udawany GPS, najpierw build).
- Nagrywanie (zjazdy, punkty, awarie; ok. 5 min): `python3 tools/test_nagrywanie.py`, sztuczne ślady w `tools/nagrywanie_sim.js`.
- Płynność na prawdziwym telefonie: Ustawienia → Mapa → „Miernik płynności” (tylko admin, `14y-miernik.js`): wiersz na każdy gest, „Kopiuj” daje raport.
- Mapy i 3D: `python3 tools/test3d.py ID_MIEJSCA [w|s] ["JS"] [plik.png]` (`docs/mapa.md`).
- Zrzuty ekranów na sztucznych danych (atrapa Supabase, bez sieci): `python3 tools/ekrany.py /tmp/x -m w,s -t light,dark -e lista,karta -l de` → stykówki `arkusz-*.png`; `--audyt` zamiast zrzutów sprawdza rozmiary pisma, rogi, pola dotyku, kontrast, wystający tekst i liczbę pełnych przycisków; `--ml` = mapa interaktywna z lokalnej paczki `maplibre-gl`. Listę ekranów (`S`) uzupełniaj przy nowych widokach. Kontrast „obraz w tle” i `color()` bywa fałszywym alarmem.
- Przeglądarka testowa ma język angielski: przed `goto` ustaw `localStorage skibeen.lang = "pl"` (`add_init_script`), a `skibeen.tour = "1"` wyłącza poradnik przy starcie.
  Poradnik uruchom przez `startTour()`; karta kroku pojawia się po ok.
  2–3 klatkach (do 450 ms), więc przed odczytem poczekaj ~1 s.
  Przykładowy wyjazd: `TOURDEMO=tourDemo(); TOURME="test1"; tripOpen="tour-demo";
  show("wyjazdy"); renderTrips()`.
- Splash (ekran startowy, najkrócej 0,3 s, potem zwykłe wygaszenie `.out` w `src/index.html`) pokazuje się tylko przy wejściu do aplikacji;
  przeładowania własne (`openProfile`, „Wróć” z cudzej mapy) wołają przed `location.reload()` funkcję `noSplash()` (flaga `sessionStorage skibeen.nosplash`, zużywana na początku `src/index.html`), więc ich nie pokazują.
  Nowe celowe przeładowania strony też powinny ją wołać.
- Strona ma splash do czasu załadowania (bez sieci do 4,5 s): po `goto` czekaj ~5 s. Pierwsze wejście (wybór w `#splash.pick`, potem `#wpick`) blokuje kliknięcia: w teście ustaw przed `goto` `skibeen.picked` albo `skibeen.tour` = "1", ewentualnie usuń `#splash`, `#wpick` i klasę `spl` z `<html>`.
  Nowa mapa (`ML`) w teście bywa niewłączona (CDN) – funkcje testuj bezpośrednio przez `page.evaluate`.
- Przycisk `#fabw` jest tworzony przez aplikację; stan sprawdzaj po `updateFab()`.

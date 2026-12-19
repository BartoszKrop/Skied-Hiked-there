# Wyjazdy, wyjścia, poradnik, instalacja (16*, 17)

- Wyjazdy: nie ma już sekcji „Do ogarnięcia” ani archiwizowania (zostały tylko stare pola `pack` i `ar` w danych;
  `ar` jest ignorowane); „Dodaj cel” i „Zwiń dni” są w jednym wierszu `.tbar`, który jest przyklejony (`position:sticky`) podczas przewijania dni;
  przycisk udostępniania ma napis „Uczestnicy” (`#tshare`); „Zakończ wyjazd” to `finishTrip` (`#tfin`);
  `rr(selektor)` w `16b-trips-render.js` odświeża widok wyjazdu, zachowuje otwarte `details` (po pierwszej klasie i numerze) oraz pozycję elementu `selektor` na ekranie (używane przy zmianie waluty).
  Poradnik (`TOUR` w `10d-settings-tour.js`): kolejność jak w dolnym menu (… wyjazdy, wyjścia), krok „Karta miejsca” otwiera prawdziwą kartę (`sh:1`, `tourDot`), przyciski Wstecz/Dalej, „Pomiń” w rogu karty;
  animację prowadzi jedna pętla rAF w `startTour` (`setHole`/`apply`: stan `cur`, 260 ms, bez przejść CSS;
  ramka rusza od razu na miejsce docelowe: `probe` czeka, aż element przestanie się przesuwać (2 stabilne klatki, max 450 ms), potem jedno `place(true)`;
  jedyna późniejsza korekta (900 ms) działa tylko przy różnicy ≥ 4 px, żeby ramka nie „dryfowała”;
  przewijanie w krokach demo jest natychmiastowe), która w każdej klatce ustawia razem 4 panele ściemnienia `.tourdim` (samym `transform`, bez dużego box-shadow), 4 narożniki `.tourcr` (gradient radialny, dają zaokrąglone wycięcie), ramkę `.tourhole` i pozycję karty `.tourcard`, więc nic nie rozjeżdża się czasowo;
  treść karty podmienia się z krótkim fade. Kroki z `demo: 1` (wyjazdy) pokazują przykładowy wyjazd z osobami test1–test3 (`tourDemo()`, stan `TOURDEMO`/`TOURME`), który nie zapisuje się na koncie.
- Pliki `16*` (wyjazdy, wyjścia i start): `16-trips` (dane wyjazdów, waluty, pogoda), `16f-trip-tiles` (kafelki listy wyjazdów `tripListHtml`/`tripTileHtml`: grupy Obecne / Zbliżające się / Bez daty / Minione, kafelki mają stałą wysokość 84 px (dwie linie: nazwa i daty, bez informacji o autorze) i tylko nazwa i daty: bez odliczania, liczby miejsc i godzin, więc wszystkie są równe, chipy z odliczaniem `tripWhen`, tekst ciemny na jasnych kolorach okładki wg `lumHex`, klasy `tl*` – nie używaj nazw `tcb/tcs/tcp` itp., kolidują ze starym CSS;
  kafelek ma `role=button`, `tabindex` i obsługę Enter/Spacji), `16b-trips-render` (`renderTrips`;
  otwarty wyjazd ma własny, nie przeprojektowywany wygląd (v479 cofnięte na prośbę właściciela: nie zmieniaj go bez prośby);
  w wyjeździe nie ma już „Chęci” (RSVP), oznaczania szlaków jako zrobionych ani nawigacji do dnia;
  dzień ma nagłówek z numerem, datą i liczbą miejsc, otwarty wyjazd ma `.tcols` z kolumnami `.tcol1` (dane, dni) i `.tcol2` (koszty, zakupy), a na ekranie ≥1100 px (`body.wide`) układ siatki dla wyjazdów i wyjść jest w `src/app.css` przy `body.wide.wtr` (treść do 1640 px;
  karta nagłówka wyjazdu `.thead` = okładka po lewej + `.tfields`, pod spodem `.tmeta`;
  `.tcol2` = `.tc2a` koszty + `.tc2b` zakupy/akcje, a od 1560 px `.tcol2{display:contents}` daje trzy kolumny: plan | koszty | zakupy);
  na telefonie to zwykły jeden kontener; sekcja Koszty (`costsHtml`;
  nagłówki „Rozliczenie” i „Wydatki” mają ten sam rozmiar i ramkę, a „Wydatki” własny przycisk `#tcplus3`;
  wiersz wydatku ma jedną linię „zapłacił(a) … po równo/liczba osób” (bez daty i bez sumy dnia: data i dzień są tylko w nagłówku `.cday`;
  znaczek płacącego `.av` jest przypięty do góry wiersza, żeby nie skakał po rozwinięciu), a dotknięcie rozwija podział i własne „Edytuj/Usuń” (`.cx[data-ex]`, `.cxd`);
  przycisk „Dodaj” jest tylko przy Wydatkach) ma kolejność: nagłówek sekcji z plakietką sumy i przyciskiem „Dodaj” `#tcplus` (bez osobnego bloku sumy;
  wybór waluty `#fxtot` (`fxSel`) jest w nagłówku Rozliczenia, a bez rozliczenia (wyjazd niewspółdzielony) w nagłówku sekcji;
  duży przycisk `#tcplus2` tylko gdy nie ma wydatków), Rozliczenie (`.csett`: przelewy A → kwota → B z „Rozliczone” i bilans osób;
  potem ramka „Wydatki” `.cexp` (nagłówek `.cwh` + lista, wizualnie spójna z Rozliczeniem), pierwsze `.card` bezpośrednio w `.tcd` – używa go poradnik), lista wydatków `.clist` pogrupowana po dniach (`.cday`, od najnowszych;
  wiersz `costRow`, formularz edycji `cfEdit`) i na końcu „Waluty i kursy” (`.tfx`);
  usunięcie wydatku ma „Cofnij” (`toastUndo`); pole kursu w edycji pokazuje się tylko dla waluty innej niż rozliczeniowa;
  formularz edycji `cfEdit` ma w nagłówku „✕”, a zamyka go też Esc (`window.__cedEsc`).
  Okno „Dodaj wydatek” (`openQuickCost` w `16d-trips-fab.js`): kwota pierwsza z podglądem przeliczenia (wybór „dla kogo” w podziale `splitBlock` i chipy `.qsf`/`.tsfb` w zakupach mają kolor nicka z wyjazdu przez zmienną CSS `--pc`, ustawianą z `pc(nick)`), szybkie podpowiedzi nazw (`.qcc`), wybór wyjazdu tylko gdy jest ich więcej niż jeden, Enter zatwierdza), `16c-trips-tools` (ICS, podział kosztów;
  mapy wyjazdu już nie ma), `16d-trips-fab` (przycisk `#fabx` (poza widokiem wyjazdu stonowana pigułka „Obecny wyjazd” z kropką w kolorze akcentu, tła jak panele, wysokość 34 px;
  w widoku każdego otwartego wyjazdu, także nieobecnego (`fabRound()`;
  skróty dotyczą wtedy otwartego wyjazdu, `qaTrip`), okrągły „＋” w kolorze akcentu w prawym dolnym rogu, po otwarciu menu „✕”;
  otwarte menu zaznacza przycisk ramką w kolorze akcentu) z menu skrótów: wejdź na wyjazd, wydatek, zakupy, cel;
  bez dodawania znajomych; `.tcur` w widoku wyjazdu to sam przycisk „Ustaw obecny wyjazd” (po ustawieniu „✓ Obecny wyjazd · Wyłącz”), bez opisów;
  rzecz z listy zakupów znika po dodaniu do kosztów, a wydatek dodany oknem „Dodaj wydatek” usuwa rzecz o tej samej nazwie z listy;
  wybór szlaku), `16e-outings` (wyjścia: `loadOutings`, `outForm`, `outOpen`, czat odpytywany co 7 s tylko przy otwartym oknie;
  filtr mapy/listy `OUTF` w `passF0`), `17-app-init` (`renderAll`, instalacja PWA, powitanie, `mapSearch`).
  Instalacja PWA: `instEnv`/`installInfo`/`instStepsHtml` rozpoznają system i przeglądarkę (UA) i dają kroki instalacji (osobne teksty = klucze tłumaczeń);
  pokazują je pasek `#instbar` (40 s po zakończeniu/odrzuceniu poradnika) i sekcja APLIKACJA w Ustawieniach (`instSettingsHtml` w `10d-settings-tour.js`, bez zależności od Supabase).

- Wyjazd narciarski: bez dużego „Dodaj cel” (są ＋ przy dniach; zostaje, gdy brak dni), „Zwiń dni” od 2 dni, pogoda dnia z pierwszego miejsca dnia (potem ośrodek wyjazdu), bez napisu „Przeciągnij tu ośrodek”.
- Skan paragonu (`16g-receipt.js`, tylko admin): w oknie „Dodaj wydatek” zdjęcie (pomniejszane do ok. 2 Mpx, dłuższy bok do 3000 px; wąski, długi paragon zachowuje szerokość ok. 1000 px, dłuższy bok do 4000) idzie do funkcji `supabase/functions/paragon` (Gemini), która zwraca sklep, sumę, walutę i pozycje; pozycje można poprawiać, usuwać i dodawać, a w grupie przypisać osobom (kółka z inicjałami `rcptInitials`, przycisk „Wszyscy”; domyślnie nikt nie jest zaznaczony, a pozycję bez nikogo dzielą wszyscy) (przelicza podział „Po kwotach”). Zdjęcie nie jest zapisywane. Szybkość: małe zdjęcie, model z niskim „myśleniem” (`thinkingLevel: low`, przy 400 ponowienie bez tego pola), limit 25 s na model i 45 s w aplikacji; po zmianie funkcji trzeba ją wdrożyć ręcznie (`supabase functions deploy paragon`). Gdy model nie jest pewny odczytu (słaba jakość), funkcja zwraca błąd zamiast danych; gdy suma pozycji różni się od kwoty, okno pokazuje ostrzeżenie (`.rcwarn`).

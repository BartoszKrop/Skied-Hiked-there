# Znajomi, konto, import, eksport (10*)

- „Rok temu” w skrzynce (`rokTemu` w `10b-social`): tylko w rocznicę dnia z datą (`stays[].dl`, czyli z importu; dni wpisane liczbą nie mają daty), wiersz z ośrodkiem i km, liczy się w plakietce dzwonka do otwarcia (`skibeen.rok`); bez pusha i bazy.
- Kto tu był (`10e-opinions`, `frWho`): zimą „N razy, lubi …” (do 2 ulubionych tras znajomego, `frFav`; wymaga `social23.sql`), latem „w N miejscach, najwyżej ocenia …”.
- Opinie: najbardziej polubiona pierwsza, znajomi i reszta razem (szlaki też); kolejność z chwili pobrania (`ord`), polubienie nie przestawia listy.
- Pliki `10*` (eksport i social): `10-share-social` (GPX/KML, obraz do udostępnienia `shareCanvasBase`/`drawMapPanel`, `accountCard`), `10b-social` (znajomi `FRD`, `SOC`, skrzynka;
  w skrzynce przeczytane tylko 5 ostatnich; filtr kategorii Znajomi/Wyjazdy/Wyjścia (`NCAT`, `SOC.cat`);
  Znajomi otwiera przycisk w nagłówku (`#frbtn`; ekran `#v-znajomi`, `renderFriends` w `10g`; `openFriends()` przełącza na nią) (profil `.fhero` z licznikami (ośrodki/miejsca, kraje, obserwujesz, obserwujący; dwa ostatnie przełączają zakładki), zakładki `.ftabs` Obserwujesz/Obserwujący/Szukaj; szukanie, wyniki `#fsres` i „Możesz znać” tylko w zakładce Szukaj);
  Zaproszenie to jeden niski wiersz `.finv` z ✓/✕ (kilka: „N nowych zaproszeń”, `SOC.invOpen`); wiersze obserwowanych bez przycisków (przestaje się obserwować w karcie osoby, `pcFollow`); pod listą `#fmap` włącza tryb znajomi (`setView("f")`) i przechodzi na mapę.
  na górze sekcja „Nowe” z prośbami o obserwowanie (Akceptuj/Odrzuć) i nowymi obserwującymi (`SOC.newFol` z nieprzeczytanych powiadomień `follow` i kliknięcia powiadomienia;
  „Obserwuj też”; `socNew`), czyszczona przy wyjściu z zakładki w `show`;
  sekcja „Możesz znać” (`sugHtml`, `SOC.sug`, RPC `suggest_friends` z `social17.sql`, max 8): tylko wspólny wyjazd, wspólne wyjście albo obserwowani przez obserwowanych (pośrednik obserwujący ponad 150 osób się nie liczy);
  celowo bez „te same ośrodki” i bez samych obserwujących mnie, żeby nie polecać obcych;
  plakietka z liczbą `#fbdg` na przycisku Znajomi w nagłówku (`updFbdg`, wołana z `updateBell`);
  powiadomienie `follow`/`friend_ok` otwiera ten ekran od góry;
  `frLow()` w `03-state.js` = wszyscy obserwowani, używane do rozdzielania opinii znajomych od reszty), `10c-widgets` (dropdowny, `dlgBox`, wybór daty), `10d-settings-tour` (Ustawienia, wycieczka), `10e-opinions` (`RATE`, `RATEH`, opinie), `10f-places-admin` (zgłoszenia, edycja miejsc, panel admina), `10g-account-stats` (konto, `renderStats`, zgłoszenie błędu).
  `10i-person` (karta osoby `openPerson(nick)`: okno `#pcbg/#pc`: jeden przewijany widok bez zakładek, na górze mapa (`drawMapPanel` na canvasie, ciemny podkład, ląd z własnego `countries.json` przez `pcLandLoad`, więc działa bez CDN; klik w mapę lub „Pełny profil” = `openProfile`), pod nią pasek statystyk i lista (zimą „Ośrodki” wg oceny osoby, latem „Miejsca” z rozwijanymi szlakami; bez flag, krajów i „Najwięcej…”) (`pcCalc` liczy z cudzych wizyt bez ruszania globalnych `visits`/`R`), licznikami i listami Obserwujący/Obserwowani oraz przyciskiem obserwowania;
  wchodzą w nią wszystkie kliknięcia w `.nick` (handler w `10e-opinions`, także nicki w powiadomieniach przez `nFmt`), wiersze listy Obserwowani/wyników szukania i chipy znajomych w karcie miejsca;
  nagłówek karty ma w jednej linii nick i przycisk Obserwuj/Obserwujesz ✓ (odobserwowanie przez potwierdzenie `dlgBox`), przełącznik Zima/Lato `.pcmw` jest poza przewijaną treścią, pasek statystyk to równa siatka 3 kolumn bez ramek, wiersze list płaskie (km i max km/h pokazują się, gdy osoba je wpisała lub zaimportowała);
  karta nie przeładowuje strony, a „Pełna mapa” woła `openProfile` (przeładowanie z `#u/nick`);
  „wstecz” zamyka ją jak każde okno (`lwLayers`, `ui.md`);
  nawigacja osoba→lista→osoba ma stos `PC.stack`; latem huby w karcie są rozwijane do odhaczonych szlaków z ocenami (`pcHub`, `PC.exp`;
  sam hub nie ma oceny, tylko „w N szlakach”), mapa pokazuje tylko huby z odhaczonymi szlakami, „Najwyżej oceniane” to szlaki (`topT`), a sekcja „Opinie” (`pcOpns`, `PC.opn`) zbiera notatki do odhaczonych szlaków (zimą notatki ośrodków), posortowane oceną i długością;
  `pcMini` daje podsumowanie osoby („X szlaków · Y ośrodków”, `pcCounts`; dane nieobserwowanych dociąga `pcMiniLoad` do `FOL`, ukrytych kont bez liczb; te same liczby w listach na karcie osoby) w wierszach ekranu Obserwowani, który ma też wiersz „Mój profil” i przycisk „Obserwuj” przy obserwujących, których jeszcze nie obserwujesz).
  `10h-health-import` („Import danych”: dni narciarskie z Apple Health, wybór `export.zip`/`export.xml` w Ustawieniach → `openHealthImport`;
  także baza `.db` z trackera na Androidzie (tabele `SkiInfos`/`MapRoutes`, czytnik SQLite `10j-db-import` → `hiDbRead`; ośrodek sam tylko gdy pierwszy punkt GPS i miejscowość z nazwy sesji się zgadzają, reszta w „Gdzie to było?” (każdy import ma numer `b` na dniach `dl`: lista „Twoje importy” i usuwanie `hiLog`/`hiRemove`, duplikaty pomija `hiApply`; pole z podpowiedziami `hiPicker`, sugestia z góry wybrana, więc wystarczy „Dodaj do mapy”; nieznana nazwa → „Dodaj nowe miejsce”); „Twoje importy” → Edytuj (`10k-import-edit`, `hiEdit`: wszystko zwinięte: rok → wyjazd → ośrodek → dzień; data, ośrodek, km, max, usunięcie dnia; dni w wyjeździe pokazuje przycisk „Edytuj poszczególne dni”; wyjazd może obejmować kilka ośrodków: `wTrips`/`tripMap`, wizyty z dniami łączą się, gdy zaczynają się najpóźniej `TRIPGAP`=2 dni po końcu poprzedniej, ręcznie flagi wizyty `tj` (połącz) i `tn` (osobny); w statystykach (`renderStats`: sezony, rok) wyjazd w kilku ośrodkach to jeden, w karcie ośrodka każda wizyta osobno); „Połącz z…” na karcie ośrodka (admin, przez kolejkę jak usuwanie; `ovr:` z `merge`, `MERGED`, `hiRedirects`); „Scal z” w panelu admina (`social16.sql`, `10l-merge`: aplikacja autora przenosi wizyty i oceny, przy sprzeczności pyta); dni z pliku bez ośrodka → miejsce w `import_places` widoczne tylko dla autora (`hiNewPlaces`, `loadMine`), admin zatwierdza ✓ do `extra_places` albo odrzuca ✕, `social15.sql`);
  parser przepływowy `hiScanXml`/`hiParseWorkout` czyta tylko bloki `<Workout>` treningów narciarskich, własny czytnik ZIP `hiZipIndex`/`hiZipStream`;
  przed rozpoznawaniem `hiDedup` odrzuca puste i prawie identyczne kopie z tego samego czasu, a dni z różnymi dystansami zbiera w `HI.C` (domyślnie: nakładające się → wpis z nazwą, rozłączne → suma;
  użytkownik wybiera w sekcji „Dni z kilkoma zapisami”, `hiPick`);
  przyjmuje też pliki GPX i ZIP z GPX (`hiGpxWorkout`, liczy tylko zjazdy), na Androidzie (`hiAndroid`) to główna droga, prędkości powyżej `HI.vmMax` to błąd GPS i są pomijane;
  kolejność rozpoznawania ośrodka: nazwa z metadanych Ski Tracks `CCMetadataKeyActivityComment` (`hiMatchName`: dokładna, zawieranie, potem po słowach) → trasa GPS (`hiNearest`, `HI.maxKm`;
  dla nieznanej nazwy `hiByGps` głosuje większością dni) → wyszukiwanie nazwy w Nominatim (`hiSearchNames`, 1 zapytanie/s) → sąsiednie dni (`hiInferDays`, dzień bez nazwy i trasy) → ręczny wybór;
  każde automatyczne dopasowanie jest opisane w podglądzie (`p.notes`, `g.via`, `day.via`);
  `hiVisits` skleja dni w wizytę, gdy różnica dat ≤ `HI.gap` = 4 (do 3 dni przerwy);
  dłuższa przerwa w tym samym miesiącu też domyślnie skleja, ale z pytaniem „Jeden wyjazd / Osobne” (`v.ask`, `HI.split`);
  `hiApply` zapisuje do `wVisits`, jest idempotentny po `dl[].t`;
  `hiStayDet` rysuje rozwijane podsumowanie wizyty w karcie ośrodka).
  Test logiki bez przeglądarki: wczytaj plik do Node (`eval`) ze stubami `WINTER`, `byIdW`, `plur`, `newEntry`, `sortStays`.
  **`APPV`** jest w `00-boot.js`.

- Karta szlaku: znajomi, którzy go przeszli, to przycisk z ludzikiem i liczbą w `.hka` (`hikeWho`/`openHikeWho` w `03-state.js`: nick, ocena, daty, notatka); `hikeFriends` pokazuje już tylko „chcą/razem”.
- Logowanie Google i Discord (`10l-google.js`, lista `OAUTH`): przyciski tylko, gdy provider włączony w Supabase; „Zaloguj z …” lub w trybie rejestracji „Utwórz konto z …”; w koncie lista „Połączone konta” (`linkIdentity`, wymaga „Allow manual linking”); nowe konto wybiera nick.
- Profile obserwowanych (`fetchFriends` w `03-state.js`): kopia w `localStorage` `sht-frd` (kasowana w `wipeLocal`), RPC `get_friend_profiles` z `social18.sql` przysyła dane tylko zmienionych (porównanie md5); bez tego SQL działa po staremu.
- **Karta osoby** (25.12): pełna strona ze strzałką, mapa w kolorach motywu, zaraz pod nią „Najwyżej ocenia” (`pcTop`) z opinią i „Planuję” (`pcPlan`) albo „też byłeś”.

**Ustawienia** (`10n-ustawienia.js`): u góry szukanie opcji (`SETFIND`: element, nazwa, synonimy; nową opcję dopisz tam), wiersze Motyw, Język i Mapa rozwijają wybór pod sobą (jeden naraz, `setExp`); kolory i podgląd są pod „Więcej kolorów”.

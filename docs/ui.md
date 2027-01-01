# Wygląd i decyzje UI (v514+)

- **Skala i wzorce (v882)**: wszystkie rozmiary pisma, rogi i kolory są zmiennymi na początku `src/app.css`; wygląd przycisku, pola, wiersza, karty i okna ustala blok `WZORCE` na końcu pliku.
  - Pismo: `--t11 --t13 --t15 --t17 --t22 --t30 --t38` (11 tylko drobne podpisy, plakietki i nazwy na mapie). Rogi: `--r1` 6, `--r2` 12 (przyciski, pola), `--r3` 18 (karty, okna, arkusze); pigułki 999px i koła 50% poza skalą. Nie wpisuj innych wartości, także w `style=""` w `src/js`.
  - Nazwy i wielkie liczby: `var(--fd)` 800; reszta `var(--fb)`.
  - Kolory: bez `#…`/`rgba(1,2,3,…)` w regułach, tylko zmienne (składowe `--rw`, `--rk`… do `rgba(var(--rk),.3)`). Tło akcentu `--accent`, **napis w kolorze akcentu `--acctx`** (czytelny też na `--accentbg`). Poziomy trudności jako napis: `--lt0/1/2`, jako plama: `--lv0/1/2`.
  - Jeden pełny przycisk (`.btn.pri`) na ekran; działania w wierszach list są zwykłe albo w bladym kolorze (`.fbt`/`.nbt`/`.opl`).
  - Pole dotyku 44 px dodaje niewidoczne `::after` każdego `button` (reguła `:where(button…)`); przycisk z własnym `::after` wyłącz tam i daj mu `min-height:44px`. **Przycisk nigdy nie może mieć `position:static`** (pole rozlewa się wtedy na cały ekran i zabiera kliknięcia); `--audyt` zgłasza to jako „POLE DOTYKU ROZLANE”.
  - Wyjątek: numer trasy zjazdowej na linii (`14e`) i podpisy starej mapy SVG skalują się z przybliżeniem.

- Domyślny motyw to jasny (`skibeen.theme` brak = `light`; „auto” trzeba wybrać).
  Lista szlaków w karcie huba domyślnie pokazuje wszystkie (`hkMine` = użytkownik wybrał „Tylko moje”).
  Wizyty w karcie ośrodka są wyświetlane od najnowszej (kolejność danych bez zmian).
  Pasek `#instbar` tylko na iOS/Android (na komputerze instrukcja jest w Ustawieniach). Wyskakujący pasek chwilowo wyłączony (`scheduleInstBar` ma `return`); na stronie startowej mapa z klikanymi punktami ukryta (`hidden`), zostaje wybór lato/zima.
- v514: chipy aktywnych filtrów na mapie (`#mapfc`) są ukryte;
  przełącznik nazw (`#znames`, ukryty) jest w „Filtry mapy”;
  status to wielokrotny wybór `.stch` (`fStat` może być listą „yes,plan”;
  `passF0`→`passF1`; `stToggle`/`stFromLegend` w `06-list.js` łączą go z legendą).
  `closeAccount` animuje wyjście (klasa `#acctov.out`, 220 ms).
  Pełny ekran mapy na telefonie to klasa `body.mfull`. Link do mapy ma tryb: `#u/nick/w|s` (`ROM`).
  `OUTF.out` = tryb wyjść na mapie, klik w miejsce otwiera `outAt` (`openSheet`→`openSheet1`).
  Mapa wyboru celu w wyjeździe działa tylko po wybraniu kraju, bez podkładu terenu;
  ląd rysowany raz (`.tpld`), punkty w `.tppt`. Układ listy wyjazdów używa klas `#trips.tlist/.tpk` zamiast `:has()` (Safari).
- v516: jeden panel „Profil i ustawienia” (przycisk `#acct`;
  osobnej zębatki `#gear` nie ma): `openAccount` rysuje `accountCard()` (konto/logowanie) + `settingsCard()` (język, motyw, kolor przycisków, mapa, narzędzia: przewodnik, import, GPX/KML, błąd, odświeżenie, admin;
  aplikacja; Wyloguj/Usuń konto na dole), `openSettings()` = `openAccount()`.
  Kolor przycisków: `ACC`/`applyAccent` (`10d`), `skibeen.acc.w|s`, stosowany w `syncBars`.
  Sekcje „Udostępnij i eksportuj” i „Kopia zapasowa” usunięte ze statystyk (obrazy rankingu/mapy/roku ukryte do dopracowania;
  został „Obraz sezonu”). Na ≥900 px śnieg/słońce na całej szerokości nagłówka i sylwetka gór (`header::after`).
  Obraz podglądu linku `og.png` generuje `python3 tools/og.py` (po zmianie podbij `?v=` w meta `og:image`).
- v517: lista domyślnie „Krajami” (`fSort="c"`, nagłówki `.lch`, kolejność `ctryOrder`, w kraju `geoOrder`);
  wiersz pokazuje tylko „ostatnio RRRR”; zimą sortowania `mkm`/`mdd` (`stayTot`).
  Rankingi: `kmavg`, `plr` (polskie) i społeczności `cpl`. Latem data szlaku `visits[id].hd[i]` (`hikeDateEdit`, przycisk 📅 obok zębatki w `.hka`; listy Rok/Miesiąc/Dzień, miesiąc i dzień opcjonalne; „＋ Kolejny pobyt”, daty po przecinku w jednym stringu), kafelek „szlaków w tym roku” liczy wg `hd`, a bez daty tylko gdy wszystkie lata miejsca to bieżący rok.
  Stary rząd `#stchips` usunięty.
- v518: wyjście ma nowy układ (`outDetail`, klasy `.od*`), godzina i miejsce zbiórki są w `meet` jako „⏰ GG:MM · miejsce”.
  Powiadomienia o zmianach w wyjeździe sklejają się (`groupNotes`), rozwijają do listy (`SOC.ex`), filtr w nagłówku (`#nflt`).
  Zakończenie wyjazdu jest wspólne (`finishTrip`: `t.closed`;
  przed końcem terminu zgody wszystkich w `t.fv`; wizyty zapisuje każdy sobie, `t.finBy`).
  Zimą szczegółowe oceny `visits[id].rc` (`RCATS`, `catHtml` w `11-sheet.js`). Tymczasowo ukryte flagą `RCAT_ON = false` (11-sheet.js), dane nietknięte.
  Wymaga `social13.sql` (`trips_notify`, `get_community_km`, `get_place_cat_ratings`).
- Pułapka: nie nazywaj lokalnych zmiennych `tr` – zasłaniają globalne tłumaczenie `tr()` (w v515–v517 wywalało to widok wyjazdu z rozliczeniem).
- v519: Pakowanie (`renderPacks`, dziś `16i-packs.js`): `PACKS` z flagą `tpl` to szablony (sekcja „Moje szablony”), zwykłe listy to reszta;
  „＋ Nowa lista” pokazuje wybór (`PKNEW`): z szablonu, jednorazowa pusta lub gotowa lista z `PACK_PRESETS` (`ski`, `lato`, `zima`; `16-trips.js`; lista ma `kind`, podpowiedzi „+” dobierane wg niego).
  Mapa MapLibre: odwiedzone kraje mają lekki kolor trybu (warstwa `vis` pod wodą, stonowany kolor, `mlCountries`, szybko zanika przy przybliżaniu, od zoomu 6.5 brak różnicy;
  obrysy w `src/countries.json` (Natural Earth 10m, klucz = kod kraju, generuje `tools/countries.py`, build upraszcza je (`tools/ctry_simplify.mjs`, tolerancja 0,05°) i robi `assets/countries.<hash>.json`, ładowany leniwie z `CTRY_URL`;
  po dodaniu nowego kraju do `data.js` wygeneruj plik ponownie)).
  Po zmianie motywu `mlTheme` ponownie nakłada dane (inaczej znikały kropki).
- v521: tłumaczenie opinii na żądanie: `tlBtn(tekst)` (koniec `10e-opinions.js`) dodaje „Przetłumacz”, gdy `tlLang` rozpozna inny język (PL/EN/DE/IT) niż ustawiony;
  usługa MyMemory (darmowy limit dzienny na IP), opisana w `prawne/index.html`.
  Nowe miejsca z tekstem opinii powinny wołać `tlBtn`.
- v524: nagłówek ma tryb zima/lato po lewej i okrągłe przyciski po prawej (`#bell`, zębatka `#acct` z `GEAR`);
  jeden wspólny pasek z v522 właściciel odrzucił, nie wracaj do niego.
  „Profil i ustawienia” to jedna spójna pełnoekranowa strona bez osobnych kart i nagłówków „Konto”/„Ustawienia” (`.fcard.setf`: stały `.fhd`, przewija się `.fbody`;
  po zalogowaniu na górze profil `.prow`, na dole wylogowanie;
  `SOC.ov="account"`).
- v525: domyślny kolor to błękit (zima) i ziemisty brąz (lato);
  palety „Kolor przycisków” są osobne dla trybów i mają własne odcienie dla jasnego i ciemnego (`ACCM`, `accSwatches` w `10d`).
  Kafelki nagłówka (`#hstats`) mają podpisy w jednej linii.
- Język: segment w sekcji „Wygląd” (`.slang2`), bez konta też; po przeładowaniu `reopenSettings` wraca do ustawień. Opisu o zapisie danych na koncie nie dodawaj.
- v548: pełnoekranowe „Profil i ustawienia” (`#acctov.full`) kończą się nad dolnym menu (`bottom:var(--navh)`); klik w menu zamyka ekran (`closeAccount` w handlerze `#nav`) i przełącza zakładkę.

- Duże monitory (v550): `html{zoom}` w ostatnim bloku `src/app.css` (1,25× od 2200×1150, 1,4× od 2560×1300, 1,7× od 3000×1600, 2× od 3600×1900; tylko mysz). Układ liczy się wtedy w pomniejszonych pikselach.

- Ustawienia → Mapa: zostały tylko „Interaktywna / Klasyczna”. Usunięte opcje „Szczegółowa mapa: cały czas” (v916: kod też) i „Odwiedzone kraje: barwa flagi / flaga” (v916: kod też).

## Okna (`.okw`, `ovDress` w `10d`)
- Decyzja właściciela (24.12): okna mają wyglądać jak reszta aplikacji, nie jak domyślne formularze. Tytuł `--fd` 800, ✕ w rogu; okna należące do wyjazdu (uczestnicy, dzień, edycja, do kupienia) mają na górze jego okładkę (`ovCover(t)`), w edycji zmienia się od razu przy wyborze; poza tym bez gór w tle; dolnego „Zamknij”/„Anuluj” nie ma (nowy przycisk tego typu: dopisz jego id do `OV_X`, a `ovDress` go schowa i podepnie pod ✕). Podpisy pól zwykłym pismem, bez wersalików; osoby z kolorowym awatarem, bez zdań tłumaczących oczywiste.
- **Trzy rodzaje, trzy miejsca** (klasy w `app.css`, wybór właściciela 26.12). Rodzaj mówi, czego się spodziewać; nowemu oknu daj jedną z klas:
  - `.ok-pyt` pytanie: na środku, 300 px, tytuł 17 px i dwa przyciski (`dlgBox`, `appConfirm(m, {ok, no, bad})`). Przycisk nazywa to, co zrobi („Usuń listę”, nie „Potwierdź”); `bad` = czerwony, obok „Zostaw”.
  - `.ok-form` formularz: arkusz od dołu z uchwytem, przycisk główny przyklejony na dole (wydatek, wizyta i jej edycja, szybkie dodanie, wyjście, „Kto ze mną”, do kupienia, filtry, uczestnicy, zgłoszenie i edycja szlaku).
  - `.ok-str` duża rzecz: cała strona ze strzałką „Wróć” z lewej, od 720 px zwykłe okno (edycja wyjazdu, ustawienia, powiadomienia, zgłoszenie, dodawanie i edycja miejsca).
  - **Okładka wyjazdu** w edycji to jeden wiersz (miniatura, scena i pora, „Zmień”); wybór jest osobną stroną (`openCoverPick`, `16c`: podgląd, pora, 2 kolumny). Pod-strona okna ma na karcie `_back` (`closeAccount` i „wstecz” wracają piętro wyżej).
  - **Mapa w formularzach miejsc** jest zwinięta do „Pokaż na mapie (opcjonalnie)” (`xyFold`/`xyUnfold`, `10f`).
  - **Klawiatura**: `vvSync` (`10c`) ustawia `--vvh`, `--vvt`, `--kb` i klasę `html.kbon`; okna kończą się wtedy nad klawiaturą, stopka z przyciskiem jedzie razem, aktywne pole przewija się do widoku.
  - Stopkę pod przyciskiem robi `okFoot` (`10d`); przy `#acctov` nakładka dostaje `.okbot` albo `.okpg` (nie `.bot`/`.pg`: te nazwy są zajęte).

## Rysunki w wyjazdach (`05d-sceny-okien.js`, wybór właściciela 24.12)
- Uczestnicy: gondole zimą, ekipa na grani latem (`ovEkipa`); zaproszeni bez odpowiedzi mają przerywane kółko, pełna lista jest pod rysunkiem.
- Ostatnie 7 dni przed wyjazdem: na okładce wschodzi słońce (`wschodDni`, `wschodSvg`), tylko gdy nikt nie wybrał sceny ani pory.
- Puste Plany: puste krzesełko (zima) i namiot (lato), `pusteHtml`.
- Usunięcie i opuszczenie wyjazdu **bez pytania i bez kodu**: pasek `#tdelbar` z „Cofnij” przez 8 s (`tripDelete`). Wspólny wyjazd jest do tego czasu tylko ukryty (`TDEL`), z serwera znika po czasie albo gdy aplikacja idzie w tło.
- Odrzucone (nie proponować ponownie): drogowskazy i kafle przy dodawaniu do dnia, pieczątka/bramka/naklejki przy „Byłem”, inne skale ocen, paszport/kask/kamyki. Rysunki mają być spokojne, „nie dla 5-latków”.

## Rozwijane panele, menu i listy wyboru (v907, zagęszczone w v929)
- **Decyzja właściciela: to, co pojawia się dopiero po stuknięciu (rozwinięcia, menu, okna), jest gęste i lekkie.** Wysokości tylko ze zmiennych na początku `src/app.css`: wiersz działania `--gr` 38 px, pole i przycisk obok niego `--gf` 39, mały przycisk, pigułka i segment `--gb` 36, główny przycisk okna `--gp` 41; ikony 16–18, dopełnienia paneli 8–12, rogi paneli `--r2`, pól i przycisków `--r1`. Wiersze menu nie mają powiększonego pola dotyku (sąsiad jest zaraz obok), groźne działanie ma nad sobą 4 px odstępu. Elementów widocznych od razu to nie dotyczy.
- Każde pole, lista, data i godzina ma dokładnie `--gf` i pismo `--tin` 18 px (blok „WZORZEC: jedno pole” w `app.css`; wartości wybrane przez właściciela suwakami, v994), podpis pola `--tlab` 14, okno od boków ekranu `--okm` 10, nazwy w wierszach ustawień 16; podpowiedź w polu 15: poniżej 16 Safari na iPhonie przybliża ekran. Drugim zabezpieczeniem jest `maximum-scale=1` w `src/index.html`; nie usuwaj go.
- **Lista działań `.acl` / `.aci`**: wiersz `--gr` z ikoną z lewej, napisem i ewentualnie `small`/strzałką; groźne na końcu i czerwone (`.bad`). Tak wyglądają: działania w rozwiniętym celu dnia, pod planem wyjazdu, „Dzień N”, Pakowanie, menu ⋮ karty miejsca i szlaku (`#nickpop`). Nowe menu rób z tych klas, bez samotnych ikon i stosu przycisków.
- **Lista wyboru**: każdy `select.sel` dostaje nakładkę `ddEnh` (`10c-widgets`): zamknięta ma 44 px (w oknach i rozwinięciach `--gf`) i nigdy nie ucina napisu (zawija; krótsza wersja napisu w `data-short`), w menu pozycje po `--gr`, wybrana z ptaszkiem. W wierszu `.aci` jest bez ramki, wartość z prawej, działa dotyk w cały wiersz. Nie zmniejszaj `.ddb` lokalnie. Wyjątek: strzałka „Więcej rankingów” (`#rkx`) używa systemowej listy.
- **Rozwinięty cel dnia** (`panel()` w `16b`, `.pitx`): na całą szerokość dnia (`--pr` = szerokość ikon z prawej), kolejno: fakty, kto dodał z małymi pigułkami „Za”/„Przeciw” w tym samym rzędzie (`.pxv`), komentarze, działania.
- Strzałka zwijanych sekcji: w dół = zwinięte, w górę = rozwinięte.

## Dolny pasek, zakładki, aktywny wyjazd (v886, CSS „dolny pasek, zakładki w ekranie i plus”)
- Nagłówek jest taki sam na wszystkich zakładkach: Skied/Hiked there, powiadomienia `#bell`, Znajomi `#frbtn`, zębatka `#acct`. Znajomi otwierają się z własnym wpisem w historii (`openFriends`): „wstecz” i drugie stuknięcie wracają na poprzedni ekran, w dolnym pasku nic nie jest wtedy zaznaczone.
- Pasek: Mapa, Plany, Tier lista (`tier`), Staty. `NAVG` w `15` mówi, które ekrany (`.view`) należą do przycisku; pierwszy otwiera się po kliknięciu, ponowne kliknięcie zostaje na otwartym. Nazwy ekranów i adresy `#…` bez zmian (`wyjazdy`, `wyjscia`, `statystyki`, `ranking`), nowy to `znajomi`; `#plany` i `#staty` też działają.
- Zakładki w ekranie: `.mtabs` w `src/index.html` (Wyjazdy/Wyjścia/Pakowanie, Moje/Rankingi), klik = `show()`, `.view.sg` = bez animacji paska. W otwartym wyjeździe ukryte (`#v-wyjazdy.intrip`).
- Wybór (decyzja właściciela 27.12, górka usunięta): dolny pasek = sama ikona grubsza i w kolorze; zakładki (`.mtabs`, `.ftabs`) = kreska na linii; zakładki na karcie miejsca i szlaku (`.pht`) = pływająca pigułka w linii z kółkami „wstecz” i menu, wybrana z tłem. Wyszukiwanie w Google („Więcej informacji”) stoi zawsze od razu pod opisem. Filtry (kraje przy wyborze miejsc) = pigułki z delikatnym tłem, wybór z dwóch = `.seg`. Zakładki Planów są przyklejone u góry. Na mapie żadnych rysunków gór.
- Lista i tier lista na telefonie: przy przewijaniu w dół liczby z nagłówka się chowają, w górę wracają (`roll` w `15-tabs-mode`, `body.hcomp`). Na mapie liczby **nie** chowają się po przesunięciu (decyzja właściciela 31.12).
- **Skupienie** (`focusUI` w `15-tabs-mode`, `body.foc`, tylko telefon): przy czynności z własnym wyjściem (układanie trasy na mapie, otwarta lista pakowania, otwarty wyjazd) nagłówek i dolny pasek znikają, mapa nie przeskakuje. Nowa taka czynność: dopisz warunek w `focusUI` i warstwę w `lwLayers`. Panel układania (`rtCard`) jest domyślnie zwinięty do nazwy, liczb i „Zobacz trasę”, strzałka pokazuje resztę.
- Ekran startowy B (jedna grań, miękkie przejście) cofnięty 27.12 na prośbę właściciela: zostaje ukośny podział zima/lato. Wdrożone 27.12: strona miejsca G, szlak D, Staty Rankingi / Ja. Czeka: wybór kraju.
- Róg ekranu (`#fabx`, `16d`: `fabKind`, `fabActs`; v918, decyzja właściciela): na Mapie, Liście, w Planach i Znajomych przycisk „Aktywny wyjazd” tylko wtedy, gdy jest aktywny wyjazd (`curTrip`: trwa albo ustawiony ręcznie), z menu: Otwórz wyjazd, Nowy wydatek, Rzecz do kupienia; bez niego nie ma nic. W otwartym wyjeździe okrągły plus: Nowy wydatek, Rzecz do kupienia, Propozycja. „Byłem” i „Planuję” **nie wracają** do tego menu (miejsce znajduje się lupką), a nowy wyjazd i wyjście dodaje się w Planach. Wydatek dodany z rogu nie otwiera wyjazdu.
- **Małe przyciski na mapie (decyzja właściciela, świadome odstępstwo od widocznych 44 px)**: „Aktywny wyjazd” (`#fabx.fabact`) ma wysokość 27 px, pismo i linię legendy; Lista, Filtry, „Usuń filtry” i lupka 30 px; pole dotyku do 44 px daje niewidoczne `::after`. Te przyciski, legenda i „Aktywny wyjazd” to jedna rodzina: półprzezroczyste z rozmyciem (`--pn` 62%, mniej nie, bo napis traci kontrast), cienka ramka, prawie bez cienia, pismo 600; „Aktywny wyjazd” ma pulsującą kropkę akcentu, pełny kolor akcentu właściciel odrzucił; włączony filtr ma ramkę i napis akcentu. Podpis map `#mattr`: 9 px (poza skalą pisma), jedna linia, bez tła, półprzezroczysty, przy samej krawędzi nad rzędem przycisków; jego pole dotyku sięga pod przyciski (`z-index` 2 wobec 3). Okrągły plus w wyjeździe bez zmian.
- **Mapa** (układ na życzenie właściciela; jeden rząd na dole wrócił do starego po godzinie, 1.01.2027): u góry Lista, Filtry i „Usuń filtry” (`#mall`), pod nimi ikony (`.mapchips2`: lupka i nagrywanie; przycisk 3D `#m3chip` ukryty, 3D wyłącza się w Ustawieniach), szerokie jak Lista i Filtry razem (`--mcw`); na dole legenda-przełącznik. Prawy dolny róg: z aktywnym wyjazdem jego przycisk (w menu też nagrywanie, „Gdzie jestem” i „Zapytaj AI”), bez wyjazdu kółka `.mapcor`: czat AI (`#aibtn`, na razie tylko administrator) i „Gdzie jestem” (`#mebtn`).
- Nagłówek bez paska postępu (usunięty na życzenie właściciela: przy setkach miejsc nic nie mówi, a zabiera miejsce). Na telefonie za liczbami dwa delikatne pasma gór (`header::after`, bez dodatkowej wysokości; wariant A z 26.12).
- Jedno tło nagłówka i ekranu (bez poświaty na `body`), pasma gór za liczbami rozpływają się ku dołowi, Staty od v1081 bez krajobrazu pod nagłówkiem (zakładki u góry, podium Rankingów jako obrazek), dawniej karta (decyzja właściciela; wcześniejsze karty z obrazkiem i osobne pasma zastąpione).

## Klocki przebudowy (`src/js/05b-sceny.js`, CSS `/* sceny górskie */`; grań i okładki na liście wyjazdów i w otwartym wyjeździe, odcisk przy ośrodku wyjazdu)
- Grań: `granSvg(wartości, {m,W,H,top,seed,las,pora})`: szczyt na wartość, tło w warstwach, schronisko zawsze w siodle, podpisy na wierzchu, słońce z dala od najwyższych szczytów; ten sam `seed` = ten sam rysunek. Letni wyjazd: `granDni(dni)` (najwyższy punkt dnia; `ct:"j"` = niższa góra z jeziorem w niecce za pierwszym wzgórzem). **Najwyżej 5 szczytów**: dłuższy wyjazd łączy dni w grupy, podpis wtedy tylko nad najwyższym.
- **Okładki wyjazdów** (`05c-okladki.js`): sceny rysowane w kodzie, osobne zimą (`OKW`, 8) i latem (`OKS`, 10), każda w 4 porach (`PORY`: świt, dzień, zachód, noc; niebo i światło w `NIEBO`, kolor przez `poraKol`). `okWybor(wyjazd)` → scena, pora, tryb; `okSvg(scena, {m,p,W,H,seed})`; na ekranie `tripArt` (`16c`). Wybór na koncie, bez SQL: `TCOV[id].o` = scena, `.p` = pora. Bez wyboru: zimą scena dobrana do miejsca, latem grań z dni, pora różna dla każdego wyjazdu. Dawne klucze z drugiej pory roku tłumaczy `OKA`. Nowa scena: górne ~95 px po lewej zostaw na nazwę, kolory tylko `#rrggbb` przez `C()`.
- Pliki `okladki/*.svg` (8 rysunków) i `okladka(miejsce, tryb)`: tylko publiczne strony miejsc i obrazy linków (`seo.mjs`, `podglady.py`); `okladka` daje też klucz do zimowej sceny.
- Odciski: `odciski/<8 znaków id>.json` robi `python3 tools/odciski.py` z `pistes/` (uruchom po odświeżeniu tras lub dodaniu ośrodka w Alpach/PL); w kodzie `odcHtml(r)` (flaga) + `odcFill(kontener)` (dociąga rysunek). Zimowa lista ośrodków ma odcisk zamiast flagi (`.flg.oi`; przy sortowaniu innym niż krajami mała flaga przed opisem w wierszu), długie listy przez `odcLazy(kontener)` (tylko widoczne wiersze).
- Wysokości punktów letnich: `hikeNameHgt(h)` = liczba z nazwy miejsca, **jedyna, którą wolno pokazać jako tekst**. `hikeHgt(r, h)` = ta sama, a gdy jej nie ma, `src/wysokosci.json` (z Colaba `tools/wysokosci.ipynb` → `tools/wysokosci.py`; `hgtLoad()` pobiera przy pierwszym użyciu), brak = 0. Wartości z pliku służą tylko do kształtu rysowanych gór: część jest bardzo błędna (niedokładne pinezki), więc nigdy ich nie wypisuj. Nigdy nie szacujemy.

## Kolory gór w 3D (27.12, uwagi właściciela)
- Ta sama paleta co płaska mapa (mniej zieleni, cieplej), za to rzeźba wyraźniejsza niż na płasko. Kolory: `M3_PAL` w `14h-3d.js`.
- Zimą spokojnie: 2–3 bliskie odcienie, bez białych szczytów, lasów i skał; cienie wyraźne, żeby było widać bryłę gór (od 28.12). Kolejność wzroku: trasy, wyciągi, teren. Latem to samo łagodniej: szlaki i punkty przed terenem.

## Obrazy 9:16 (`10m-obrazy.js`)
- Lato (Staty → Dni → „Udostępnij”, rok wybrany na górach): zakładki `rok` (do 5 najwyższych celów roku w grani o wschodzie słońca; liczby tylko z `hikeNameHgt`), `kolekcja` (znaczki `punktSvg` 3×4, puste pola kreskowane, powyżej 12 najwyżej ocenione i „+N”) i `mapa` (jasna mapa przybliżona do odwiedzonych; ląd z `loadGeo`, kraje z `countries.json`). Dane: `STM.YE[rok]` (`p` miejsca, `c` cele).
- `openShare("gory", okres)` z „Udostępnij” na górach sezonów (Staty → Dni; druga zakładka okna = dawna mapa, `"period"`) i `openShare("odcisk", ośrodek)` z „Udostępnij” przy „Wizyty” na karcie ośrodka (`obrBtn`: tylko „Byłem”, własny profil i ośrodek z odciskiem).
- Treść w polu x 64–940, y 170–1510, reszta to miejsce na opis i przyciski TikToka (tam tylko las). Adres `mountained.pl` na stałe.
- Liczby tylko z wizyt; niewpisane dni, km i prędkość znikają (bez dni: liczba wizyt). Najwyżej 10 sezonów, zawsze z wybranym. Góry przez `granSvg` z `pw` (szczyty tylko w tej szerokości).

## Systemowe „wstecz” (`lwLayers`, `lwSync` w `11f`)
- Jedna lista otwartych warstw od spodu do wierzchu: wyjazd, lista pakowania, karta (niska, pełna, szlak), lupka, menu „Aktywny wyjazd”, okna `#acctov` (okno otwarte z ustawień = dwie warstwy), obraz, karta osoby, zdjęcie, menu ⋮, `#appdlg`, lista wyboru; w przewodniku tylko on. Na warstwę przypada jeden wpis historii `{lw: n}`; „wstecz” zamyka wierzchnią, zamknięcie przyciskiem zdejmuje wpis.
- Nowe okno przez `ovBox()` działa samo. `#appdlg` i inne własne okna: ustaw na elemencie `_x` (funkcja zamykająca), a nowy rodzaj dopisz w `lwLayers`. Nie wołaj `pushState` ani `history.back()` przy oknach (wyjątek: `openFriends`).
- Cudza mapa (`RO`): warstwami są tylko okna, karta jak dawniej nie ma wpisu.

## Powrót do ustawień (v885)
- Okno otwarte z „Profil i ustawienia” (też `#acctov`, przez `ovBox()`) po zamknięciu wraca do ustawień w to samo miejsce: `SETBK` (przewinięcie), zdejmuje go `closeAccount()`. Gdy z okna ma się wyjść do aplikacji (miejsce, wyjazd, przewodnik, dolne menu), wołaj `leaveAccount()`.
- Logowanie w tle po starcie nie zamyka ustawień (`attachDone` w `03-state`). Po `history.back()` adres zakładki jest poprawiany (`lwHash` w `11f`), inaczej klik w dolne menu z ustawień cofał na starą zakładkę.

## Staty (v897, CSS „Staty: góry sezonów, tier lista zwinięta, podium i ranking”)
- „Moje”: góry sezonów zamiast tabeli „Sezony narciarskie”; „Rankingi”: podium z trzech szczytów, pod nim lista 4+. Jeden pełny przycisk („Pokaż na mapie”, w pustym widoku „Dodaj wizytę”). Bez emoji na kafelku ulubionego kraju.
- Szczegóły działania: `statystyki.md`.
- Ten sam wzorzec obejmuje okna (`#acctov>.card`, `.dlgc`), edycję wydatku, filtry, waluty, pakowanie i Ustawienia: blok „WZORZEC: gęste okna” w `app.css`.

## Okna z własnym rysunkiem (wybrane przez właściciela, 12.2026)
- **Nowy wyjazd** = bilet (`16j`, `.nwt`): wyjazd powstaje dopiero po „Utwórz”; cel z podpowiedzi zmienia rysunek i zimą ustawia ośrodek (`base`); zaproszenia przez `tripInvite`.
- **Filtry mapy** = zwijane wiersze (`.mfr`, `MFO` = rozwinięty), z prawej bieżąca wartość; „Wyczyść” tylko gdy coś ustawiono.
- **Niska karta**: nazwa, wysokość z prawej, w tle blada grań `lwProfil` (ozdoba, nie dane).
- **Powiadomienia** (`inboxCard`, `.npg`) = zwykła pełna strona jak ustawienia: „Czeka na Ciebie” (prośby i zaproszenia z przyciskami), „Dziś”, „Wcześniej”; nowe mają jaśniejsze tło i kropkę, przy kółku osoby znaczek rodzaju (`NIC`). Tablica z pinezkami cofnięta 25.12.
- **Kolor statusu**: „Byłem” zawsze zielone, „Planuję” zawsze żółte (`--stv`, `--stp`; na przyciskach ramka i jasne tło, nie pełny kolor akcentu). `--ok` jest ten sam zimą i latem.
- **Logowanie** (`loginCard`, `openLogin`): pełny ekran z nocną sceną trybu; formularza nie ma już w ustawieniach (tam wiersz „Zaloguj się”).
- **Brak internetu** (`15b-mgla`): mgła na mapie po 3 s bez sieci, „Pokaż mapę” ją chowa, powrót sieci zdejmuje.
- Odrzucone: ozdobne pakowanie, rozliczenie w osobnym oknie, zabawne napisy na przyciskach.
- **Punkty huba** = zwarte kafelki (`metaR`, `.hkic`): znak miejsca (szczyt, jezioro, drogowskaz) w kolorze trudności, wysokość przy nazwie, jedna linia faktów; „byłem” zielonkawy, „planuję” żółtawy. „Ty 4” = własna ocena.
- **Ikony, jedno znaczenie** (25.12): zębatka = tylko ustawienia, ołówek = edycja wizyty i notatki, `⋯` = więcej opcji, zakładka (`IC.plan`) = „Planuję”, kalendarz = daty i Plany. Liczba nowych rzeczy tylko na dzwonku, przy Znajomych jej nie ma.
- **Słowa**: Zakopane = „miejsce”, Rysy = „cel”, trasa złożona z celów = „trasa” (ma „punkty”). „Wyjścia” zostają.
- **Okna** (25.12): strona (ośrodek, wyjazd, profil osoby, powiadomienia, ustawienia) = strzałka z lewej; wysuwane okno = ✕ z prawej; pytanie = dwa przyciski.
- **Daty wyjazdu** (26.12): jedno pole „Kiedy” (edycja i nowy wyjazd, `rangeField`/`dpRange`, `10c`): arkusz z miesiącami w pionie, pierwsze stuknięcie = początek, drugie = koniec, wcześniejszy dzień zaczyna od nowa; zmiany dopiero po „Gotowe”. Pozostałe pola dat mają zwykły kalendarz `dpEnh`.
- **Pigułki w oknach** (26.12): nigdy się nie łamią, rząd przewija się w bok do krawędzi okna (36 px, scroll-snap; CSS „rzędy pigułek w oknach”). Wybrana wjeżdża do widoku tylko przy otwarciu (`pillShow`, `10d`).
- **Kolor przycisków** (26.12): przytrzymanie `#mode` przez 450 ms otwiera dymek (`modePop`, `15`): kółka bieżącego trybu i jasny/ciemny; zwykłe stuknięcie przełącza tryb. Ustawienia → Wygląd: podgląd `lkDraw` (`10d`) i rzędy kółek zima/lato; kolor drugiego trybu zmienia tylko podgląd.
- **Ustawienia** (`setPages` w `10g`, 26.12): jedna przewijana strona bez podstron. Sekcje `.setsec[data-sec]` (Wygląd z językiem, Mapa, Konto, Dane, Pomoc, admin też Admin) z nagłówkiem 17 px, u góry przyklejone skróty `.setjump`; `setGo(klucz)` przewija do sekcji. Na dole Wyloguj, źródła, wersja i za linią „Usuń konto”.
- Obrazy 9:16 w 3D (`14i-obraz3d.js`): `m3` = ośrodek („Udostępnij” przy wizytach) albo zaliczony cel („Obraz 9:16” na stronie szczytu), `rok3` = ostatni rok z danymi, zima i lato razem (Staty → Udostępnij → 3D). Mapa rysuje się raz poza ekranem (`o3Shot`) i znika; zawsze jasny teren; podpis źródeł na obrazie jest wymagany.
- Obraz wyjazdu w 3D (`trip3`, `obrTrip3`): tylko gdy wszystkie cele mają pinezki i mieszczą się w 35 km (`trip3dOne`), zimą gdy jest jeden ośrodek; inaczej zostaje obraz z okładką. Przycisk obok „Zobacz plan w 3D” i „Obrazek z wyjazdu” po powrocie.
- **Zaproszenie do wyjazdu** (`16m-zaproszenie.js`): `#trip/<id>.<kod>` → podgląd (`trip_preview`) z planem w 3D, „Dołącz” / „Nie teraz”; bez konta logowanie dopiero po „Dołącz”. Zaproszenie w localStorage 14 dni (`skibeen.join`, `go` = kliknięto Dołącz), więc przeżywa nową kartę i brak nicku (`saveProf` → `tryJoin`).
- Komputer (`body.wide`, koniec `app.css`): lista po lewej bez odcisków tras (na telefonie zostają), przyciski mapy 32 px, karta miejsca w skali listy (tytuł `--t30`, tekst `--t15`), zakładki Planów wyśrodkowane, pigułki rankingów zawijają się.
- Komputer, okna (`body.wide`): wszystkie na środku ekranu (formularze nie są arkuszami od dołu), widok trasy jako okno do 960 px; pola `--tin` 15 px, przyciski mapy 32 px, w otwartym wyjeździe zakładki Planów zostają.
- Komputer: gdy lista jest widoczna, „Filtry” i lupa na mapie są schowane. Opinia na stronie szlaku ma ten sam wygląd co na karcie ośrodka (`.phqc`).

# Nawigacja i nagrywanie: koncept (27.12)

Pomysł właściciela: na bazie „Przejdź trasę” zrobić coś w stylu nawigacji i nagrywania śladu, połączone z punktami i trasami. Wdrożone: etap 1 i większość etapu 2 (opis: `mapa.md`, „Jesteś przy punkcie” i „Jestem na trasie”). Reszta to plan. Gdy kolejny etap powstanie, jego opis idzie do `mapa.md`.

## Koncept w pięciu zdaniach
1. Planujesz punkty i łączysz je w trasę.
2. „Przejdź trasę” pokazuje przed wyjściem, jak się idzie.
3. W górach zerkasz na telefon: gdzie jesteś na trasie, ile zostało, gdzie skręcić.
4. Przy punkcie aplikacja pyta „Byłem?”, a Ty jednym dotknięciem potwierdzasz.
5. Po powrocie punkty są już odhaczone z datą, a Staty, cele na sezon i wyjazd wiedzą o tym same.

Najważniejszy jest krok 4, bo łączy teren z tym, po co jest ta aplikacja. Dlatego powstał pierwszy i działa bez trasy i bez nawigacji.

## Zasada
**Pomagamy wrócić na trasę i wiedzieć, ile zostało. Nie prowadzimy za rękę.** GPS w wąskiej dolinie potrafi pokłamać o kilkadziesiąt metrów, a szlak bywa zamknięty. Dlatego w tekstach „Gdzie jestem na trasie”, nie „nawigacja”, i zawsze dopisek, że w terenie prowadzą znaki i mapa. Dziś do pójścia jest Mapy.com (`mapa.md`, „Bez nawigacji”): zmiana tej zasady to decyzja właściciela.

## Co już mamy
| Potrzebne | Jest | Brakuje |
|---|---|---|
| Linia trasy po szlakach | `rtLine` (`14j`), graf `RN` | kierunku na odcinkach poza szlakiem |
| Zakręty, czas, wysokość w każdym miejscu | `wkPlan` (`14m`): `T`, `marks`, `at`, `at2` | nic |
| Moja pozycja | `16l`: `meWatch`, `mePos`, kropka `meEl` | dokładność i kierunek w widoku trasy |
| Mapa bez zasięgu | `16n`: mapa, teren i szlaki wyjazdu w telefonie | to samo dla pojedynczej trasy |
| „Byłem” na miejscu | `ptNear` / `ptShow` (`16l`): karta przy punkcie | to samo na ekranie trasy i zbiorczo po odblokowaniu telefonu |
| „Byłem” później | `rtWent`, `hikeDateEdit` | nic |
| Pomoc | `16o` (`sosOpen`): numery i współrzędne | nic |
| Ślad z zegarka | import GPX i Apple Health (`10h`), dziś tylko zjazdy narciarskie | dopasowanie letniego śladu do szlaków |

## Czego nie da się na stronie
- **Tło:** strona (także dodana do ekranu początkowego) dostaje położenie tylko, gdy jest otwarta i widoczna. Zablokowany telefon albo inna aplikacja = przerwa w śladzie.
- **Ekran:** można poprosić telefon, żeby nie wygaszał ekranu (Screen Wake Lock). Na iPhonie z ekranu początkowego działa od iOS 18.4. Kilka godzin świecącego ekranu mocno zużywa baterię.
- **Prawdziwe nagrywanie całego dnia** wymaga aplikacji ze sklepu: ten sam kod w opakowaniu (np. Capacitor) i dodatek do położenia w tle.

## Powiadomienie o punkcie
Cel: stoję na Giewoncie, telefon mówi „Giewont”, dotykam „Byłem” i chowam telefon.

| Gdzie jest aplikacja | Co widać | Stan |
|---|---|---|
| otwarta mapa | karta „Jesteś przy punkcie”: „Byłem” albo „Nie teraz”, na Androidzie krótka wibracja | **działa** |
| otwarta trasa („Jestem na trasie”) | ta sama karta w panelu trasy, numer punktu się zapala | **działa** |
| telefon był zablokowany, odblokowuję | „Minąłeś 2 punkty: Morskie Oko, Czarny Staw. Byłem na obu / Wybiorę”. Strona nie widziała drogi, ale na trasie wiadomo, że między ostatnim a obecnym miejscem były te punkty | **działa** |
| ekran zablokowany | zwykłe powiadomienie systemu z przyciskiem „Byłem” | tylko aplikacja ze sklepu, etap 5 |

Zasady, już w kodzie:
- do 60 m od punktu, odczyt nie gorszy niż 50 m i co najmniej 6 s na miejscu, żeby przejście obok nie pytało;
- jedno pytanie naraz, tylko o punkty bez „Byłem”; gdy punkt jest w „Planuję”, karta to mówi;
- „Nie teraz” ucisza ten punkt do zamknięcia aplikacji; odejście na 150 m chowa kartę;
- nie wchodzi na otwartą kartę miejsca, układanie trasy ani okna;
- zapis z dzisiejszą datą, „Cofnij” przez 8 s, bez zasięgu działa tak jak każde „Byłem”.

Dlaczego nie powiadomienie na zablokowanym ekranie już teraz: strona nie zna wtedy położenia. Obejście przez serwer wymagałoby wysyłania mu położenia, a obiecujemy, że zostaje w telefonie. W aplikacji ze sklepu robi to sam telefon: zgłasza mu się okolice punktów, a on budzi aplikację. iPhone pilnuje najwyżej 20 takich miejsc naraz, a trasa ma do 17 punktów, więc się mieści (sprawdzić przed budową). Promień musi być tam większy, ok. 100–150 m, i dopiero potem dokładny odczyt.

Zima: w ośrodku jest „Dopisz dzisiejszy dzień” w panelu „Gdzie jestem”. Samo pytanie dopiero, gdy ktoś jest na trasie narciarskiej, bo w promieniu 8 km od ośrodka można po prostu mieszkać.

## „Idę” i „Jeżdżę” bez planu
Nagrywanie z odhaczaniem punktów i liczeniem zjazdów: `nagrywanie.md`.

### Wysyłanie do Stravy (sprawdzone 28.12, propozycja)
- Da się: `POST /api/v3/uploads`, zakres `activity:write`, plik GPX z czasem przy każdym punkcie, `sport_type` = `Hike`, stały `external_id` (Strava odrzuca powtórki).
- `client_secret` nie może być na stronie: wymiana i odświeżanie tokenu w funkcji Supabase, tokeny w bazie niedostępne dla klienta.
- Założenie aplikacji wymaga płatnej subskrypcji Stravy. Na start 1 konto, po samodzielnym podniesieniu 10, dalej ocena Stravy.
- Decyzja właściciela 28.12: od razu przycisk „Wyślij do Stravy” w podsumowaniu wyjścia, na razie tylko dla jego konta (limit 1 wystarcza). Ręczne wrzucanie GPX odpada, bo wymaga komputera. Konto łączy się raz w ustawieniach, wysyła dopiero człowiek. Przed budową `prawne/index.html`.

## Etapy (każdy ma sens sam)

### 1. „Jesteś przy punkcie”: gotowe
Bez trasy, na mapie. Do sprawdzenia w terenie: czy 60 m i 6 s to dobre liczby na szczycie, przy jeziorze i w lesie. Duże jezioro ma jeden punkt, więc brzeg bywa dalej niż 60 m: wtedy dla jezior większy promień.

### 2. „Jestem na trasie” (na stronie, bez tła): działa od 27.12
Zapis jednej trasy na brak zasięgu działa (`offRoute` w `16n`, przycisk „Bez zasięgu”), uprzedzenie o łańcuchach 300 m wcześniej też. Wejście z dnia wyjazdu działa (`16p`). Zostało: wejście z okna 3D i strony celu, okno `rtWent` na końcu, pytanie o kierunek, gdy dwa miejsca pasują, i sprawdzenie w górach.
Zerkasz na telefon, więc tło nie jest potrzebne.
- Wejście: przycisk w widoku trasy i w oknie 3D, obok „Przejdź trasę”. Ten sam panel co w filmie, zamiast ludzika moja kropka.
- Pokazuje: następny zakręt i odległość („za 200 m w lewo, zielony szlak”), następny punkt, ile zostało km, podejścia i czasu, profil z miejscem, w którym jestem. Droga za mną gruba, reszta cienka.
- Jak liczyć: rzut pozycji na linię trasy, szukany **tylko w pobliżu ostatniego miejsca** (kilkaset metrów w przód i trochę w tył). Inaczej na trasie tam i z powrotem albo na pętli przeskoczy na zły odcinek. Po dłuższej przerwie okno szukania rośnie z czasem, a gdy pasują dwa miejsca, aplikacja pyta, w którą stronę idę.
- Punkty: karta z etapu 1 w panelu i pytanie zbiorcze po odblokowaniu.
- Pozycja gorsza niż ok. 50 m: pokazać „słaby GPS” i nie zmieniać wskazówki.
- Czas do celu: jak w szacunku, a po ok. 30 min marszu mnożony przez moje prawdziwe tempo tego dnia.
- Dane szlaków i terenu trasy zapisać w telefonie przy wejściu (`16n` dla jednej trasy), bo zasięg zniknie.
- Na końcu to samo okno co dziś (`rtWent`), z zaznaczonymi punktami, które potwierdziłem.

### 3. Ostrzeżenia (zejście z trasy już działa)
- Ponad ok. 60 m od linii przez kilka kolejnych odczytów: „Jesteś ok. 120 m od trasy” i strzałka do najbliższego jej miejsca. **Nie wyznaczać skrótu na przełaj.** Gdy obok jest inny szlak z grafu: „Jesteś na zielonym szlaku”.
- Zmierzch: gdy czas do celu wychodzi po zachodzie słońca (`sunTag`), ostrzeżenie z godziną.
- Odcinek z łańcuchami (`RTE.chain`): uprzedzenie przed nim.

### 4. Testowe nagrywanie z włączonym ekranem
- Tylko dla chętnych, z jasnym opisem: działa, dopóki ekran świeci.
- Ciemny ekran nagrywania: czas, km, podejście, duży „Zakończ”. Mapa po dotknięciu.
- Zapis co ok. 10 m albo 5 s, od razu do pamięci telefonu (IndexedDB), żeby zamknięcie aplikacji nie skasowało śladu. Przerwa w śladzie zostaje przerwą, nie prostą kreską.
- Po wyjściu: ślad dopasowany do szlaków → propozycja, które punkty odhaczyć → film „Przejdź trasę” z prawdziwym czasem → GPX.

### 5. Aplikacja ze sklepu
- Powiadomienia o punktach, nagrywanie i wskazówki przy zablokowanym ekranie, wibracja na zakręcie, zegarek dopiero potem.
- Wymaga: kont deweloperskich, zgody na położenie w tle i uzasadnienia jej przed sklepami, osobnej ścieżki publikacji. Decyzja dopiero, gdy etap 2 i 3 okażą się używane.

## Ekran po ekranie (etapy 2 i 3)
1. **Widok trasy.** Obok „Przejdź trasę” przycisk „Jestem na trasie”. Pojawia się tylko, gdy jest zgoda na położenie albo można o nią zapytać, i gdy jestem do ok. 1 km od linii. Dalej: „Do trasy masz 12 km” i dojazd (`IC.plane`, jak wszędzie).
2. **Początek.** Aplikacja zapisuje teren i szlaki trasy w telefonie i mówi krótko: „Zapisane, działa bez zasięgu”. Jeśli stoję w środku trasy, liczy od miejsca, w którym jestem, a nie od startu.
3. **W drodze.** Ten sam panel co w „Przejdź trasę”: u góry strzałka i „Za 200 m w lewo”, pod spodem szlak i następny punkt. Trzy liczby: ile zostało czasu, km i podejścia. Profil z moim miejscem. Mapa 2D lub 3D, moja kropka zamiast ludzika. Zamiast pauzy i tempa jeden przycisk „Pomoc” (`16o`).
4. **Punkt.** Karta „Jesteś przy punkcie”, taka sama jak na mapie: „Byłem” i „Nie teraz”. Wskazówka czeka pod nią i wraca po odpowiedzi. W schronisku z szarlotką dodatkowo znak szarlotki (`.hkpie`).
5. **Poza trasą.** Pasek w kolorze ostrzeżenia: „Ok. 120 m od trasy” i strzałka do niej. Panel nie skacze i nic samo nie przelicza trasy. „Zmień trasę” otwiera kreator z moją pozycją jako startem (własna pinezka `!lon,lat`).
6. **Słaby GPS, brak zgody, brak zasięgu.** Zawsze jedno zdanie, co się dzieje, i ostatnie pewne miejsce z godziną.
7. **Koniec.** „Jesteś na miejscu”, prawdziwy czas obok szacowanego, okno `rtWent` z zaznaczonymi punktami. Stąd „Wyślij” (obraz 9:16 albo film).

Zerknięcie po odblokowaniu telefonu ma od razu pokazać ten ekran w tym samym miejscu, bez wchodzenia przez mapę.

## Jak to się łączy z resztą aplikacji
| Funkcja | Połączenie |
|---|---|
| Miejsce i cele | na stronie celu „Ułóż trasę tutaj” → trasa → w terenie → „Byłem” na punktach, które naprawdę minąłem |
| Własne trasy | jedyne źródło drogi; nawigacja nie wymyśla własnych tras |
| „Przejdź trasę” | przed wyjściem film, w drodze ten sam ekran z moją kropką, po powrocie film z prawdziwym czasem |
| Wyjazdy | dzień z trasą ma rano na karcie „co teraz” (`16k`) przycisk „Ruszam”; po powrocie dzień sam proponuje odhaczenie |
| Mapa bez zasięgu | wyjazd zapisany w telefonie (`16n`) ma od razu trasy ze swoich dni |
| Wyjścia i znajomi | w wyjściu wszyscy mają tę samą trasę; po powrocie jedno „Byliśmy” dla chętnych; pozycji na żywo nie pokazujemy |
| Staty i cele na sezon | dojścia mają datę, więc wpadają do właściwego roku, rankingu „Najwyżej” i celów (`goalCount`) bez dodatkowej pracy |
| Pogoda i zmierzch | ostrzeżenie, gdy czas do celu wychodzi po zachodzie (`sunTag`) |
| Zima | „jesteś na trasie nr 5” w ośrodku; bez prowadzenia, licznik zjazdów dopiero w etapie 5 |

## Żeby pasowało, a nie było drugą aplikacją w środku
- **Punkt jest najważniejszy, trasa to sposób, żeby do niego dojść** (zasada z `jak-to-dziala.md`). Wynikiem wyjścia są odhaczone punkty. Sam ślad jest dodatkiem i nie trafia do Statów jako osobny byt.
- **Jeden ekran na trzy chwile:** przed (ludzik), w trakcie (moja kropka), po (film z prawdziwym czasem). Te same liczby, kolory i miejsca przycisków, więc nie ma czego się uczyć.
- **Bez nowej zakładki i nowego rodzaju danych.** Wejścia są tam, gdzie ktoś już jest: strona celu, widok trasy, dzień wyjazdu.
- **Te same słowa:** „Byłem”, „Planuję”, „Trasa”. Bez „aktywności”, „treningu” i „nagrania” w pierwszych etapach.
- **Nic samo się nie zapisuje.** Aplikacja podpowiada, człowiek potwierdza, „Cofnij” działa jak wszędzie (`undoBar`).

## Sytuacje, o których trzeba pamiętać
| Sytuacja | Zachowanie |
|---|---|
| Ten sam punkt dwa razy (powrót) | liczy się kolejność na trasie, pytanie „Byłem?” tylko za pierwszym razem |
| Punkt już odhaczony | bez pytania; data dochodzi do listy dni (`hd`), nie zastępuje starej |
| Punkt obok szlaku (do 250 m) | dojście liczone od miejsca, gdzie linia jest najbliżej punktu |
| Punktów nie łączą szlaki | nie ma prowadzenia (tak jak nie ma „Przejdź trasę”), zostaje kropka i Mapy.com |
| Zjazd kolejką | szybki skok poza szlakiem: wstrzymać wskazówki, wznowić, gdy znów jestem na linii |
| Wejście inną drogą niż na trasie | punkt na mecie i tak da się odhaczyć; nie ma „nie zaliczono” |
| Zawrócenie w połowie | „Zakończ tutaj” proponuje tylko minięte punkty, reszta może zostać w „Planuję” |
| Kilka dni (schroniska) | każdy dzień wyjazdu ma swoją trasę; bez łączenia w jedną |
| Kilka osób z wyjazdu | każdy odhacza u siebie; wspólne „Byliśmy” tylko dla tych, którzy potwierdzą |

## Budowa w kodzie
- Nowy plik obok `14m-spacer.js`. Z niego wydzielić wspólny panel (wskazówka, liczby, profil, linia za mną), żeby film i teren nie miały dwóch wersji tego samego ekranu.
- `naPlan` = `wkPlan` bez części filmowej. `naAt(plan, pozycja, ostatnie)` → `{ m, bok, pewne }`: miejsce na linii w metrach, odległość od niej i czy odczyt jest wiarygodny. Czysta funkcja, łatwa do sprawdzenia.
- Stan trwającego wyjścia w `localStorage` (`skibeen.wt`: trasa, start, ostatnie miejsce, minięte punkty), żeby przeżył zamknięcie aplikacji. Ślad (etap 4) w IndexedDB.
- Położenie z jednego źródła: `meWatch` (`16l`), bez drugiego nasłuchu. GPS stoi, gdy ekran jest niewidoczny.
- Kolory i kamera z `14m`, w 3D te same zasady płynności (linia na terenie co ok. 3,2 s).
- Flaga jak przy 3D: `NAV_ON` w kodzie i `?nav=1` na próbę. Cofnięcie = jedna wartość.
- Test bez gór: `naAt` karmione zapisanymi odczytami i sztucznym śladem z błędem 5, 20 i 60 m, na trasie z zakosami, na pętli i na drodze tam i z powrotem.

## Decyzje właściciela przed startem
1. Czy zmieniamy zasadę „do pójścia jest Mapy.com”.
2. Nazwa: „Jestem na trasie” (propozycja) czy inna. Słowa „nawigacja” unikamy.
3. Zdecydowane 27.12: punkt pyta na miejscu, a zatwierdza człowiek.

## Dane i prywatność
- Pozycja i ślad zostają w telefonie. Na konto trafia tylko to, co ktoś sam zapisze (odhaczone punkty, km). Zapis śladów na koncie = nowe dane: `prawne/index.html` i osobna zgoda.
- Ślad pokazuje, gdzie ktoś mieszka albo śpi: przy wysyłaniu ucinać początek i koniec (np. 200 m).

## Do sprawdzenia, zanim zaczniemy
1. Dokładność GPS w Tatrach w kieszeni i w ręce (dolina, las, grań): kilka spacerów z zapisem odczytów.
2. Zużycie baterii na godzinę przy świecącym ciemnym ekranie.
3. Czy blokada wygaszania działa na iPhonie właściciela z ekranu początkowego.
4. Czy dopasowanie do linii nie gubi się na zygzakach i na drodze tam i z powrotem. Można to testować bez gór: puścić zapisany ślad jak film.

**Następny krok:** spacer z „Jestem na trasie” i poprawienie liczb (60 m, 6 s, 50 m).

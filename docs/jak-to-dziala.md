# Jak to wszystko działa (i dlaczego)

Opis całości dla właściciela i nowej osoby. Szczegóły techniczne są w pozostałych plikach `docs/` (odnośniki w nawiasach).

## Po co i co to jest
Mountained to „gdzie już byłem i gdzie chcę być” w górach. Ma dwa światy: **Skied there** (zima: ośrodki narciarskie) i **Hiked there** (lato: huby, czyli miejscowości lub rejony, a w nich punkty i szlaki). Działa w przeglądarce, bez sklepu z aplikacjami, można dodać ją do ekranu telefonu. Konto nie jest wymagane: bez niego dane zostają w telefonie, z nim synchronizują się przez Supabase (`supabase.md`, `social.md`).

## Zasady, które widać w całej aplikacji
- **Kliknięcie nic nie przerzuca.** Bez samoczynnego przewijania, zmiany zakładki czy zoomu, żeby nie gubić miejsca. Wyjątek: wynik z wyszukiwarki leci na mapie do znalezionego miejsca, bo po to się szuka.
- **Nic nie może zginąć.** Notatki i wizyty zapisują się na bieżąco, także gdy ktoś zamknie okno bez „Zapisz”.
- **Punkty są ważniejsze niż trasy** (lato). Liczy się „byłem na Giewoncie”, niezależnie którędy. Trasa z punktów przenosi „Byłem” na punkty.
- **Ostrożnie z nowościami dla wszystkich.** Rzeczy w budowie widzi najpierw tylko admin.

## Co się jak robi
| Czynność | Jak | Co się dzieje |
|---|---|---|
| Odhaczenie miejsca lub szlaku | „Byłem” / „Planuję” na karcie | zmienia liczniki, kolor kropki na mapie, staty i rankingi |
| Wybór miejsca lub szlaku | stuknięcie na mapie, na liście lub w wyszukiwarce | mapa płynnie leci na miejsce i pokazuje niską kartę; stuknięcie w kartę otwiera pełną stronę |
| Następny / poprzedni szlak | przesunięcie w bok | oszczędza wracanie do listy |
| Zamknięcie karty | przesunięcie w dół lub ✕ | wraca się tam, gdzie się było |
| Data, ocena, notatka | na karcie, po „Byłem” | z nich powstają sezony i rankingi (`karta.md`, `statystyki.md`) |
| Odznaczenie „Byłem” | ten sam przycisk drugi raz | tylko chowa: ocena i data wracają po ponownym zaznaczeniu; na stałe kasuje menu ⋮ |
| Własna trasa | zakładka „Trasy” w hubie | punkty po kolei, „📍” stawia własny punkt (np. parking), potem Mapy.com (`karta.md`) |
| Wyjazd | Plany → „Wyjazdy” (okładki) | plan dni, koszty i rozliczenie ze znajomymi (`wyjazdy.md`) |

## Pierwsze wejście (`src/js/16h-wejscie.js`)
- Tylko nowa osoba (`wpFresh`: bez konta, miejsc, wyjazdów, flag `skibeen.picked`/`skibeen.tour`). Ekran startowy nie znika, tylko zamienia się w wybór zima/lato (`__spl.first` → `wpChoice`); ukośny podział zima/lato, wybrana połowa zajmuje cały ekran i wchodzi `wpPlaces()`: kolekcja szarych kółek (popularne, kraje), które po zaznaczeniu nabierają koloru; lupka odsłania szukanie i pole „Wypisz”. Obrazki celów: ręcznie narysowane w `05b-sceny.js` (`PKT_R`) i `05e-obrazki.js` (całe Zakopane, 10 celów z Włoch), reszta z `goraSvg`/`jezioroSvg`.
- Zaznaczenie zapisuje się od razu jak zwykłe „Byłem” (lato: punkt w `done`), a w grani u góry rośnie szczyt. „Pomiń” zostawia to, co już zaznaczono. Potem mapa i propozycja poradnika.
- Linki (`#trip/…`, `#u/…`, `?p=…`, zakładki) omijają ten ekran (`WP_DEEP`); pokaże się przy następnym zwykłym wejściu.
- Obrazki: ręcznie narysowanych jest tylko sześć polskich (`PKT_R` w `05b-sceny`), nie dodajemy kolejnych. Reszta sama: jezioro po nazwie (`jezioroSvg`), góra (`goraSvg`, wysokość tylko dla kształtu), ośrodek = odcisk tras, a bez tras góra.

## Mapa
- **Z daleka** widać miejsca (ośrodki lub huby), żeby nie było tłoku.
- **Z bliska latem** hub „rozpada się” na swoje punkty i szlaki, a jego kropka znika, bo była tylko zgrupowaniem. Próg zależy od rozrzutu punktów: zwarty rejon rozkłada się później niż rozległy.
- Podkład z bliska jest dokładniejszy (rzeźba terenu, ścieżki). Ukryte są rzeczy, które udawały informację: lodowce (niezrozumiałe białe plamy), numery dróg, punkty usługowe. Nazwy miejscowości pojawiają się późno i są przygaszone, żeby nie wyglądały jak szlaki.
- **Ścieżki** z podkładu widać od zoomu ok. 12. Na 12 dane mapy zawierają głównie duże szlaki, od 13 większość oznakowanych.
- Kolory: kropki pokazują stan (byłem / planuję / nie), przebiegi szlaków (gdy zaimportowane) trudność.
- W Ustawieniach można włączyć szczegółowy podkład na stałe (`mapa.md`).

## Trasy narciarskie i ulubione (zima)
- Po przybliżeniu widać trasy z OpenStreetMap/OpenSkiMap. Stuknięcie pokazuje „Nazwę (numer)”; nazw brakuje tam, gdzie nikt ich nie wpisał w danych (ręczne dopiski: `PS_NAMES`).
- Ulubione: przytrzymanie trasy albo serce, jeden klik zamiast ocen 1–5. Tylko w ośrodku z „byłem”, żeby głos miał podstawę.
- Karta ośrodka → „Zobacz trasy”: czarne, czerwone, niebieskie od najczęściej polecanych (zielonych nie ma). Na mapie moje i 3 najczęstsze w kolorze są po prostu grubsze (bez dodatkowych kolorów).
- Liczby są anonimowe i wspólne dla wszystkich; wymagają `social22.sql` w Supabase.

## Sieć szlaków (lato)
Kolorowe linie szlaków wczytują się tylko przy miejscach z „byłem”/„planuję” i przy układanej trasie, żeby mapa się nie zacinała.

## Własna trasa i „Przejdź trasę”
- **Układanie:** przytrzymanie mapy zaczyna trasę, każde stuknięcie dokłada punkt. Linia sama idzie po znakowanych szlakach. Krążek z numerem jest wszędzie taki sam: kolor to trudność, zielony = zaliczone, szachownica = start, flaga = meta. Na dole kilometry, podejście, czas i profil.
- **Film z dnia na nartach:** narciarz albo snowboardzista jedzie spokojnymi łukami, na szybkich odcinkach schodzi do pozycji zjazdowej, a na wyciągu siedzi na krzesełku, jedzie gondolą, orczykiem, talerzykiem albo taśmą, zależnie od rodzaju wyciągu na mapie.
- **„Przejdź trasę”:** ludzik (do wyboru kilka postaci i zwierzątek albo kropka) idzie po gotowej trasie. Panel można przeciągnąć w dół, żeby widzieć więcej mapy. Najpierw wczytuje się mapa całej drogi, żeby marsz był płynny. Odcinki z łańcuchami są zaznaczone na czerwono. Wszystkie szlaki w okolicy są cienkie, a droga za nim robi się gruba. Lecą czas, kilometry i wysokość, a na rozwidleniach pojawia się „W lewo” albo „W prawo” z kolorem szlaku i następnym celem.
  - Domyślnie w 3D, „2D/3D” przełącza w trakcie bez zaczynania od nowa. Mapa obraca się w stronę marszu, więc „w lewo” jest po lewej. Gdy góra zasłania ludzika, kamera patrzy bardziej z góry.
  - Profil to suwak. Ruszysz mapą: ludzik idzie dalej, „Śledź” do niego wraca. „Wstecz” kończy film, a nie zamyka trasę.
  - Po co: przed wyjściem widać, jak się idzie i gdzie skręca, a przy okazji jest to po prostu ładne. Trwa 10–40 s zależnie od trasy, bo ma być krótką zapowiedzią.
  - Skąd zakręty: tylko z miejsc, gdzie szlaki się rozchodzą. Zakosy na ścieżce nie są zakrętami. To podgląd, nie nawigacja, i tak jest podpisany.
  - Przycisk jest tylko wtedy, gdy wszystkie punkty łączą znakowane szlaki i są dane o wysokości.
- **„Jesteś przy punkcie”:** gdy latem stoisz z otwartą mapą przy szczycie albo jeziorze, w którym jeszcze nie byłeś, pojawia się karta z „Byłem” i „Nie teraz”. Nic nie zapisuje się samo. Przy zablokowanym telefonie to nie zadziała: strona nie zna wtedy położenia.
- **„Jestem na trasie”:** ten sam ekran co „Przejdź trasę”, ale zamiast ludzika Twoja kropka. Pokazuje następny zakręt i ile zostało, przy punkcie pyta „Byłem?”, a gdy telefon był w kieszeni, pyta o minięte punkty. Po zejściu z trasy mówi, jak daleko jest do niej, ale nie prowadzi na przełaj. Działa, gdy aplikacja jest otwarta. W domu można to obejrzeć przez „Próbę w domu”. „Zawróć” pada tylko, gdy trasa wraca po własnych śladach (`wkBack`); ciasny zakręt to „Ostro w lewo/prawo”. W wyjeździe przy celu można mieć trasę z aplikacji obok Mapy.com, wspólną dla ekipy. To pomoc, nie nawigacja: prowadzą znaki i mapa.
- **„Idę” i „Jeżdżę” (nagrywanie):** start w panelu „Gdzie jestem”. Latem zapisuje drogę, sam odhacza punkty na liście wyjścia i przed rozejściem pokazuje, dokąd idzie każda droga. Zimą liczy zjazdy i rozpoznaje trasy oraz wyciągi; każda droga pod górę to wjazd, także wyciąg spoza mapy albo podejście z nartami. Przerwę włączasz sam albo robi się po 5 minutach stania. Każdy zjazd i przerwa zostają w karcie ośrodka („Dni na nartach”), rekordy w „Analizie jazdy” na dole Statów; tak samo dni z importu (GPX, Apple Zdrowie, baza .db), jeśli plik ma trasę GPS. „Do kieszeni” to czarny ekran bez dotyku, bo strona widzi położenie tylko przy włączonym ekranie. Na końcu podsumowanie: poprawiasz, zapisujesz, oglądasz film z przejścia albo bierzesz GPX. Zabita aplikacja, brak zasięgu i przerwy: `nagrywanie.md`.
- Dalszy pomysł na prowadzenie w terenie: `nawigacja.md`.

## Informacje o szlaku
Trudność, czas i ocena w jednym rzędzie, żeby były widoczne od razu. Zachód słońca liczy sam telefon (bez internetu) i pokazuje według swojego zegara. Pogoda pochodzi z Open-Meteo. „Mapy.com” i „Dojazd” oddają nawigację aplikacjom, które robią ją lepiej. „Więcej informacji” to zwykłe wyszukiwanie.

## Animacje i ruch
Mają pokazywać, co się właśnie stało, i trwają ułamek sekundy.

| Gdzie | Co | Po co |
|---|---|---|
| Ekran startowy | trwa tyle, ile ładowanie (najmniej 0,3 s); potem całość łagodnie gaśnie (bez przelotu gór, decyzja właściciela) | nie każe czekać, łączy start z aplikacją |
| Niska karta | stuknięcie w punkt mapy: nazwa, liczby, ocena, kółka znajomych, „Byłem” i „Planuję”; wybrany punkt rośnie i ma poświatę w swoim kolorze | mapa zostaje widoczna; niska karta rośnie za palcem w pełną (można się rozmyślić w połowie), „wstecz” i przeciągnięcie w dół składają ją z powrotem; im szybszy palec, tym szybciej karta dojeżdża (`swingMs`, 0,16–0,26 s), a pociągnięta za krótko opada na miejsce |
| Karta miejsca | z mapy i niskiej karty wjeżdża od dołu, z listy, rankingu i wyjazdu z prawej (widok pod spodem cofa się), zamyka tak samo (na komputerze panel z lewej); w pierwszej klatce nagłówek, przyciski i liczby, reszta tuż po niej, mapa 3D po ruchu; u góry prawdziwa mapa z trasami albo punktami; „wstecz” wraca do niskiej karty | wiadomo, skąd przyszła i jak ją zamknąć, a otwarcie nie przycina |
| Przejście hub ↔ punkty | stara mapa wygasa płynnie, punkty rozchodzą się z huba i wracają do niego | widać, że to te same miejsca, bez mignięcia |
| 3D na mapie | mapa się przechyla, kolor rozlewa się od środka: najpierw doliny, potem szczyty, a góry wyrastają; trwa tyle, ile wczytywanie (z pamięci ok. 1,2 s); powrót do 2D zmywa kolor szybciej | ekran ładowania w przenośni: zakrywa chwilę, w której dochodzą kafelki |
| „Byłem” | pierścień, zielona kropka leci z przycisku w pierwszą liczbę nagłówka, która podskakuje (przy zasłoniętym nagłówku sam pierścień), puls na mapie | mała nagroda i potwierdzenie, bez konfetti |
| Nagłówek | liczby doliczają się, (bez paska postępu) | postęp |
| Strona szlaku | linia trasy rysuje się raz | pokazuje kierunek, potem nie przeszkadza |
| Układanie trasy | nowy punkt lekko wyskakuje, nowy odcinek dorysowuje się w ok. 0,4 s (nie w 3D) | widać, co właśnie doszło |
| „Przejdź trasę” | ludzik idzie, linia rośnie za nim, przy zakręcie zwalnia; na końcu kamera odjeżdża na całą trasę; przy ograniczonym ruchu mapa stoi | pokazuje drogę po kolei, a nie gotową kreskę |
| Śnieżynka | w 3D znika, po powrocie na płasko wraca | w 3D pokazujemy trasy, nie liczby |
| Zima / lato | przejście kolorem przez ekran; śnieg albo promienie słońca w nagłówku (chmurki zdjęte: wchodziły na liczby) | od razu widać tryb |
| Zmiana ekranu (strony, zakładki w ekranie, okna, ustawienia, Koszty) | jedno przenikanie 0,16 s bez przesunięcia (`xfade` w `src/app.css`, `xfade()` przy zmianie treści w miejscu); znak i kolor dolnej zakładki reagują w tej samej klatce co palec, menu i listy wyboru mają własne krótkie pojawienie i zniknięcie (`ghostOut`, 0,12 s) | spokojnie i od razu |
| Ładowanie | szare migoczące paski | wiadomo, że coś się wczytuje |

Przy włączonym w telefonie „ogranicz ruch” przelot punktów i część animacji są wyłączone.

## Wygląd
Domyślnie jasny, zima błękitna, lato ziemisty brąz; kolor przycisków można zmienić. Historia decyzji i cofniętych pomysłów: `ui.md`.

## Jak powstaje i trafia do ludzi
Źródła są w `src/`, `tools/ship.sh` buduje, testuje oba tryby i publikuje na mountained.pl. Numer wersji (`APPV`) musi rosnąć, bo po nim telefony poznają, że mają pobrać nowe pliki. Współrzędne i przebiegi szlaków przygotowują notatniki Colab (`strona.md`, `mapa.md`), bo pobieranie ich trwa długo i wymaga otwartego internetu.

## Utrzymanie tego pliku
Zmiana mechaniki, gestu lub animacji: popraw odpowiedni wiersz w tym samym commicie.

Pierwsze wejście (`16p-wejscie-pole.js`): zimą wiersz „Masz to w innej aplikacji?” otwiera import nad tym ekranem i wraca z zaznaczonymi ośrodkami (stuknięcie ich nie odznacza). Pole „Wypisz, gdzie byłeś” dzieli tekst po przecinkach i liniach, dopasowuje z literówkami (`wpMatch`), od razu zapisuje „Byłem”; usunięcie z tekstu odznacza tylko to, co dodało pole. Przy kilku trafieniach pyta „które?”.

## Lżejsza mapa
Gdy mapa przy przesuwaniu regularnie się przycina, aplikacja sama wyłącza najcięższe rzeczy po kolei (samoczynne 3D, cieniowanie gór, pełna ostrość) i mówi o tym raz. Na szybkim sprzęcie nic się nie zmienia; wybór ręczny jest w ustawieniach.

## Położenie i nagłówek
GPS włącza się dopiero po „Gdzie jestem” albo przy nagrywaniu. Na telefonie przesunięcie mapy chowa liczby w nagłówku, stuknięcie w nagłówek je przywraca.

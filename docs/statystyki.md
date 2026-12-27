# Statystyki i rankingi

- Rankingi: `07-ranking.js` (tier list: zimą ośrodki `v.t`, latem przebyte szlaki `v.ht[i]`; w obu przełącznik Twój kraj / reszta świata `tierReg`, kraj z `homeCC()`); statystyki: `09-stats.js`, `08-groups.js`;
  moje rankingi: podium `myKinds`/`myData` (`09c-staty.js`), reszta z `OPTS` w `renderStats("rank")`; rankingi społeczności `rkData`;
  wiersze rankingów mają `data-id` i klik otwiera kartę miejsca, a z `data-hi` (wiersze szlaków i koron) od razu stronę szlaku;
  `stats()` (`04-logic.js`) zwraca `km` = suma km z wizyt (`kmSki`), a bez nich suma km tras ośrodków;
  ten sam wybór w kafelku nagłówka i na obrazkach (`periodData`); tłumaczenia: `tr()`, `I18N`, `I18P`.

## Tier lista (dolny pasek, `#v-tier`: `#tiers`)
- Na górze jedno pytanie naraz (`tierAsk`: nazwa i S–D, „Nie do oceny”, „Później”), niżej lista do przeciągania. Dwa dotknięcia nazwy przenoszą ją do „Nie do oceny” na samym dole i z powrotem (`tierSet`; osobne pola `v.nt` / `v.nh[i]`, nie są tierem i nigdzie się nie liczą).
- Zawsze rozłożona do układania (cudzy profil tylko do czytania), pod nią lista życzeń i „Gdzie jechać dalej”.

## Kolory krajobrazu
- Lato, jasny motyw: niebo według pory dnia (`scPora`: świt, dzień, zachód; w nocy świt). Ciemny motyw `sd`, zima `w`.

## Staty → Ja (`#v-statystyki`: `#stats`, `#statfoot`)
- Co najmniej dwa sezony (lata) z datami: góry = sezony, liczby sezonu, „Gdzie w tym sezonie” z paskami, tabela „Sezon po sezonie”. Mniej: na szczytach trzy największe miejsca (`stTop`), a zimą kafelek importu.
- Na telefonie góry (`.scene`) są przyklejone, treść na nie wjeżdża; nagłówek dostaje tło, gdy treść do niego dojdzie (`scHeader`).
- Jeden krajobraz (v1016, wariant A właściciela; `scSvg`, `stMountain`, `SC_K`): scena `#stsc` zaczyna się na samej górze ekranu, na telefonie pod nagłówkiem (`body.scn`: nagłówek przezroczysty, bez pasm i `#fx`; po przewinięciu `body.scx` daje mu tło). Zimą szczyt = sezon (wysokość = dni, bez dni liczba ośrodków), latem szczyt = rok (odhaczone cele, bez celów miejsca); wybrany większy, w pełnym kolorze, z chorągiewką i podpisem „3 cele”, reszta blada; wiele sezonów przewija się w bok (min. 58 px na szczyt). Stuknięcie wybiera sezon (`STSEL`). Latem w jasnym motywie poranek, w ciemnym zmierzch; zima zawsze wieczór.
  Sezon X/X+1 = lipiec–grudzień X + styczeń–czerwiec X+1 (jak `periodOptions`); wizyta bez miesiąca liczy się do sezonu kończącego się w jej roku.
  Szlak liczy się w roku z daty (`hd`), bez daty tylko gdy wszystkie pobyty w miejscu są z jednego roku (inaczej „Szlaki bez daty · N”).
- Pod sceną jasna karta (`.mtabs` jako dwa duże napisy): trzy liczby (`stFacts`: zimą km, ośrodki; latem miejsca, kraje; plus różnica do poprzedniego roku „niż w”), miejsca sezonu jako wiersze `.smt-li` (**żadnych rysunków, odcisków ani flag przy nazwach miejsc w Statach i Rankingach**, decyzja właściciela), „Pokaż na mapie” (zima), „Udostępnij” jako okrągła ikona w karcie.
- „Od początku” (dawne kafelki), źródła danych (`#statfoot` w `src/index.html`).

## Staty → Rankingi (`#comrank`, `09c-staty.js`, `renderRank`)
- Otwiera się pierwsze. Przełącznik Wszyscy / Moje (`RKWHO`), wybór rankingu pod górami (`.rks-kinds`, `rkPick`; mój: `RKMY`, społeczności: `RKSEL`).
- Podium = trzy szczyty w tym samym krajobrazie (`#rksc`, `rkPodium`); przełącznik Najlepsze / Popularne / Planowane / Trasy (tylko zima: ulubione trasy `get_run_favs`), pozostałe rankingi pod strzałką (`#rkx`): najwięcej ocen, km jednego dnia, polskie, a latem też ocen szlaków i szarlotki (`rkKinds`).
  Latem „Popularne” i „Planowane” mają przełącznik Szlaki (domyślnie) / Miejsca (`comKind`). Ptaszek = tu byłeś. Porównania ze znajomymi nie ma (właściciel: to popisywanie się).
  Na cudzym profilu bez ptaszków.
- Kolekcje lato (`09b-crowns.js`, w „Moich rankingach”, wspólne `crownCard`): `kbpCard` – Korona Beskidów Polskich PTT (`KBP`, 9 szczytów z `KGP`), `kttCard` – Turystyczna Korona Tatr PTT (`KTT`, 60 pozycji PL+SK, pusta lista szlaków = „brak szlaku w bazie”, Orla Perć i pętle Czerwonych Wierchów zaliczają swoje szczyty), `kgpCard` – Korona Gór Polski (lista `KGP`: szczyt → szlaki `[hub, nazwa]`, zdobyty = odhaczony któryś szlak; przy zmianie nazwy szlaku popraw `KGP`); `stampCard` – pieczątki schronisk (test) z pola `sk` szlaków, zebrana = odhaczony szlak do chaty albo szarlotka `v.sz`.
- „Gdzie jechać dalej” (`07b-recommend.js`, dół zakładki Tier lista, pod tierami i listą życzeń, tylko zima, kraje `REC_CC`): przewidywana ocena = 3,5 + wagi wszystkich×cechy i efekt ośrodka z ocen społeczności (`recBase`) + własne wagi×cechy i podobieństwo (`REC_W`) z tierów (najmocniej)/gwiazdek/„Byłem” (najsłabiej) (jedna regresja grzbietowa; cechy `recFeat`: km, wysokość, udział łatwych i czarnych tras; siła `REC_P`, `REC_L`, `recNoise`; plus `REC_CT` za kraj, w którym ktoś był), pod nazwą kraj, km, wysokość, powód jednym zdaniem (`recWhy`: najbardziej podobny z lubianych i cecha, która go odróżnia; wzorce w `I18R`), pasek tras wg trudności (gdy jest `d`) i ocena użytkowników; prognozy nie pokazujemy; siły wag z ocen ważności właściciela, bez limitu na region; przy <3 lubianych pole dodawania ulubionych jako „Byłem”.
- **Na ten sezon** (`09d-cele.js`): w Staty → Ja, do 3 celów; gotowe liczą się z wizyt z datą (`goalCount`), własne odhaczane ręcznie. `GOALS` na koncie (`data.goals`), znajomi ich nie dostają (RPC zwraca tylko visits/hvisits/favr).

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

## Staty → Dni (`#v-statystyki`: `#stats`, `#statfoot`; `09e-dni.js`)
- Zakładki `.mtabs.sttabs`: latem Dni / Książeczka / Rankingi, zimą Dni / Rankingi (książeczka zimą niepotrzebna, decyzja właściciela). „Dni” otwierają się pierwsze.
- `dnDays()` składa wszystkie dni: zimą `dl` z importu, `skdAll()` i wizyty ręczne (bez dni, które mają swój zapis), latem nagrania `WDS.L`, cele z datą `hd` i pobyty bez celów. Cudzy profil: tylko z wizyt.
- Trzy widoki tych samych dni (`DN.v`): dziennik `dnList`, kalendarz `dnCal`, mapa `dnMap`. Wybrany sezon/rok w `STSEL` (`"all"` = wszystkie), okno wyboru `dnYears` z górami lat (`scSvg`, wysokość = dni).
- **Top 3** (`dnTop`, `DN_T`): miejsca 1–3 ze wszystkich dni, zimą prędkość, km, zjazdy, latem podejście, wysokość, dystans; liczone na bieżąco, więc lepszy dzień przesuwa starsze. Miejsce widać dopiero, gdy jest z kim przegrać. Też w zapisie dnia (`dnTopOf`).
- Mapa: latem ślady i zaliczone cele na sieci `szlaki/`, kilka miejsc jednego pasma razem (`DN_RG`: Tatry, Karkonosze, Bieszczady, Pieniny); zimą lekki SVG (`dnWMap`): kraje z `countries.json` i kółka ośrodków (wielkość = dni), bez MapLibre, bo mapa pojedynczego ośrodka była wolna i nic nie mówiła (decyzja właściciela). Zimą każdy dzień z datą otwiera zapis dnia, nie ośrodek. `dnDrop` zwalnia mapę przy wyjściu.
- Kształt dnia na nartach po lewej: ze śladu, liczony w tle, `localStorage skibeen.dnsh`.
- Pod dniami: udostępnianie, „Na ten sezon”, „Od początku”, Analiza jazdy, Moje nagrania, źródła danych.
  Sezon X/X+1 = lipiec–grudzień X + styczeń–czerwiec X+1 (jak `periodOptions`, `dnKey`); wizyta bez miesiąca liczy się do sezonu kończącego się w jej roku.

## Staty → Książeczka (`#v-ksiazka`: `#book`, tylko lato; `09g-ksiazeczka.js`)
- Korona Gór Polski (`KGP`), Korona Tatr Polskich (polskie i graniczne szczyty z `KTT`; nie ma osobnej oficjalnej listy), Turystyczna Korona Tatr (`KTT`), Korona Beskidów (`KBP`, podzbiór KGP); listy w `09b-crowns.js`. Szczyt zdobyty = odhaczony któryś szlak; przy zmianie nazwy szlaku popraw listę.
- Pasek wszystkich szczytów według wysokości (`ksStrip`), pod nim medaliony: najpierw zdobyte. Stuknięcie otwiera stronę szczytu.
- Rysunki w `09f-szczyty.js` (`KSZ`, 88 szczytów): kształt, udział skały i znak rozpoznawczy; kolory z pory roku pierwszego wejścia (`KSP`). Nowa korona = lista w 09b, wpis w `KSL` i rysunki w `KSZ`.

## Staty → Rankingi (`#comrank`, `09c-staty.js`, `renderRank`)
- Przełącznik Wszyscy / Moje (`RKWHO`), wybór rankingu pod górami (`.rks-kinds`, `rkPick`; mój: `RKMY`, społeczności: `RKSEL`).
- Podium = trzy szczyty w tym samym krajobrazie (`#rksc`, `rkPodium`); przełącznik Najlepsze / Popularne / Planowane / Trasy (tylko zima: ulubione trasy `get_run_favs`), pozostałe rankingi pod strzałką (`#rkx`): najwięcej ocen, km jednego dnia, polskie, a latem też ocen szlaków i szarlotki (`rkKinds`).
  Latem „Popularne” i „Planowane” mają przełącznik Szlaki (domyślnie) / Miejsca (`comKind`). Ptaszek = tu byłeś. Porównania ze znajomymi nie ma (właściciel: to popisywanie się).
  Na cudzym profilu bez ptaszków.
- **Żadnych rysunków, odcisków ani flag przy nazwach miejsc w Rankingach** (decyzja właściciela).
- Pieczątki schronisk w „Moich rankingach”: `stampCard` – pieczątki schronisk (test) z pola `sk` szlaków, zebrana = odhaczony szlak do chaty albo szarlotka `v.sz`.
- „Gdzie jechać dalej” (`07b-recommend.js`, dół zakładki Tier lista, pod tierami i listą życzeń, tylko zima, kraje `REC_CC`): przewidywana ocena = 3,5 + wagi wszystkich×cechy i efekt ośrodka z ocen społeczności (`recBase`) + własne wagi×cechy i podobieństwo (`REC_W`) z tierów (najmocniej)/gwiazdek/„Byłem” (najsłabiej) (jedna regresja grzbietowa; cechy `recFeat`: km, wysokość, udział łatwych i czarnych tras; siła `REC_P`, `REC_L`, `recNoise`; plus `REC_CT` za kraj, w którym ktoś był), pod nazwą kraj, km, wysokość, powód jednym zdaniem (`recWhy`: najbardziej podobny z lubianych i cecha, która go odróżnia; wzorce w `I18R`), pasek tras wg trudności (gdy jest `d`) i ocena użytkowników; prognozy nie pokazujemy; siły wag z ocen ważności właściciela, bez limitu na region; przy <3 lubianych pole dodawania ulubionych jako „Byłem”.
- **Na ten sezon** (`09d-cele.js`): w Staty → Dni, do 3 celów; gotowe liczą się z wizyt z datą (`goalCount`), własne odhaczane ręcznie. `GOALS` na koncie (`data.goals`), znajomi ich nie dostają (RPC zwraca tylko visits/hvisits/favr).
- Dni → dziennik (`dnRow`): jedna linia na dzień (ok. 46 px), bez ramek; obrazek tylko przy dniu ze śladem, nigdy zastępcza ikona nart czy buta (decyzja właściciela 31.12).

# Statystyki i rankingi

- Rankingi: `07-ranking.js` (tier list: zimą ośrodki `v.t`, latem przebyte szlaki `v.ht[i]`; w obu przełącznik Twój kraj / reszta świata `tierReg`, kraj z `homeCC()`); statystyki: `09-stats.js`, `08-groups.js`;
  rankingi „Moje” w `renderStats` (`OPTS`), rankingi społeczności w `09c-staty.js` (`rkData`);
  wiersze rankingów mają `data-id` i klik otwiera kartę miejsca, a z `data-hi` (wiersze szlaków i koron) od razu stronę szlaku;
  `stats()` (`04-logic.js`) zwraca `km` = suma km z wizyt (`kmSki`), a bez nich suma km tras ośrodków;
  ten sam wybór w kafelku nagłówka i na obrazkach (`periodData`); tłumaczenia: `tr()`, `I18N`, `I18P`.

## Tier lista (dolny pasek, `#v-tier`: `#tiers`)
- Na górze jedno pytanie naraz (`tierAsk`: nazwa i S–D, „Nie do oceny”, „Później”), niżej lista do przeciągania. Dwa dotknięcia nazwy przenoszą ją do „Nie do oceny” na samym dole i z powrotem (`tierSet`; osobne pola `v.nt` / `v.nh[i]`, nie są tierem i nigdzie się nie liczą).
- Zawsze rozłożona do układania (cudzy profil tylko do czytania), pod nią lista życzeń i „Gdzie jechać dalej”.

## Staty → Moje (`#v-statystyki`: `#stats`, `#statfoot`)
- Góry na górze (`stMountain`, `granSvg`): zimą szczyt = sezon, wysokość = dni na nartach; gdy nikt dni nie wpisał – liczba ośrodków (sezon bez dni wśród sezonów z dniami: wysokość = ośrodki, podpis „3 ośr.”). Latem szczyt = rok, wysokość = odhaczone szlaki (bez żadnych szlaków: miejsca). Liczba zawsze nad szczytem; przy wielu sezonach góry przewija się w bok (min. 58 px na szczyt). Stuknięcie wybiera sezon (`STSEL`).
  Sezon X/X+1 = lipiec–grudzień X + styczeń–czerwiec X+1 (jak `periodOptions`); wizyta bez miesiąca liczy się do sezonu kończącego się w jej roku.
  Szlak liczy się w roku z daty (`hd`), bez daty tylko gdy wszystkie pobyty w miejscu są z jednego roku (inaczej „Szlaki bez daty · N”).
- Zaraz pod górami linia sezonu (`stLine`, SVG): dni narastająco listopad–kwiecień (oś rozszerza się do danych spoza), wybrany sezon `--accent` 4 px z kropką i liczbą, poprzedni szary 2 px. Bez dni w sezonie liczy ośrodki, latem cele (oś rok) albo miejsca. Dzień z importu trafia w swoją datę, wizyta wpisana ręcznie na 15. dzień miesiąca, bez miesiąca na początek osi. Stuknięcie pokazuje wizyty z najbliższego punktu.
- Pod górami: liczby sezonu (ośrodki, wyjazdy, km, km dziennie; latem miejsca, szlaki, km), miejsca sezonu jako zwykłe wiersze `.smt-li` (**żadnych rysunków, odcisków ani flag przy nazwach miejsc w Statach i Rankingach**, decyzja właściciela), „Pokaż na mapie” (zima), „Udostępnij” na górach (tylko zimą: obraz sezonu, w oknie przełącznik Góry / Mapa; lato ukryte do przerobienia).
- „Od początku” (dawne kafelki), zwinięte „Moje rankingi” (`RKOPEN.mine`), źródła danych (`#statfoot` w `src/index.html`).

## Staty → Rankingi (`#comrank`, `09c-staty.js`, `renderRank`)
- Podium = trzy szczyty; przełącznik Najlepsze / Popularne / Planowane / Trasy (tylko zima: ulubione trasy `get_run_favs`), pozostałe rankingi pod strzałką (`#rkx`): najwięcej ocen, km jednego dnia, polskie, a latem też ocen szlaków i szarlotki (`rkKinds`).
  Latem „Popularne” i „Planowane” mają przełącznik Szlaki (domyślnie) / Miejsca (`comKind`). Ptaszek = tu byłeś. Porównania ze znajomymi nie ma (właściciel: to popisywanie się).
  Na cudzym profilu bez ptaszków.
- Kolekcje lato (`09b-crowns.js`, w „Moich rankingach”, wspólne `crownCard`): `kbpCard` – Korona Beskidów Polskich PTT (`KBP`, 9 szczytów z `KGP`), `kttCard` – Turystyczna Korona Tatr PTT (`KTT`, 60 pozycji PL+SK, pusta lista szlaków = „brak szlaku w bazie”, Orla Perć i pętle Czerwonych Wierchów zaliczają swoje szczyty), `kgpCard` – Korona Gór Polski (lista `KGP`: szczyt → szlaki `[hub, nazwa]`, zdobyty = odhaczony któryś szlak; przy zmianie nazwy szlaku popraw `KGP`); `stampCard` – pieczątki schronisk (test) z pola `sk` szlaków, zebrana = odhaczony szlak do chaty albo szarlotka `v.sz`.
- „Gdzie jechać dalej” (`07b-recommend.js`, dół zakładki Tier lista, pod tierami i listą życzeń, tylko zima, kraje `REC_CC`): przewidywana ocena = 3,5 + wagi wszystkich×cechy i efekt ośrodka z ocen społeczności (`recBase`) + własne wagi×cechy i podobieństwo (`REC_W`) z tierów (najmocniej)/gwiazdek/„Byłem” (najsłabiej) (jedna regresja grzbietowa; cechy `recFeat`: km, wysokość, udział łatwych i czarnych tras; siła `REC_P`, `REC_L`, `recNoise`; plus `REC_CT` za kraj, w którym ktoś był), pod nazwą kraj, km, wysokość, powód jednym zdaniem (`recWhy`: najbardziej podobny z lubianych i cecha, która go odróżnia; wzorce w `I18R`), pasek tras wg trudności (gdy jest `d`) i ocena użytkowników; prognozy nie pokazujemy; siły wag z ocen ważności właściciela, bez limitu na region; przy <3 lubianych pole dodawania ulubionych jako „Byłem”.

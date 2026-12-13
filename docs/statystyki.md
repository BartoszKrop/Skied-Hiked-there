# Statystyki i rankingi

- Rankingi: `07-ranking.js` (tier list: zimą ośrodki `v.t`, latem przebyte szlaki `v.ht[i]`; w obu przełącznik Twój kraj / reszta świata `tierReg`, kraj z `homeCC()`); statystyki: `09-stats.js`, `08-groups.js`;
  rankingi w `renderStats` (`OPTS` moje, `COPTS` społeczności: latem najpierw „Najwyżej oceniane szlaki” (`ch`), potem „Najpopularniejsze” (`cv`, gdzie było najwięcej osób) i „Najczęściej planowane” (`cp`), obie z przełącznikiem Szlaki (domyślnie) / Miejsca `#rkkind` (stan `comKind`, dane szlaków z `COMH` przez `hikePop`;
  zimą bez przełącznika), dalej oceny, najwięcej ocen, szarlotki;
  bez rankingu „byli+planują”; moje rankingi zimą także „najwięcej km” i „najwięcej dni” w ośrodku (z `stays[].km`/`d`) oraz „Najwięcej km jednego dnia”, „Najwięcej km w jednej wizycie” i „Najszybsze dni” (`kmday`/`kmvis`/`fast`: pojedyncze dni z `dl`, a bez `dl` wizyta z `km`/`vm`;
  dla km dnia tylko gdy `d` = 1); bez rankingu „największe km tras”);
  wiersze rankingów mają `.rkl[data-id]` i klik otwiera kartę miejsca, a z `data-hi` (wiersze szlaków i koron) od razu stronę szlaku (handler w `08-groups.js`);
  `stats()` (`04-logic.js`) zwraca `km` = suma km z wizyt (`kmSki`), a bez nich suma km tras ośrodków;
  ten sam wybór w kafelku nagłówka i na obrazkach (`periodData`);
  zimą między kafelkami a rankingami jest stała karta „Sezony narciarskie” (widoczna też w widoku Społeczność;
  5 ostatnich, reszta pod „Pokaż wszystkie”; kolumny dni i km, gdy są dane (km pochodzą z importu Apple Health);
  wizyty z importu rozwijają się do dni przez `hiStayDet(x, 1)`;
  lista miejsc pokazuje też sumę km; `seasOf`/`seBody` w `renderStats`, `10g-account-stats.js`;
  sezon X/X+1 = lipiec–grudzień X + styczeń–czerwiec X+1, ta sama reguła co `periodOptions`;
  wizyta bez miesiąca liczy się do sezonu kończącego się w jej roku), a „Pokaż na mapie” ustawia filtr `OUTF`;
  tłumaczenia: `tr()`, `I18N`, `I18P`.
- Kolekcje lato (`09b-crowns.js`, w rankingach „Moje”, wspólne `crownCard`): `kbpCard` – Korona Beskidów Polskich PTT (`KBP`, 9 szczytów z `KGP`), `kttCard` – Turystyczna Korona Tatr PTT (`KTT`, 60 pozycji PL+SK, pusta lista szlaków = „brak szlaku w bazie”, Orla Perć i pętle Czerwonych Wierchów zaliczają swoje szczyty), `kgpCard` – Korona Gór Polski (lista `KGP`: szczyt → szlaki `[hub, nazwa]`, zdobyty = odhaczony któryś szlak; przy zmianie nazwy szlaku popraw `KGP`); `stampCard` – pieczątki schronisk (test) z pola `sk` szlaków, zebrana = odhaczony szlak do chaty albo szarlotka `v.sz`.
- „Gdzie jechać dalej” (`07b-recommend.js`, dół zakładki Ranking, pod tierami i listą życzeń, tylko zima, kraje `REC_CC`): przewidywana ocena = 3,5 + wagi wszystkich×cechy i efekt ośrodka z ocen społeczności (`recBase`) + własne wagi×cechy i podobieństwo (`REC_W`) z tierów (najmocniej)/gwiazdek/„Byłem” (najsłabiej) (jedna regresja grzbietowa; cechy `recFeat`: km, wysokość, udział łatwych i czarnych tras; siła `REC_P`, `REC_L`, `recNoise`; plus `REC_CT` za kraj, w którym ktoś był), pod nazwą kraj, km, wysokość, trasy wg trudności (gdy jest `d`) i ocena użytkowników; prognozy nie pokazujemy; siły wag z ocen ważności właściciela, bez limitu na region; przy <3 lubianych pole dodawania ulubionych jako „Byłem”.

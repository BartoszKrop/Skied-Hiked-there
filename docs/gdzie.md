# Gdzie czego szukać (czytaj fragmentarycznie)

Zasada: najpierw `python3 tools/f.py -s "wzorzec"` (plik, linia, funkcja), potem `python3 tools/f.py funkcja` albo `sed -n 'A,Bp' plik`. Numerów linii nie zapamiętuj (przesuwają się), szukaj po nazwie funkcji lub komentarzu sekcji.
Styl: `grep -n "komentarz sekcji\|#id\|.klasa" src/app.css`, potem `sed -n` na ten zakres. Reguły późniejsze w pliku nadpisują wcześniejsze (sprawdź ostatnią).

## Funkcje (plik → co)
| Temat | Plik: funkcje |
|---|---|
| Formularz logowania i rejestracji (znaczniki, pola `#lnick/#lemail/#lpass`) | `10b-social`: `accountCard` |
| Logowanie, rejestracja, przełącznik „Załóż konto” (`#lsw`), reset hasła | `10g-account-stats`: `bindAccount` (`pw`) |
| Panel „Profil i ustawienia”, sekcje, zwijanie | `10g`: `openAccount`, `setFold` · `10d-settings-tour`: `settingsCard`, `instSettingsHtml`, `bindSettings` |
| Przełącznik języka (PL/EN/DE/IT) | `10d`: `langBar` (klasa `.slang`) |
| Kolor przycisków, motyw | `10d`: `applyAccent`, `accSwatches` · `16-trips`: `applyTheme`, `syncBars` |
| Znajomi: lista, zaproszenia, powiadomienia | `10b-social`: `friendsCard`, `bindFriends`, `inboxCard`, `bindInbox`, `socLoad`, `nFmt` · `10g`: `openFriends`, `renderFriends` |
| Karta osoby (mapa, statystyki, listy) | `10i-person`: `openPerson`, `pcLoad`, `pcCalc` (dane), `pcBody` (treść), `pcRender` (ramka, zdarzenia, mapa), `pcList`, `pcMini` |
| Obrazy 9:16 na TikToka (sezon jako góry, odcisk ośrodka) | `10m-obrazy`: `obrGory`, `obrOdcisk`, `obrBtn` · okno `openShare` w `10-share-social` |
| Mapa na canvasie (karta osoby, obrazy do udostępnienia) | `10-share-social`: `drawMapPanel`, `loadGeo` · `10i`: `pcLandLoad` |
| Karta miejsca, szlaki, oceny | `11-sheet`: `openSheet`, `renderSheet0`, `hikeOps`, `catHtml` · edycja wizyt: `11b-edit-dlg` |
| Lista, filtry, sortowanie | `06-list`: `renderList`, `initListControls`, `matchR` |
| Mapy | `12-map` (SVG), `13-map-terrain`, `14-map-maplibre` (MapLibre), `14b` trasy, `14c` ślad |
| Statystyki | `10g`: `renderStats` (Staty → Moje) · `09c-staty`: góry `stMountain`, Staty → Rankingi `renderRank`/`rkData` · zakładka Tier lista `07-ranking` (`renderTiers`) |
| Grań, okładki wyjazdów, odciski ośrodków, wysokości szlaków | `05b-sceny` (`docs/ui.md`, „Klocki przebudowy”) |
| Wyjazdy i koszty | `16-trips`, `16b`–`16f` |
| Pakowanie | `16i-packs`: `renderPacks` |
| Nowy wyjazd | `16j`: `newTrip`, `tripInvite` |
| Logowanie | `10b-social`: `loginCard` · `10g`: `openLogin`, `bindAccount` |
| Brak internetu | `15b-mgla`: `mglaDraw` |
| Dolny pasek, zakładki, tryb zima/lato | `15-tabs-mode`: `NAVG`, `show`, `setMode` · plus: `16d` `fabActs` |
| Start aplikacji, instalacja, powitanie | `17-app-init`, `00-boot` (`APPV`) |
| Tłumaczenia UI | teksty `src/i18n/*.json` (dopisuj przez `tools/add_translations.py`), logika `01-i18n.js` (`tr`, `I18P`, `I18C`) |
| Import Apple Health/GPX | `10h-health-import` |

## CSS (`src/app.css`, szukaj po komentarzu sekcji)
| Temat | Szukaj |
|---|---|
| Karta osoby | `karta osoby (10i-person.js)`, selektory `#pc`, `#pcbg` |
| Panel „Profil i ustawienia” | `#acctov`, `v528: ustawienia`, `profil i ustawienia: karta profilu`, `.setf`, `.sbox`, `.slang`, `.prow` |
| Logowanie | `#acctov .lg`, `.lgi`, `.lin` |
| Znajomi, Obserwowani | `znajomi: chipy`, `Obserwowani:` |
| Karta miejsca / szlaków | `arkusz`, `#sheet`, `karty szlaków`, `.hike` |
| Wyjazdy, koszty | `wyjazdy`, `koszty wyjazdu`, `#trips` |
| Nagłówek, liczniki | `/* header */`, `#hstats` |
| Motyw jasny/ciemny | `motyw jasny`, zmienne `--bg --bg2 --text --mute --line --glass --accent` |

## Dokumentacja i testy
- Opis zachowania obszaru: tabela w `CLAUDE.md` → jeden plik `docs/`; wybieraj `grep -n słowo docs/*.md` zamiast otwierania.
- Podgląd wyglądu karty osoby bez konta: w Playwright ustaw `PC` na sztucznych danych (`PC.open=true; PC.u="x"; PC.mode="w"; PC.d={visits:{<id miejsca>:{s:"v",stays:[{y:2024,m:2,d:3,km:40,vm:60}],r:4}},hvisits:{}}; PC.cnt={followers:1,following:1,is_public:true}; pcBox().classList.add("on"); pcRender()`), potem jeden zrzut. Panel ustawień: `openAccount()` (po ~1 s).
- Zrzut tylko, gdy zmienia się wygląd; jeden, wycięty. Publikacja: `tools/ship.sh`; sama dokumentacja: zwykły commit bez `ship.sh` (bez podbicia wersji i buildu).

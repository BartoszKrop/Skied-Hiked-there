# Supabase

- Tabele używane z kodu: `outings`, `outing_members`, `outing_meet`, `outing_messages`, `profiles`, `suggestions`, `extra_places`, `shared_trips`, `trip_invites`, `friend_requests`, `notifications`, `opinion_likes`, `hike_opinion_likes`, `admins`.
  RPC m.in. `get_place_ratings`, `get_hike_ratings`, `get_place_opinions`, `get_hike_opinions`, `get_public_opinions` (`social26.sql`: strony `/miejsca/`, bez autora i nicku), `get_friend_profile`, `get_follow_counts`, `get_follow_list` (`social9.sql`: liczniki i listy obserwujących dla karty osoby;
  bez nich karta działa, ale bez liczników i list cudzych kont), `get_community_stats`, `get_hike_stats` (`social10.sql`: ile osób było/planuje na danym szlaku, ranking „Najwięcej osób było: szlaki” i „Najczęściej planowane: szlaki” latem, dane w `COMH`, ładowane w `loadCommunity`), `delete_my_account` (`social10.sql`: „Usuń konto” w koncie, `openDelAcct` w `10g-account-stats.js`;
  wymaga wpisania własnego nicka małymi literami i drugiego przycisku;
  kasuje wyjścia, wyjazdy, obserwowanie, powiadomienia, polubienia, profil i `auth.users`), `find_users`, `send_friend_request`, `join_trip`, `invite_to_trip`, `list_outings`, `create_outing`, `join_outing`, `respond_outing`, `leave_outing`, `delete_outing`, `send_outing_msg`, `nick_free`.
- `tools/schema-full.sql` – pełna struktura (tabele, funkcje, RLS, uprawnienia) do odtworzenia bazy od zera; odświeżanie: `tools/dump-schema.sql`.
- `tools/schema-snapshot.sql` – zrzut struktury tabel z Supabase (30.11.2026), tylko do wglądu, nie do uruchamiania;
  bez funkcji, RLS i uprawnień. Po większych zmianach bazy poproś właściciela o nowy zrzut (Supabase → Table Editor/Schema).
- Zmiany bazy: pliki `social*.sql` w katalogu głównym (nowe numerujemy dalej).
  Właściciel uruchamia je ręcznie w Supabase → SQL Editor; po dodaniu nowego pliku przypomnij mu o tym.
  Wersje SQL są idempotentne (`create or replace`, `if not exists`).
- Flaga `profiles.show_notes` jest martwa (od `social6.sql` domyślnie true i ignorowana w `get_hike_opinions`): komentarze są zawsze publiczne, ale tylko do odhaczonych szlaków (`done`).
- Serwer zwraca profile znajomych w całości; ukrywanie (np. notatek do nieodhaczonych szlaków) robi UI, a przy opiniach publicznych – SQL.
- Odświeżanie na żywo (`social8.sql` dodaje tabele do publikacji `supabase_realtime`): jeden kanał `live-<uid>` w `socRealtime()` (`10b-social.js`) nasłuchuje `notifications`, `friend_requests`, `trip_invites` (→ `socLoad`), `shared_trips` (→ `loadShared`), `outings`/`outing_members` (→ `loadOutings`, tylko gdy lista widoczna, inaczej `OUT.stale`) i `outing_messages` (→ `outRefresh` otwartego wyjścia).
  `SOC.live` = kanał połączony; wtedy odpytywanie zapasowe idzie rzadko (powiadomienia i wyjazdy co 10 min, otwarty czat co 2 min), bez kanału jak dawniej (15 s, 20 s, 7 s). Po powrocie do aplikacji, odzyskaniu sieci oraz zerwaniu i odzyskaniu kanału `catchUp()` dociąga od razu (max raz na 5 s).
  Oceny i dane znajomych (`profiles` – za duże do realtime) odświeża `liveSoft()` po powrocie do karty/fokusie, max raz na minutę.
- Wyjścia (`social7.sql`): latem dotyczą konkretnego szlaku (`outings.hike` = nazwa szlaku w hubie, wymagana w `create_outing`), zimą miejsca (ośrodki nie mają szlaków);
  wygasają dzień po terminie (czyszczenie w `list_outings`, bez crona);
  punkt zbiórki w osobnej tabeli `outing_meet` widocznej tylko dla przyjętych.
  „Zaproś innych na ten dzień”: mała ikonka osób w nagłówku dnia wyjazdu, obok „＋” (`.tdout` w `.dact`, `outDayBtn` i `outFromTrip` w `16e-outings`;
  po utworzeniu ikonka jest podświetlona i ma licznik osób; dopasowanie po `trip_id` + dacie dnia) → `create_outing` z `ptrip`/`ptday`;
  osoby z wyjazdu (`shared_trips.members`) trafiają do wyjścia automatycznie, tylko właściciel wyjazdu.
- `social14.sql`: tabela `signup_src` (tylko insert własnego wiersza) i RPC `admin_stats()` (tylko dla `admins`) – kafelki, wykres nowych kont 14 dni i źródła w panelu admina (`adminStats` w `10f-places-admin.js`).
- Czat testowy „Co polecasz?” (`10k-ai.js`; kółko na mapie, menu aktywnego wyjazdu i Ustawienia, tylko admin) → funkcja `supabase/functions/ai-polecaj` (wejście widzi tylko admin, funkcja odpowiada każdemu zalogowanemu; Gemini, sekret `GEMINI_API_KEY`, darmowy próg). Przed udostępnieniem innym: płatny Gemini (warunki Google dla EOG), limit na osobę, wpis w `prawne/`.
- Skan paragonu → funkcja `supabase/functions/paragon` (tylko admin, sprawdzane też w funkcji; ten sam `GEMINI_API_KEY`). Przed udostępnieniem innym: płatny Gemini, limit na osobę, pełny wpis w `prawne/`.
- Czat dostaje z klienta (`aiContext`) tylko dane zbiorcze: oceny, rankingi, otwarte wyjścia bez nicków i zbiórek, własne statystyki i sezony, zawsze dla obu trybów, a od 1.01.2027 także moje oceny celów i ośrodków, tiery, daty, plany i policzony gust (`aiTaste` w `10k-gust.js`; notatki tylko przy włączonym `show_notes`). Przy celach w BAZA stoi `{trudność,czas,rodzaj}` (`aiTag`, zdejmuje `aiBare`); temat: narty, góry, dane z apki. Wejście: „Co polecasz?” w Ustawieniach (tylko admin).
- Czat może zaproponować wyjazd: linia `PLAN: {json}` na końcu odpowiedzi, `aiParsePlan`/`aiAddTrip` w `10k-ai.js` dopasowują nazwy do bazy i zapisują wyjazd po stronie klienta (model nie ma zapisu do bazy).
- Czat: linia `VISIT: {json}` → karta „Zapisz wizytę” (`aiSaveVisit`, zapis tylko po przycisku); `[[n:…|…]]`/`[[s:…|…]]` → linki do kart miejsc (`aiRich`).
- Czat: linia `OUT: {json}` (`mode, place, hike, date, people`) → karta „Nowe wyjście” (`aiParseOut`, `aiOutBad`: miejsce i szlak z bazy, data od dziś do roku naprzód, 2–50 osób). Komplet: „Utwórz wyjście” (`create_outing`) i „Zmień”; braki: tylko „Uzupełnij” (`outForm` z `pre.mode`). Bez przycisku nic nie powstaje.
- Karta otwarta linkiem z czatu po zamknięciu wraca do czatu (`aiReturn`, wołane z `closeSheet`).
- `social19.sql`: `place_root` – `get_place_ratings` i `get_place_opinions` liczą wpisy spod połączonych (starych) id razem z nowym ośrodkiem.
- `social20.sql`: `get_place_comment_counts` – liczba komentarzy na miejsce (sortowanie „Najwięcej komentarzy”; bez SQL liczone są oceny).

- Rankingi i oceny społeczności liczą się ze WSZYSTKICH kont, także prywatnych (bez nazwisk; w opiniach prywatne konto to „Anonim”). `get_community_km` też od `social21.sql` (wcześniej tylko publiczne).
- Czat układa trasę w jednym miejscu: linia `ROUTE: {json}` (miejsce, nazwa, godziny, punkty z BAZA, starty po `/STARTY:`) → karta z kolejnością i czasem „ok. 5–6 h” (`aiHours`; bez kilometrów, niczego nie liczymy), przyciski „Zobacz trasę” (`aiShowRoute` → `rtView` z `draft`, bez zmiany trybu; zapis dopiero w środku) i „Otwórz w Mapy.com” (`rtUrl`). Zamknięcie trasy lub formularza wyjścia wraca do czatu (`AI.rb`, `aiBack` z `closeAccount`). **Po zmianie promptu trzeba ponownie wdrożyć funkcję `ai-polecaj`.**
- `social22.sql`: `get_run_favs` → jsonb `{ośrodek|numer|kolor: liczba kont}` z `profiles.data.favr`; liczy tylko ośrodki z `s="v"`, najwyżej 500 tras z konta, anonimowo. Do uruchomienia w SQL Editor (bez tego widać tylko własne serca).
- `social23.sql`: `get_friend_profile` zwraca znajomym także `favr` (ulubione trasy). Uruchomione w bazie 23.12.

## Kopia konta w telefonie (`03b-kopia.js`, v940)
- Po połączeniu z kontem jego dane (z wspólnymi wyjazdami) leżą w `localStorage` `skibeen.acct`. `acctBoot` pokazuje je od razu przy starcie, więc zalogowany widzi swoje miejsca bez zasięgu i bez czekania na sieć. `SY.att` = konto połączone w tej sesji; bez tego zmiany czekają w kopii (`base` = ostatni wspólny stan), a `acctRetry` ponawia połączenie (powrót sieci, powrót do aplikacji, co 20 s).
- Zapis (`acctPush`) nadpisuje wiersz tylko, gdy `updated_at` zgadza się z `store.rev`. Inaczej `merge3` scala: zmiana po jednej stronie zostaje, przy zmianie tego samego pola po obu stronach wygrywa urządzenie, które zapisuje. Tak samo wspólne wyjazdy w `loadShared`. Nowe pole w `profiles.data`: dopisz w `acctData`, `acctNorm` i `acctSet`.
- Dopóki wpis czeka na wysłanie (brak sieci, `SY.fail` albo `dirty` przed połączeniem), przy wizycie, celu i wydatku stoi mały zegar „czeka” (`pendMarks`; porównuje z `SY.base`, a we wspólnym wyjeździe z `_snap`).
- Pusta sesja bez zdarzenia `SIGNED_OUT` to brak sieci, nie wylogowanie. Wylogowanie kasuje kopię, chyba że zostały w niej niewysłane zmiany (dołączą po zalogowaniu na to samo konto).
- `social24.sql`: `trip_preview(tid, tok)`: podgląd wyjazdu z linku zaproszenia, także bez konta: nazwa, daty, cele z bazy na dni, nicki. Bez kosztów, notatek, zakupów i wpisów własnych. Uruchomione w bazie 25.12.
- `social25.sql`: `leave_trip(tid)`: uczestnik wychodzi z cudzego wyjazdu (zwykły UPDATE `members` odrzuca RLS). Uruchomione w bazie 26.12.
- `ski_days` (`social27.sql`): dni na nartach zjazd po zjeździe; `tracks` (`social28.sql`): ślady nagrań i importu (`pts` spakowane, `gone` = usunięte). Obie tylko dla właściciela.
- `social29.sql` (uruchomiony 31.12.2026): `auth.uid()` w regułach jako `(select auth.uid())`, 6 indeksów. W nowych regułach pisz tak samo.
- `social30.sql`: innym (znajomi, profil publiczny) notatki tylko z odwiedzonych miejsc i odhaczonych szlaków (`_seen_notes`). Uruchomione w bazie 31.12.2026.
- `social31.sql` (uruchomiony 31.12.2026): `few_users()` (także dla gości): czy kont jest mniej niż 1000.
- `social346.sql` (uruchomiony 2.01.2027): **kopie zapasowe**. Schemat `kopie` bez dostępu z API, `kopie.zrob()` z `pg_cron` codziennie 2:20 UTC: tabele `kopie.<tabela>_RRRRMMDD`, 14 dni (`tracks_*` 4), stop przy bazie ponad 380 MB. Poza bazą: prywatne repo `backup-mountained` (pg_dump co noc, także konta, 30 dni; opis przywracania w jego README).
- `social347.sql` (uruchomiony 2.01.2027): **zmiana nicku** przepisuje znajomych, zaproszenia, wyjazdy (`_nick_swap` po polach z osobą), wyjścia i powiadomienia (trigger `nick_move`; nowe pole z nickiem w danych wyjazdu dopisz do `_nick_swap`), pustego nicku nie przyjmuje (`nick_keep`); klient po zmianie ładuje stronę od nowa. **Opinie kont prywatnych**: `get_place_opinions`/`get_hike_opinions` oddają `_autor` (inny w każdym miejscu) zamiast id konta, polubienia tylko przez `like_opinion`, każdy czyta tylko swoje. **Błędy**: `app_errors` + `log_error` (`02b-bledy.js`; lista w panelu admina → Statystyki). Funkcje wymagające konta niedostępne dla gości.

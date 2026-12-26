/*I18N-START*/
const I18P = [
  [
    "Nie udało się zapisać zmian we wspólnym wyjeździe:",
    "Couldn't save changes to the shared trip:",
    "Änderungen an der gemeinsamen Reise konnten nicht gespeichert werden:"
  ],
  ["Nie udało się dołączyć do wyjazdu:", "Couldn't join the trip:", "Beitritt zur Reise fehlgeschlagen:"],
  ["Nie udało się (czy uruchomiłeś social.sql?):", "Failed (did you run social.sql?):", "Fehlgeschlagen (hast du social.sql ausgeführt?):"],
  ["Nie udało się:", "Failed:", "Fehlgeschlagen:"],
  ["Dodano:", "Added:", "Hinzugefügt:"],
  ["Już obserwujesz @", "You already follow @", "Du folgst bereits @"],
  ["Obserwujesz @", "You follow @", "Du folgst @"],
  ["Użyto:", "Used:", "Verwendet:"],
  ["nie udało się odświeżyć:", "couldn't refresh:", "Aktualisieren fehlgeschlagen:"],
  ["nie udało się wczytać profilu:", "couldn't load profile:", "Profil konnte nicht geladen werden:"],
  ["nie udało się zapisać obserwowanych:", "couldn't save followed:", "Gefolgte konnten nicht gespeichert werden:"],
  ["Nie udało się zapisać:", "Couldn't save:", "Speichern fehlgeschlagen:"],
  ["Nie udało się wysłać:", "Couldn't send:", "Senden fehlgeschlagen:"],
  ["Nie udało się wyszukać:", "Search failed:", "Suche fehlgeschlagen:"],
  ["zalogowano, ale sync nie działa:", "signed in, but sync isn't working:", "angemeldet, aber Sync funktioniert nicht:"],
  ["logowanie nie wyszło:", "sign-in failed:", "Anmeldung fehlgeschlagen:"],
  ["podgląd profilu @", "viewing profile @", "Profilansicht @"],
  ["wczytuję profil @", "loading profile @", "lade Profil @"],
  ["nie znaleziono profilu @", "profile not found @", "Profil nicht gefunden @"]
];
I18P.push(["najwyżej: ", "highest: ", "am höchsten: "], ["największy: ", "biggest: ", "größtes: "], ["najczęściej: ", "most often: ", "am häufigsten: "]);
/* zdania z wstawką w środku: [wzór, en, de, it]; $1 = wstawka */
const I18R = [
  [/^Płacisz Ty, na (\d+) (?:osobę|osoby|osób)$/, "You pay, split by $1", "Du zahlst, geteilt durch $1", "Paghi tu, diviso per $1"],
  [/^Płaci @(.+), na (\d+) (?:osobę|osoby|osób)$/, "@$1 pays, split by $2", "@$1 zahlt, geteilt durch $2", "Paga @$1, diviso per $2"],
  [/^Płacisz Ty, po kwotach$/, "You pay, custom amounts", "Du zahlst, nach Beträgen", "Paghi tu, per importi"],
  [/^Płaci @(.+), po kwotach$/, "@$1 pays, custom amounts", "@$1 zahlt, nach Beträgen", "Paga @$1, per importi"],
  [/^1 rzecz do ustalenia$/, "1 thing to sort out", "1 offener Punkt", "1 cosa da definire"],
  [/^(\d+) rzeczy do ustalenia$/, "$1 things to sort out", "$1 offene Punkte", "$1 cose da definire"],
  [/^Wróciła Twoja ocena z (\d{4})$/, "Your rating from $1 is back", "Deine Bewertung von $1 ist zurück", "La tua valutazione del $1 è tornata"],
  [/^Wróciła Twoja notatka z (\d{4})$/, "Your note from $1 is back", "Deine Notiz von $1 ist zurück", "La tua nota del $1 è tornata"],
  [/^Jak (.+), tylko wyżej: do (\d+) m$/, "Like $1, but higher: up to $2 m", "Wie $1, nur höher: bis $2 m", "Come $1, ma più in alto: fino a $2 m"],
  [/^Jak (.+), tylko niżej: do (\d+) m$/, "Like $1, but lower: up to $2 m", "Wie $1, nur tiefer: bis $2 m", "Come $1, ma più in basso: fino a $2 m"],
  [
    /^Jak (.+), tylko większy: ([\d.,]+) km tras$/,
    "Like $1, but bigger: $2 km of runs",
    "Wie $1, nur größer: $2 km Pisten",
    "Come $1, ma più grande: $2 km di piste"
  ],
  [
    /^Jak (.+), tylko mniejszy: ([\d.,]+) km tras$/,
    "Like $1, but smaller: $2 km of runs",
    "Wie $1, nur kleiner: $2 km Pisten",
    "Come $1, ma più piccolo: $2 km di piste"
  ],
  [/^Jak (.+), z tego samego regionu$/, "Like $1, from the same region", "Wie $1, aus derselben Region", "Come $1, della stessa regione"],
  [
    /^Jak (.+), ale z większą liczbą czarnych tras$/,
    "Like $1, but with more black runs",
    "Wie $1, aber mit mehr schwarzen Pisten",
    "Come $1, ma con più piste nere"
  ],
  [/^Podobny do (.+)$/, "Similar to $1", "Ähnlich wie $1", "Simile a $1"],
  [/^Zdejmij: (.+) → (\d+)$/, "Remove: $1 → $2", "Entfernen: $1 → $2", "Rimuovi: $1 → $2"],
  [/^ostatnio (\d{4})$/, "last $1", "zuletzt $1", "ultima $1"],
  [/^(styczeń|luty|marzec|kwiecień|maj|czerwiec|lipiec|sierpień|wrzesień|październik|listopad|grudzień) (\d{4})$/, "$1 $2", "$1 $2", "$1 $2"],
  [/^Kolor (\d+)$/, "Colour $1", "Farbe $1", "Colore $1"],
  [/^Nie ma „(.*)” w bazie\.$/, "“$1” is not in the database.", "„$1“ ist nicht in der Datenbank.", "«$1» non è nel database."],
  [/^＋ Dodaj „(.*)” jako własne$/, "＋ Add “$1” as your own", "＋ „$1“ als eigenen Eintrag hinzufügen", "＋ Aggiungi «$1» come voce tua"],
  [/^Dodaj ośrodki do: (.*)$/, "Add resorts to: $1", "Skigebiete hinzufügen zu: $1", "Aggiungi comprensori a: $1"],
  [/^Dodaj szlaki do: (.*)$/, "Add trails to: $1", "Wanderungen hinzufügen zu: $1", "Aggiungi sentieri a: $1"],
  [/^Wszystkie szlaki \((\d+)\) ›$/, "All trails ($1) ›", "Alle Wanderungen ($1) ›", "Tutti i sentieri ($1) ›"],
  [/^Pokaż wszystkie(?: kraje)? \((\d+)\)$/, "Show all ($1)", "Alle zeigen ($1)", "Mostra tutti ($1)"],
  [/^Pokaż \((\d+)\)$/, "Show ($1)", "Zeigen ($1)", "Mostra ($1)"],
  [/^Edytuj: (.*)$/, "Edit: $1", "Bearbeiten: $1", "Modifica: $1"],
  [/^Szarlotka: (.*)$/, "Apple pie: $1", "Apfelkuchen: $1", "Torta di mele: $1"],
  [/^Powiadomienia \((\d+)\)$/, "Notifications ($1)", "Benachrichtigungen ($1)", "Notifiche ($1)"],
  [/^Profil i ustawienia: (.*)$/, "Profile and settings: $1", "Profil und Einstellungen: $1", "Profilo e impostazioni: $1"],
  [/^Dodano do listy zakupów: (.*)$/, "Added to shopping list: $1", "Zur Einkaufsliste hinzugefügt: $1", "Aggiunto alla lista della spesa: $1"],
  [/^Dodano do odwiedzonych: (.*)$/, "Added to visited: $1", "Zu besuchten hinzugefügt: $1", "Aggiunti ai visitati: $1"],
  [/^Dodano wyjazd: (.*)$/, "Trip added: $1", "Reise hinzugefügt: $1", "Viaggio aggiunto: $1"],
  [/^Aktywny wyjazd: (.*)$/, "Active trip: $1", "Aktive Reise: $1", "Viaggio attivo: $1"],
  [/^Zapisać u Ciebie: ([\s\S]*)$/, "Save for you: $1", "Bei dir speichern: $1", "Salvare per te: $1"],
  [/^Usunąć szablon „(.*)”\?$/, "Delete template “$1”?", "Vorlage „$1“ löschen?", "Eliminare il modello «$1»?"],
  [/^Przestać obserwować @(.*)\?$/, "Unfollow @$1?", "@$1 nicht mehr folgen?", "Smettere di seguire @$1?"],
  [
    /^Wysłano prośbę do @(.*?)\. Czeka na akceptację\.$/,
    "Request sent to @$1. Awaiting approval.",
    "Anfrage an @$1 gesendet. Wartet auf Bestätigung.",
    "Richiesta inviata a @$1. In attesa di conferma."
  ],
  [
    /^Nick @(.*) jest już zajęty, ustaw inny w koncie$/,
    "Username @$1 is taken, set another one in your account",
    "Nutzername @$1 ist vergeben, wähle im Konto einen anderen",
    "Il nome @$1 è già in uso, scegline un altro nell'account"
  ],
  [/^Miejsca oddalone o ok\. (\d+) km$/, "Places about $1 km apart", "Orte ca. $1 km voneinander entfernt", "Luoghi distanti circa $1 km"],
  [/^Zaloguj z (.*)$/, "Sign in with $1", "Mit $1 anmelden", "Accedi con $1"],
  [/^Utwórz konto z (.*)$/, "Sign up with $1", "Mit $1 registrieren", "Registrati con $1"],
  [/^Nie udało się połączyć: (.*)$/, "Couldn't connect: $1", "Verbindung fehlgeschlagen: $1", "Connessione non riuscita: $1"],
  [
    /^Nie udało się wczytać (?:mapy|trasy|wariantu) \((.*?)\)\.?([\s\S]*)$/,
    "Couldn't load ($1).$2",
    "Laden fehlgeschlagen ($1).$2",
    "Impossibile caricare ($1).$2"
  ],
  [/^\+ (.+)$/, "+ $1", "+ $1", "+ $1"]
];
const I18PIT = {
  "Nie udało się zapisać zmian we wspólnym wyjeździe:": "Non è stato possibile salvare le modifiche al viaggio condiviso:",
  "Nie udało się dołączyć do wyjazdu:": "Non è stato possibile unirsi al viaggio:",
  "Nie udało się (czy uruchomiłeś social.sql?):": "Non riuscito (hai eseguito social.sql?):",
  "Nie udało się:": "Non riuscito:",
  "Dodano:": "Aggiunto:",
  "Już obserwujesz @": "Segui già @",
  "Obserwujesz @": "Segui @",
  "Użyto:": "Usato:",
  "nie udało się odświeżyć:": "impossibile aggiornare:",
  "nie udało się wczytać profilu:": "impossibile caricare il profilo:",
  "nie udało się zapisać obserwowanych:": "impossibile salvare i seguiti:",
  "Nie udało się zapisać:": "Impossibile salvare:",
  "Nie udało się wysłać:": "Impossibile inviare:",
  "Nie udało się wyszukać:": "Ricerca non riuscita:",
  "zalogowano, ale sync nie działa:": "accesso effettuato, ma la sincronizzazione non funziona:",
  "logowanie nie wyszło:": "accesso non riuscito:",
  "podgląd profilu @": "anteprima del profilo @",
  "wczytuję profil @": "caricamento del profilo @",
  "nie znaleziono profilu @": "profilo non trovato @",
  "najwyżej: ": "più alto: ",
  "największy: ": "più grande: ",
  "najczęściej: ": "più spesso: "
};
const I18C = [
  "Kolumbia",
  "Brazylia",
  "Kazachstan",
  "Kirgistan",
  "Armenia",
  "Azerbejdżan",
  "Tadżykistan",
  "Uzbekistan",
  "Mongolia",
  "Nepal",
  "Pakistan",
  "Indie",
  "Peru",
  "Boliwia",
  "Argentyna",
  "Chile",
  "Ekwador",
  "Nowa Zelandia",
  "Kanada",
  "USA",
  "Maroko",
  "Turcja",
  "Japonia",
  "Tanzania",
  "Indonezja",
  "Wietnam",
  "RPA",
  "Albania",
  "Bośnia i Hercegowina",
  "Grecja",
  "Macedonia Północna",
  "Szwecja",
  "Finlandia",
  "Irlandia",
  "Austria",
  "Andora",
  "Czechy",
  "Francja",
  "Hiszpania",
  "Niemcy",
  "Polska",
  "Słowacja",
  "Słowenia",
  "Szwajcaria",
  "Włochy",
  "Liechtenstein",
  "Norwegia",
  "Wielka Brytania",
  "Portugalia",
  "Chorwacja",
  "Czarnogóra",
  "Serbia",
  "Kosowo",
  "Bułgaria",
  "Rumunia",
  "Gruzja",
  "Islandia"
];
I18C.push(
  "Zjednoczone Emiraty Arabskie",
  "Tunezja",
  "Dominika",
  "Saint Vincent i Grenadyny",
  "Australia",
  "Chiny",
  "Zimbabwe",
  "Wenezuela",
  "Jordania",
  "Korea Południowa",
  "Namibia",
  "Malezja",
  "Kenia"
);
const I18M = {
  "pl": ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"],
  "en": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "de": ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]
};
I18M.it = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
let LANG = "";
try {
  LANG = localStorage.getItem("skibeen.lang") || "";
} catch (e) {}
if (!LANG) {
  const nl = String((navigator.languages && navigator.languages[0]) || navigator.language || "en")
    .toLowerCase()
    .slice(0, 2);
  LANG = ["pl", "de", "it"].includes(nl) ? nl : "en";
}
if (!["pl", "en", "de", "it"].includes(LANG)) LANG = "en";
/* teksty UI: src/i18n/<język>.json, ładowane przed aplikacją tylko dla wybranego języka (build.mjs → window.I18X) */
const I18N = { en: {}, de: {}, it: {} };
if (LANG !== "pl" && window.I18X) I18N[LANG] = window.I18X;
const LOC = () => ({ pl: "pl-PL", en: "en-GB", de: "de-DE", it: "it-IT" })[LANG] || "pl-PL";
const trC = new Map(),
  I18L =
    LANG === "pl"
      ? []
      : Object.keys(I18N[LANG] || {})
          .filter(k => k.length >= 28)
          .sort((a, b) => b.length - a.length);
function trSegIt(s) {
  const T = I18N.it;
  let m;
  const pl = (n, a, b) => (n == 1 ? a : b);
  if ((m = s.match(/^((?:[\u{1F1E6}-\u{1F1FF}]{2}\s*)+)(.*)$/u))) return m[1] + trSeg(m[2]);
  if ((m = s.match(/^(\d+)\/(\d+) osób$/))) return m[1] + "/" + m[2] + " persone";
  if ((m = s.match(/^organizator @(.+)$/))) return "organizzatore @" + m[1];
  if ((m = s.match(/^Pokaż na mapie \((\d+)\)$/))) return "Mostra sulla mappa (" + m[1] + ")";
  if ((m = s.match(/^(\d+) (osoba|osoby|osób)$/))) return m[1] + " " + pl(+m[1], "persona", "persone");
  if ((m = s.match(/^jadło: (\d+)$/))) return "mangiata: " + m[1];
  if ((m = s.match(/^do (\d+) m$/))) return "fino a " + m[1] + " m";
  if ((m = s.match(/^powyżej (\d+) m$/))) return "oltre " + m[1] + " m";
  if ((m = s.match(/^od (\d+) km tras$/))) return "da " + m[1] + " km di piste";
  if ((m = s.match(/^od (\d+) km$/))) return "da " + m[1] + " km";
  if ((m = s.match(/^(\d+) (wizyta|wizyty|wizyt)(?:, (\d+) (?:dzień|dni))?(?:, ostatnio (\S+))?$/)))
    return m[1] + " " + pl(+m[1], "visita", "visite") + (m[3] ? ", " + m[3] + " " + pl(+m[3], "giorno", "giorni") : "") + (m[4] ? ", ultima: " + m[4] : "");
  if ((m = s.match(/^(\d+)\/(\d+) (?:szlaków|celów)$/))) return m[1] + "/" + m[2] + " mete";
  if ((m = s.match(/^(\d+) (szlak|szlaki|szlaków)$/))) return m[1] + " " + pl(+m[1], "sentiero", "sentieri");
  if ((m = s.match(/^(\d+) (cel|cele|celów)$/))) return m[1] + " " + pl(+m[1], "meta", "mete");
  if ((m = s.match(/^(\d+) (miejsce|miejsca|miejsc)$/))) return m[1] + " " + pl(+m[1], "luogo", "luoghi");
  if ((m = s.match(/^z (\d+) (ośrodków|miejsc)$/))) return "su " + m[1] + (m[2] === "miejsc" ? " luoghi" : " comprensori");
  if ((m = s.match(/^(ośrodków|miejsc) z (\d+)$/))) return (m[1] === "miejsc" ? "luoghi" : "comprensori") + " su " + m[2];
  if ((m = s.match(/^(\d+) z (\d+) ośrodków$/))) return m[1] + " su " + m[2] + " comprensori";
  if ((m = s.match(/^(\d+) km tras$/))) return m[1] + " km di piste";
  if ((m = s.match(/^(\d+) ośr\.$/))) return m[1] + " compr.";
  if ((m = s.match(/^Trasa (\d.*)$/))) return "Pista " + m[1];
  if ((m = s.match(/^(\d+) (ośrodek|ośrodki|ośrodków)$/))) return m[1] + " " + pl(+m[1], "comprensorio", "comprensori");
  if ((m = s.match(/^(\d+) z 5$/))) return m[1] + " su 5";
  if ((m = s.match(/^[Pp]riorytet (\d)$/))) return "Priorità " + m[1];
  if ((m = s.match(/^tier ([A-Z])$/))) return "livello " + m[1];
  if ((m = s.match(/^byłem: (.+)$/))) return "visitato: " + m[1];
  if ((m = s.match(/^Rok (\d{4})$/))) return "Anno " + m[1];
  if ((m = s.match(/^Sezon (\d{4}\/\d{2})$/))) return "Stagione " + m[1];
  if ((m = s.match(/^⏱ (.+) dni$/))) return "⏱ " + m[1] + " giorni";
  if ((m = s.match(/^⏱ (.+) h$/))) return s;
  if ((m = s.match(/^\+(\d+) więcej$/))) return "+" + m[1] + " altri";
  if ((m = s.match(/^byłem · (\d+)$/))) return "visitato · " + m[1];
  if ((m = s.match(/^Po zaznaczeniu „Byłem” możesz tu ocenić szarlotki w schroniskach \((\d+)\)\.$/)))
    return "Dopo aver segnato «Visitato» puoi valutare qui le torte di mele nei rifugi (" + m[1] + ").";
  if ((m = s.match(/^Suma: ([\d,]+)(?: z ([\d,]+)(?: (✓)| · (brakuje|za dużo) ([\d,]+))?)?$/)))
    return "Totale: " + m[1] + (m[2] ? " su " + m[2] : "") + (m[3] ? " ✓" : m[4] ? " · " + (m[4] === "brakuje" ? "mancano " : "in eccesso di ") + m[5] : "");
  if ((m = s.match(/^(brakuje|za dużo) ([\d,]+)$/))) return (m[1] === "brakuje" ? "mancano " : "in eccesso di ") + m[2];
  if ((m = s.match(/^śnieg (\d+) cm$/))) return "neve " + m[1] + " cm";
  if ((m = s.match(/^\+(\d+) cm w 3 dni$/))) return "+" + m[1] + " cm in 3 giorni";
  if ((m = s.match(/^\(na (\d+) m\)$/))) return "(a " + m[1] + " m)";
  if ((m = s.match(/^(\d+) (dzień na nartach|dni na nartach)$/))) return m[1] + " " + pl(+m[1], "giorno sugli sci", "giorni sugli sci");
  if ((m = s.match(/^(\d+) (dzień|dni)$/))) return m[1] + " " + pl(+m[1], "giorno", "giorni");
  if (
    (m = s.match(
      /^Zarchiwizować wyjazd „(.*)”\? Nie będzie już pojawiał się przy dodawaniu wydatków\. Możesz go przywrócić w każdej chwili\.( Dotyczy wszystkich uczestników\.)?$/
    ))
  )
    return (
      "Archiviare il viaggio «" +
      m[1] +
      "»? Non apparirà più quando aggiungi spese. Puoi ripristinarlo in qualsiasi momento." +
      (m[2] ? " Vale per tutti i partecipanti." : "")
    );
  if ((m = s.match(/^Twój link: (.+)$/))) return "Il tuo link: " + m[1];
  if ((m = s.match(/^Obserwujesz · (\d+)$/))) return "Seguiti · " + m[1];
  if ((m = s.match(/^Obserwujący · (\d+)$/))) return "Follower · " + m[1];
  if ((m = s.match(/^Uczestnicy: (.+)$/))) return "Partecipanti: " + m[1];
  if ((m = s.match(/^Dodaj szlaki do: (.+)$/))) return "Aggiungi sentieri a: " + m[1];
  if ((m = s.match(/^Dzień (\d+)$/))) return "Giorno " + m[1];
  if ((m = s.match(/^Dzień (\d+): wybierz miejscowość, do której ma prowadzić nawigacja\.$/)))
    return "Giorno " + m[1] + ": scegli la località verso cui deve portare la navigazione.";
  if ((m = s.match(/^(\d+) jedzie$/))) return m[1] + " ci sono";
  if ((m = s.match(/^(\d+) może$/))) return m[1] + " forse";
  if ((m = s.match(/^(\d+) nie jedzie$/))) return m[1] + " non vengono";
  if ((m = s.match(/^(\d+) bez odpowiedzi$/))) return m[1] + " senza risposta";
  if ((m = s.match(/^(\d+) zaproszonych czeka$/))) return m[1] + " invitati in attesa";
  if ((m = s.match(/^kurs (.+)$/))) return "cambio " + m[1];
  if ((m = s.match(/^≈ (.+) · kurs (.+)$/))) return "≈ " + m[1] + " · cambio " + m[2];
  if ((m = s.match(/^· zapłacił (.+), jego część (.+)$/))) return "· ha pagato " + m[1] + ", la sua quota " + m[2];
  if ((m = s.match(/^zapłacił (.+), jego część (.+)$/))) return "ha pagato " + m[1] + ", la sua quota " + m[2];
  if ((m = s.match(/^· rozliczamy w (.+)$/))) return "· regolamento in " + m[1];
  if ((m = s.match(/^(.+) oddał\(a\) (.+)$/))) return m[1] + " ha restituito " + m[2];
  if ((m = s.match(/^Dla: (.+)$/))) return "Per: " + m[1];
  if ((m = s.match(/^Wersja (v\d+)$/))) return "Versione " + m[1];
  if ((m = s.match(/^Brak kursu dla (.+)\. Ustaw go w (wyjeździe, w )?„Waluty i kursy”\.$/)))
    return "Nessun cambio per " + m[1] + ". Impostalo " + (m[2] ? "nel viaggio, in " : "in ") + "«Valute e cambi».";
  if ((m = s.match(/^Wysłano prośbę do @(.+)\. Czeka na akceptację\.$/))) return "Richiesta inviata a @" + m[1] + ". In attesa di approvazione.";
  if ((m = s.match(/^(Obserwujesz|Już obserwujesz) @(.+?)( ✓)?$/))) return (m[1] === "Obserwujesz" ? "Segui @" : "Segui già @") + m[2] + (m[3] || "");
  if ((m = s.match(/^Opuścić wyjazd „(.*)”\?$/))) return "Lasciare il viaggio «" + m[1] + "»?";
  if ((m = s.match(/^Usunąć cały wyjazd „(.*)”\?( Zniknie też u uczestników\.)?$/)))
    return "Eliminare l'intero viaggio «" + m[1] + "»?" + (m[2] ? " Scomparirà anche per i partecipanti." : "");
  if ((m = s.match(/^Usunąć listę „(.*)”\?$/))) return "Eliminare la lista «" + m[1] + "»?";
  if ((m = s.match(/^Oznaczyć (\d+) (szlak|szlaki|szlaków) jako zrobione w Twoim profilu \(lato\)\?$/)))
    return "Segnare " + m[1] + " " + pl(+m[1], "sentiero", "sentieri") + " come " + pl(+m[1], "fatto", "fatti") + " nel tuo profilo (estate)?";
  if ((m = s.match(/^Gotowe: (\d+) (nowy szlak|nowe szlaki|nowych szlaków) dodano do profilu ✓$/)))
    return "Fatto: " + m[1] + " " + pl(+m[1], "nuovo sentiero aggiunto", "nuovi sentieri aggiunti") + " al profilo ✓";
  if ((m = s.match(/^Dodano: (.+)$/)))
    return (
      "Aggiunto: " +
      m[1]
        .split(" · ")
        .map(x => trSeg(x))
        .join(" · ")
    );
  if ((m = s.match(/^(\d+) (sty|lut|mar|kwi|maj|cze|lip|sie|wrz|paź|lis|gru)$/))) return m[1] + " " + I18M.it[I18M.pl.indexOf(m[2])];
  if ((m = s.match(/^(sty|lut|mar|kwi|maj|cze|lip|sie|wrz|paź|lis|gru) (\d{4})$/))) return I18M.it[I18M.pl.indexOf(m[1])] + " " + m[2];
  if ((m = s.match(/^(.+) \((\d+)\)$/)) && T[m[1]] !== undefined) return T[m[1]] + " (" + m[2] + ")";
  if ((m = s.match(/^auto · (.+)$/))) return "auto · " + trSeg(m[1]);
  if (s.includes(", ")) {
    const ps = s.split(", ");
    if (ps.every(p => I18C.includes(p))) return ps.map(p => T[p]).join(", ");
  }
  return undefined;
}
function trSeg(s) {
  const T = I18N[LANG];
  if (T[s] !== undefined) return T[s];
  if (LANG === "it") {
    const r = trSegIt(s);
    if (r !== undefined) return r;
  }
  const en = LANG !== "de",
    pl = (n, a, b, c, d) => (n == 1 ? (en ? a : c) : en ? b : d);
  let m;
  if ((m = s.match(/^((?:[\u{1F1E6}-\u{1F1FF}]{2}\s*)+)/u))) return m[1] + trSeg(s.slice(m[1].length));
  if ((m = s.match(/^(\d+)\/(\d+) osób$/))) return m[1] + "/" + m[2] + (en ? " people" : " Personen");
  if ((m = s.match(/^organizator @(.+)$/))) return (en ? "organizer @" : "Organisator @") + m[1];
  if ((m = s.match(/^Pokaż na mapie \((\d+)\)$/))) return (en ? "Show on map (" : "Auf Karte zeigen (") + m[1] + ")";
  if ((m = s.match(/^(\d+) (osoba|osoby|osób)$/))) return m[1] + " " + (en ? pl(+m[1], "person", "people") : pl(+m[1], "", "", "Person", "Personen"));
  if ((m = s.match(/^jadło: (\d+)$/))) return (en ? "eaten: " : "gegessen: ") + m[1];
  if ((m = s.match(/^do (\d+) m$/))) return (en ? "up to " : "bis ") + m[1] + " m";
  if ((m = s.match(/^powyżej (\d+) m$/))) return (en ? "above " : "über ") + m[1] + " m";
  if ((m = s.match(/^od (\d+) km tras$/))) return (en ? "from " : "ab ") + m[1] + (en ? " km of runs" : " km Pisten");
  if ((m = s.match(/^od (\d+) km$/))) return (en ? "from " : "ab ") + m[1] + " km";
  if ((m = s.match(/^(\d+) (wizyta|wizyty|wizyt)(?:, (\d+) (?:dzień|dni))?(?:, ostatnio (\S+))?$/)))
    return (
      m[1] +
      " " +
      pl(+m[1], "visit", "visits", "Besuch", "Besuche") +
      (m[3] ? ", " + m[3] + (en ? (+m[3] === 1 ? " day" : " days") : +m[3] === 1 ? " Tag" : " Tage") : "") +
      (m[4] ? (en ? ", last " : ", zuletzt ") + m[4] : "")
    );
  if ((m = s.match(/^(\d+)\/(\d+) (?:szlaków|celów)$/))) return m[1] + "/" + m[2] + (en ? " goals" : " Ziele");
  if ((m = s.match(/^(\d+) (szlak|szlaki|szlaków)$/))) return m[1] + " " + pl(+m[1], "trail", "trails", "Wanderung", "Wanderungen");
  if ((m = s.match(/^(\d+) (cel|cele|celów)$/))) return m[1] + " " + pl(+m[1], "goal", "goals", "Ziel", "Ziele");
  if ((m = s.match(/^(\d+) (miejsce|miejsca|miejsc)$/))) return m[1] + " " + pl(+m[1], "place", "places", "Ort", "Orte");
  if ((m = s.match(/^z (\d+) (ośrodków|miejsc)$/)))
    return en ? "of " + m[1] + (m[2] === "miejsc" ? " places" : " resorts") : "von " + m[1] + (m[2] === "miejsc" ? " Orten" : " Skigebieten");
  if ((m = s.match(/^(ośrodków|miejsc) z (\d+)$/)))
    return en ? (m[1] === "miejsc" ? "places" : "resorts") + " of " + m[2] : (m[1] === "miejsc" ? "Orte" : "Skigebiete") + " von " + m[2];
  if ((m = s.match(/^(\d+) z (\d+) ośrodków$/))) return m[1] + (en ? " of " + m[2] + " resorts" : " von " + m[2] + " Skigebieten");
  if ((m = s.match(/^(\d+) km tras$/))) return m[1] + (en ? " km of runs" : " km Pisten");
  if ((m = s.match(/^(\d+) ośr\.$/))) return m[1] + (en ? " res." : " Geb.");
  if ((m = s.match(/^Trasa (\d.*)$/))) return (en ? "Run " : "Piste ") + m[1];
  if ((m = s.match(/^(\d+) (ośrodek|ośrodki|ośrodków)$/))) return m[1] + " " + pl(+m[1], "resort", "resorts", "Skigebiet", "Skigebiete");
  if ((m = s.match(/^(\d+) z 5$/))) return m[1] + (en ? " of 5" : " von 5");
  if ((m = s.match(/^[Pp]riorytet (\d)$/))) return (en ? "Priority " : "Priorität ") + m[1];
  if ((m = s.match(/^tier ([A-Z])$/))) return (en ? "tier " : "Rang ") + m[1];
  if ((m = s.match(/^byłem: (.+)$/))) return (en ? "been: " : "besucht: ") + m[1];
  if ((m = s.match(/^Rok (\d{4})$/))) return (en ? "Year " : "Jahr ") + m[1];
  if ((m = s.match(/^Sezon (\d{4}\/\d{2})$/))) return (en ? "Season " : "Saison ") + m[1];
  if ((m = s.match(/^⏱ (.+) dni$/))) return "⏱ " + (en ? m[1].replace(",", ".") : m[1]) + (en ? " days" : " Tage");
  if ((m = s.match(/^⏱ (.+) h$/)) && en) return "⏱ " + m[1].replace(",", ".") + " h";
  if ((m = s.match(/^\+(\d+) więcej$/))) return "+" + m[1] + (en ? " more" : " weitere");
  if ((m = s.match(/^byłem · (\d+)$/))) return (en ? "been" : "besucht") + " · " + m[1];
  if ((m = s.match(/^(sty|lut|mar|kwi|maj|cze|lip|sie|wrz|paź|lis|gru) (\d{4})$/))) return I18M[LANG][I18M.pl.indexOf(m[1])] + " " + m[2];
  if ((m = s.match(/^(.+) \((\d+)\)$/)) && T[m[1]] !== undefined) return T[m[1]] + " (" + m[2] + ")";
  if ((m = s.match(/^(MIEJSCA|OŚRODKI) {2}· {2}(\d+)$/))) return T[m[1]] + "  ·  " + m[2];
  if ((m = s.match(/^Po zaznaczeniu „Byłem” możesz tu ocenić szarlotki w schroniskach \((\d+)\)\.$/)))
    return en
      ? "After marking “Been” you can rate the apple pies at the huts here (" + m[1] + ")."
      : "Nach „Besucht“ kannst du hier den Apfelkuchen auf den Hütten bewerten (" + m[1] + ").";
  if ((m = s.match(/^Suma: ([\d,]+)(?: z ([\d,]+)(?: (✓)| · (brakuje|za dużo) ([\d,]+))?)?$/))) {
    const w = { "brakuje": ["missing ", "es fehlen "], "za dużo": ["over by ", "zu viel "] };
    return (en ? "Total: " : "Summe: ") + m[1] + (m[2] ? (en ? " of " : " von ") + m[2] : "") + (m[3] ? " ✓" : m[4] ? " · " + w[m[4]][en ? 0 : 1] + m[5] : "");
  }
  if ((m = s.match(/^(brakuje|za dużo) ([\d,]+)$/))) return (m[1] === "brakuje" ? (en ? "missing " : "es fehlen ") : en ? "over by " : "zu viel ") + m[2];
  if ((m = s.match(/^śnieg (\d+) cm$/))) return (en ? "snow " : "Schnee ") + m[1] + " cm";
  if ((m = s.match(/^\+(\d+) cm w 3 dni$/))) return "+" + m[1] + (en ? " cm in 3 days" : " cm in 3 Tagen");
  if ((m = s.match(/^\(na (\d+) m\)$/))) return (en ? "(at " : "(auf ") + m[1] + " m)";
  if ((m = s.match(/^(\d+) (dzień na nartach|dni na nartach)$/)))
    return m[1] + (en ? (+m[1] === 1 ? " ski day" : " ski days") : +m[1] === 1 ? " Skitag" : " Skitage");
  if ((m = s.match(/^(\d+) (dzień|dni)$/))) return m[1] + (en ? (+m[1] === 1 ? " day" : " days") : +m[1] === 1 ? " Tag" : " Tage");
  if (
    (m = s.match(
      /^Zarchiwizować wyjazd „(.*)”\? Nie będzie już pojawiał się przy dodawaniu wydatków\. Możesz go przywrócić w każdej chwili\.( Dotyczy wszystkich uczestników\.)?$/
    ))
  )
    return en
      ? "Archive trip “" +
          m[1] +
          "”? It will no longer appear when adding expenses. You can restore it at any time." +
          (m[2] ? " Applies to all participants." : "")
      : "Reise „" +
          m[1] +
          "“ archivieren? Sie erscheint dann nicht mehr beim Hinzufügen von Ausgaben. Du kannst sie jederzeit wiederherstellen." +
          (m[2] ? " Gilt für alle Teilnehmer." : "");
  if ((m = s.match(/^Twój link: (.+)$/))) return (en ? "Your link: " : "Dein Link: ") + m[1];
  if ((m = s.match(/^Obserwujesz · (\d+)$/))) return (en ? "Following · " : "Gefolgt · ") + m[1];
  if ((m = s.match(/^Obserwujący · (\d+)$/))) return (en ? "Followers · " : "Follower · ") + m[1];
  if ((m = s.match(/^Uczestnicy: (.+)$/))) return (en ? "Participants: " : "Teilnehmer: ") + m[1];
  if ((m = s.match(/^Dodaj szlaki do: (.+)$/))) return (en ? "Add trails to: " : "Wanderungen hinzufügen zu: ") + m[1];
  if ((m = s.match(/^Dzień (\d+)$/))) return (en ? "Day " : "Tag ") + m[1];
  if ((m = s.match(/^Dzień (\d+): wybierz miejscowość, do której ma prowadzić nawigacja\.$/)))
    return en ? "Day " + m[1] + ": choose the place the navigation should lead to." : "Tag " + m[1] + ": Wähle den Ort, zu dem navigiert werden soll.";
  if ((m = s.match(/^(\d+) jedzie$/))) return m[1] + (en ? " going" : " fahren");
  if ((m = s.match(/^(\d+) może$/))) return m[1] + (en ? " maybe" : " vielleicht");
  if ((m = s.match(/^(\d+) nie jedzie$/))) return m[1] + (en ? " not going" : " fahren nicht");
  if ((m = s.match(/^(\d+) bez odpowiedzi$/))) return m[1] + (en ? " no answer" : " ohne Antwort");
  if ((m = s.match(/^(\d+) zaproszonych czeka$/))) return m[1] + (en ? " invited, waiting" : " Eingeladene warten");
  if ((m = s.match(/^kurs (.+)$/))) return (en ? "rate " : "Kurs ") + m[1];
  if ((m = s.match(/^≈ (.+) · kurs (.+)$/))) return "≈ " + m[1] + (en ? " · rate " : " · Kurs ") + m[2];
  if ((m = s.match(/^· zapłacił (.+), jego część (.+)$/)))
    return en ? "· paid " + m[1] + ", their share " + m[2] : "· bezahlt " + m[1] + ", sein Anteil " + m[2];
  if ((m = s.match(/^zapłacił (.+), jego część (.+)$/))) return en ? "paid " + m[1] + ", their share " + m[2] : "bezahlt " + m[1] + ", sein Anteil " + m[2];
  if ((m = s.match(/^· rozliczamy w (.+)$/))) return (en ? "· settled in " : "· Abrechnung in ") + m[1];
  if ((m = s.match(/^(.+) oddał\(a\) (.+)$/))) return m[1] + (en ? " paid back " : " zahlte zurück an ") + m[2];
  if ((m = s.match(/^Dla: (.+)$/))) return (en ? "For: " : "Für: ") + m[1];
  if ((m = s.match(/^Wersja (v\d+)$/))) return (en ? "Version " : "Version ") + m[1];
  if ((m = s.match(/^Brak kursu dla (.+)\. Ustaw go w (wyjeździe, w )?„Waluty i kursy”\.$/)))
    return en
      ? "No rate for " + m[1] + ". Set it " + (m[2] ? "in the trip, under " : "in ") + "“Currencies and rates”."
      : "Kein Kurs für " + m[1] + ". Lege ihn " + (m[2] ? "in der Reise unter " : "in ") + "„Währungen und Kurse“ fest.";
  if ((m = s.match(/^Wysłano prośbę do @(.+)\. Czeka na akceptację\.$/)))
    return en ? "Request sent to @" + m[1] + ". Waiting for approval." : "Anfrage an @" + m[1] + " gesendet. Wartet auf Bestätigung.";
  if ((m = s.match(/^(Obserwujesz|Już obserwujesz) @(.+?)( ✓)?$/)))
    return (
      (en ? (m[1] === "Obserwujesz" ? "You follow @" : "You already follow @") : m[1] === "Obserwujesz" ? "Du folgst @" : "Du folgst bereits @") +
      m[2] +
      (m[3] || "")
    );
  if ((m = s.match(/^Opuścić wyjazd „(.*)”\?$/))) return en ? "Leave trip “" + m[1] + "”?" : "Reise „" + m[1] + "“ verlassen?";
  if ((m = s.match(/^Usunąć cały wyjazd „(.*)”\?( Zniknie też u uczestników\.)?$/)))
    return en
      ? "Delete the whole trip “" + m[1] + "”?" + (m[2] ? " It will disappear for participants too." : "")
      : "Ganze Reise „" + m[1] + "“ löschen?" + (m[2] ? " Sie verschwindet auch bei den Teilnehmern." : "");
  if ((m = s.match(/^Usunąć listę „(.*)”\?$/))) return en ? "Delete list “" + m[1] + "”?" : "Liste „" + m[1] + "“ löschen?";
  if ((m = s.match(/^Oznaczyć (\d+) (szlak|szlaki|szlaków) jako zrobione w Twoim profilu \(lato\)\?$/)))
    return en
      ? "Mark " + m[1] + " " + pl(+m[1], "trail", "trails") + " as done in your profile (summer)?"
      : m[1] + " " + pl(+m[1], "", "", "Wanderung", "Wanderungen") + " in deinem Profil (Sommer) als erledigt markieren?";
  if ((m = s.match(/^Gotowe: (\d+) (nowy szlak|nowe szlaki|nowych szlaków) dodano do profilu ✓$/)))
    return en
      ? "Done: " + m[1] + " new " + pl(+m[1], "trail", "trails") + " added to your profile ✓"
      : "Fertig: " + m[1] + " neue " + pl(+m[1], "", "", "Wanderung", "Wanderungen") + " zum Profil hinzugefügt ✓";
  if ((m = s.match(/^Dodano: (.+)$/)))
    return (
      (en ? "Added: " : "Hinzugefügt: ") +
      m[1]
        .split(" · ")
        .map(x => trSeg(x))
        .join(" · ")
    );
  if ((m = s.match(/^(\d+) (sty|lut|mar|kwi|maj|cze|lip|sie|wrz|paź|lis|gru)$/))) return m[1] + " " + I18M[LANG][I18M.pl.indexOf(m[2])];
  if ((m = s.match(/^auto · (.+)$/))) return "auto · " + trSeg(m[1]);
  if (s.includes(", ")) {
    const ps = s.split(", ");
    if (ps.every(p => I18C.includes(p))) return ps.map(p => T[p]).join(", ");
  }
  return s;
}
function tr(s) {
  if (LANG === "pl" || !s || typeof s !== "string") return s;
  if (trC.has(s)) return trC.get(s);
  const m0 = s.match(/^(\s*)([\s\S]*?)(\s*)$/),
    core = m0[2],
    T = I18N[LANG];
  let r = T[core];
  if (r === undefined) r = T[core.replace(/\s+/g, " ")];
  if (r === undefined && core.includes("\n"))
    r = core
      .split("\n")
      .map(x => tr(x))
      .join("\n");
  if (r === undefined)
    for (const [re, ...o] of I18R) {
      const m = core.match(re);
      if (m) {
        r = o[["en", "de", "it"].indexOf(LANG)].replace(/\$(\d)/g, (_, i) => (m[i] === undefined ? "" : tr(m[i])));
        break;
      }
    }
  if (r === undefined) {
    for (const p of I18P)
      if (core.startsWith(p[0])) {
        r =
          (LANG === "en" ? p[1] : LANG === "it" ? I18PIT[p[0]] || p[1] : p[2]) +
          (T[core.slice(p[0].length)] !== undefined ? T[core.slice(p[0].length)] : core.slice(p[0].length));
        break;
      }
  }
  if (r === undefined && core.includes(" · "))
    r = core
      .split(" · ")
      .map(x => {
        const q = T[x] !== undefined ? T[x] : tr(x);
        return q;
      })
      .join(" · ");
  if (r === undefined) r = trSeg(core);
  if (r === core) {
    // tekst ucięty przy ikonie: „do 2000 m · ” + <svg>
    const q = core.match(/^(· )?([\s\S]*?)( ·)?$/);
    if (q && (q[1] || q[3])) r = (q[1] || "") + tr(q[2]) + (q[3] || "");
  }
  if (r === core) {
    for (const k of I18L)
      if (core.includes(k)) {
        r = core.split(k).join(T[k]);
        break;
      }
  }
  const out = m0[1] + r + m0[3];
  if (trC.size < 6000) trC.set(s, out);
  return out;
}
const TRATTR = ["placeholder", "aria-label", "title"];
function trEl(el) {
  TRATTR.forEach(a => {
    const v = el.getAttribute && el.getAttribute(a);
    if (v) {
      const t = tr(v);
      if (t !== v) el.setAttribute(a, t);
    }
  });
}
function trText(n) {
  const p = n.parentElement;
  if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest("[data-nt]")) return;
  const v = n.nodeValue;
  if (!v || !v.trim()) return;
  const t = tr(v);
  if (t !== v) n.nodeValue = t;
}
function trTree(root) {
  if (root.nodeType === 3) return trText(root);
  if (root.nodeType !== 1) return;
  trEl(root);
  root.querySelectorAll("[placeholder],[aria-label],[title]").forEach(trEl);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
    arr = [];
  let n;
  while ((n = w.nextNode())) arr.push(n);
  arr.forEach(trText);
}
function startI18n() {
  if (LANG === "pl") return;
  document.documentElement.lang = LANG;
  new MutationObserver(recs => {
    for (const r of recs) {
      if (r.type === "childList") r.addedNodes.forEach(trTree);
      else if (r.type === "characterData") trText(r.target);
      else if (r.type === "attributes") trEl(r.target);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TRATTR });
  trTree(document.body);
}
/*I18N-END*/

I18P.push(["Nie udało się wczytać: ", "Couldn't load: ", "Laden fehlgeschlagen: "], ["Uczestnicy: ", "Participants: ", "Teilnehmer: "]);
Object.assign(I18PIT, { "Nie udało się wczytać: ": "Impossibile caricare: ", "Uczestnicy: ": "Partecipanti: " });

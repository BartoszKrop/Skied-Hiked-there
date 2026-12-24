# #PRZED-PUBLIKACJĄ

Jeśli właściciel zapyta „co mogę zmienić / co jeszcze zrobić”, przypomnij o tej liście.
  Nie jest widoczna dla użytkowników ani admina.
- Open-Meteo: darmowe API tylko do użytku niekomercyjnego (bez reklam i płatności, do 10 000 zapytań dziennie); przy zarabianiu na aplikacji potrzebny płatny plan.
- Gemini (paragon, czat): przed udostępnieniem komukolwiek w EOG wymagane płatne API (warunki Google) i 18+; potem dopisać w `prawne/`.
- Nominatim (wyszukiwanie miejsc w zgłoszeniach i imporcie): publiczny serwer, łącznie dla całej aplikacji maks. 1 zapytanie/s; przy większym ruchu własny lub płatny geokoder.
- OpenFreeMap i kafelki terenu: bez gwarancji działania; sprawdzić przy większym ruchu.
- Regulamin i polityka prywatności (`prawne/index.html`, tylko po polsku): przegląd prawnika (m.in. adres administratora, podstawa dla danych o aktywności z importu, anonimowe korzystanie nieletnich, zgłaszanie treści wg DSA), przy reklamach dopisać je i sprawdzić zgody.
- `login-nick`: wyłączyć `DEBUG` (odpowiedź zdradza, czy nick istnieje) i wdrożyć funkcję.
- Profil publiczny (`get_public_profile`) oddaje też notatki przy planowanych i nieodhaczonych miejscach; zdecydować, czy je wycinać (SQL).
- Zdjęcia, nazwy i znaki towarowe ośrodków oraz nazwa aplikacji (dostępność nazwy, znak towarowy).
- Źródło wejścia (`skibeen.src`, tabela `signup_src`): to dane analityczne, sprawdzić, czy zapis w localStorage nie wymaga zgody (ePrivacy / art. 399 PKE); w razie potrzeby zapisywać dopiero po zgodzie lub tylko z parametru `?src=`.
- Publiczne strony `miejsca/`: adresy są stałe (szlaki z id huba), zmiana id huba lub nazwy ośrodka zmienia adres i psuje linki w Google.

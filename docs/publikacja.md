# #PRZED-PUBLIKACJĄ

Jeśli właściciel zapyta „co mogę zmienić / co jeszcze zrobić”, przypomnij o tej liście.
  Nie jest widoczna dla użytkowników ani admina.
- Atrybucja map i danych: stopka Ustawień (`src/js/10d-settings-tour.js`, komentarz `#PRZED-PUBLIKACJĄ`).
  Atrybucja MapLibre w rogu mapy jest ukryta w CSS (`body.mlon .maplibregl-ctrl-attrib`), a wymagane przez licencje (OSM/ODbL, OpenMapTiles, OpenFreeMap, Mapzen/AWS Terrain) uznanie autorstwa jest tylko w Ustawieniach.
  Sprawdzić z prawnikiem lub w warunkach dostawców, czy to wystarcza.
- Nominatim (wyszukiwanie miejsc w zgłoszeniach): publiczny serwer ma limity użycia (ok.
  1 zapytanie/s, wymagana identyfikacja aplikacji); przy większym ruchu potrzebny własny lub płatny geokoder.
- OpenFreeMap i kafelki terenu: sprawdzić warunki użycia przy większym ruchu.
- Regulamin i polityka prywatności: szkic jest w `prawne/index.html`;
  uzupełnić pola `.todo` (adres do korespondencji, e-mail, region Supabase; DPA Supabase jest częścią ich warunków, czcionki są już lokalne – bez Google Fonts), dać do przeglądu prawnikowi, a przy wprowadzeniu reklam dopisać je i sprawdzić zgody/baner cookies.
- Zdjęcia, nazwy i znaki towarowe ośrodków oraz nazwa aplikacji (dostępność nazwy, znak towarowy).
- Źródło wejścia (`skibeen.src`, tabela `signup_src`): to dane analityczne, sprawdzić, czy zapis w localStorage nie wymaga zgody (ePrivacy / art. 399 PKE); w razie potrzeby zapisywać dopiero po zgodzie lub tylko z parametru `?src=`.
- Publiczne strony `miejsca/`: adresy są stałe (szlaki z id huba), zmiana id huba lub nazwy ośrodka zmienia adres i psuje linki w Google.

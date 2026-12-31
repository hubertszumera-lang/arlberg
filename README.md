# Arlberg: dzień na stoku

Aplikacja webowa (PWA) do nagrywania dnia na nartach w Ski Arlberg i ponad 4600 innych ośrodkach na świecie: prędkość, zjazdy, wyciągi, ślad na mapie 2D/3D i odtwarzanie każdego przejazdu. Po polsku, niemiecku i angielsku. Działa offline, dane zostają w telefonie.

- `npm test`: testy silnika śladu na symulowanych dniach po prawdziwych trasach
- `python3 tools/make_sw.py`: uruchom po każdej zmianie plików (odświeża listę offline)
- `tools/build_data.py`: buduje dane mapy z Overture Maps i AWS Terrain Tiles
- `tools/build_world.py`: buduje `world/`, czyli trasy i wyciągi wszystkich ośrodków do pobierania w aplikacji
- `js/nav.js`: nawigacja po trasach i wyciągach, `js/guide.js`: prowadzenie na żywo
- `js/icons.js` i `node tools/make_icons.cjs`: wzory ikon aplikacji w 18 kolorach
- `tools/build_info.py`: buduje `world/info.json` (stromizna tras i odnośniki do mapek ze spisu Skimap.org)
- `js/i18n.js`: słownik języków; `npm test` wykrywa brakujące tłumaczenia
- `node tools/make_demo.mjs`: generuje przykładowy dzień

Dane: trasy i wyciągi © autorzy OpenStreetMap (ODbL) przez Overture Maps; wysokości: Mapzen Terrain Tiles na AWS. Mapa: MapLibre GL JS (BSD). Font: Barlow (OFL).
Położenie tras pochodzi z danych społeczności i nie pokazuje, co jest dziś otwarte. Na stoku decydują oznaczenia ośrodka.

## Znajomi
Adres bazy Firebase jest w `js/serwer.js` (pusty = funkcja ukryta), reguły w `firebase/rules.json`. Pozycje są szyfrowane AES-GCM w telefonie, a klucz jest tylko w linku zaproszenia.

## iPhone
Katalog `ios/` to natywna otoczka, która mierzy GPS także przy zablokowanym ekranie. GitHub Actions (`iOS`) buduje niepodpisany plik `Arlberg.ipa` i sprawdza nagrywanie w tle w symulatorze.

## Konto
Konto jest wymagane przy pierwszym uruchomieniu. `API_KEY` w `js/serwer.js` to jawny klucz internetowy Firebase, danych strzegą reguły bazy. Przycisk Google włącza `world/flagi.json` (`google: true`), gdy adres `login.html` jest dopisany w Google Cloud. Kopia trafia do `u/<uid>` i czyta ją tylko właściciel konta oraz właściciel bazy.

## Dynamic Island
`ios/Live` to rozszerzenie z aktywnością na żywo, `ios/Shared/Ride.swift` to wspólne dane. Prędkość i dystans liczy część natywna, więc działa przy zablokowanym ekranie.

Obrysy krajów: Natural Earth (domena publiczna).

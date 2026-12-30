# Arlberg: dzień na stoku

Aplikacja webowa (PWA) do nagrywania dnia na nartach w Ski Arlberg: prędkość, zjazdy, wyciągi i ślad na mapie 2D/3D. Działa offline, dane zostają w telefonie.

- `npm test`: testy silnika śladu na symulowanych dniach po prawdziwych trasach
- `python3 tools/make_sw.py`: uruchom po każdej zmianie plików (odświeża listę offline)
- `tools/build_data.py`: buduje dane mapy z Overture Maps i AWS Terrain Tiles
- `node tools/make_demo.mjs`: generuje przykładowy dzień

Dane: trasy i wyciągi © autorzy OpenStreetMap (ODbL) przez Overture Maps; wysokości: Mapzen Terrain Tiles na AWS. Mapa: MapLibre GL JS (BSD). Font: Barlow (OFL).
Położenie tras pochodzi z danych społeczności i nie pokazuje, co jest dziś otwarte. Na stoku decydują oznaczenia ośrodka.

## iPhone
Katalog `ios/` to natywna otoczka, która mierzy GPS także przy zablokowanym ekranie. GitHub Actions (`iOS`) buduje niepodpisany plik `Arlberg.ipa` i sprawdza nagrywanie w tle w symulatorze.

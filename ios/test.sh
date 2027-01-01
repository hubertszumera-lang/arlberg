#!/bin/bash
# Test w symulatorze: czy ślad nagrywa się, gdy aplikacja jest w tle.
set -e; cd "$(dirname "$0")"; mkdir -p wynik
which xcodegen >/dev/null || brew install xcodegen
./prepare.sh
D=$(xcrun simctl list devices available -j | python3 -c "import json,sys;print([x['udid'] for k,v in json.load(sys.stdin)['devices'].items() if 'iOS' in k for x in v if x['name'].startswith('iPhone')][-1])")
xcrun simctl boot "$D" || true; xcrun simctl bootstatus "$D"
xcodebuild -project Arlberg.xcodeproj -scheme Arlberg -configuration Debug -destination "id=$D" -derivedDataPath ds CODE_SIGNING_ALLOWED=NO -quiet build
B=app.arlberg.slad; xcrun simctl install "$D" ds/Build/Products/Debug-iphonesimulator/Arlberg.app
xcrun simctl privacy "$D" grant location $B
xcrun simctl location "$D" set "$(head -1 trasa.txt)"
# Losowy, jednorazowy znajomy: sprawdzamy, czy pozycja wysyła się także w tle.
DB=$(sed -n "s/.*?? '\(https[^']*\)').*/\1/p" ../js/serwer.js); id() { python3 -c "import secrets;print(secrets.token_urlsafe(16))"; }
U=$(id); W=$(id); K=$(id)
# Duch: pierwszy kilometr trasy, o 10% wolniej niż jedzie symulator. Oczekujemy startu i wygranej przy aplikacji w tle.
DUCH=$(python3 - <<'P'
import math
p=[tuple(map(float,l.split(','))) for l in open('trasa.txt') if l.strip()]; s=0; o=[(*p[0],0)]
for a,b in zip(p,p[1:]):
    s+=math.hypot((b[0]-a[0])*111195,(b[1]-a[1])*111195*math.cos(math.radians(a[0]))); o.append((*b,int(s/14*1100/100)*100))
    if s>1000: break
print(' '.join(f'{x},{y},{t}' for x,y,t in o))
P
)
xcrun simctl launch "$D" $B -autotest -beam "$U" "$W" "$K" -duch "$DUCH" -icon gogle-lod
C=$(xcrun simctl get_app_container "$D" $B data)/Documents
# Symulator bywa bardzo wolny: czekamy, aż nagrywanie naprawdę ruszy.
for i in $(seq 60); do [ -s "$C/slad.jsonl" ] && break; sleep 3; done
if [ ! -s "$C/slad.jsonl" ]; then
  echo "PIERWSZE PODEJŚCIE nie ruszyło: $(cat "$C/ekran.txt" 2>/dev/null)"; cat "$C/ubite.txt" 2>/dev/null || true
  xcrun simctl terminate "$D" $B || true; sleep 5; xcrun simctl launch "$D" $B -autotest -beam "$U" "$W" "$K" -duch "$DUCH" -icon gogle-lod
  for i in $(seq 80); do [ -s "$C/slad.jsonl" ] && break; sleep 3; done
fi
echo "Start po około $((i*3)) s"
xcrun simctl io "$D" screenshot wynik/1.png; cat "$C/ekran.txt" || true; echo
if [ ! -s "$C/slad.jsonl" ]; then
  echo "WYNIK: nagrywanie nie ruszyło"; ls -la "$C"
  xcrun simctl spawn "$D" launchctl list | grep arlberg || echo "aplikacja nie działa"
  for f in $(ls -t ~/Library/Logs/DiagnosticReports/Arlberg* 2>/dev/null | head -1); do head -c 6000 "$f"; done
  xcrun simctl spawn "$D" log show --last 6m --style compact --predicate 'process == "Arlberg" AND messageType >= 16' | tail -40
  exit 1
fi
xcrun simctl location "$D" start --speed=14 --interval=1 $(cat trasa.txt); sleep 5
xcrun simctl launch "$D" com.apple.Preferences; OD=$(date +%s); sleep 45; P1=$(curl -s -m 15 "$DB/p/$U.json" || true); sleep 60; P2=$(curl -s -m 15 "$DB/p/$U.json" || true); DO=$(date +%s)
xcrun simctl io "$D" screenshot wynik/2.png; cp "$C/ekran.txt" wynik/ekran-w-tle.txt
xcrun simctl launch "$D" $B; sleep 12
xcrun simctl io "$D" screenshot wynik/3.png; cp "$C/ekran.txt" wynik/ekran-po.txt; cp "$C/slad.jsonl" wynik/
echo "Ekran po powrocie:"; cat wynik/ekran-po.txt; echo
# iPhone potrafi zamknąć stronę w tle. Po powrocie jazda musi wrócić sama i znać punkty zebrane w tle.
WROCILA=nie; for i in $(seq 40); do if grep -qE "[0-9]+ (km/h|mph).*(Pause|Pauza)" "$C/ekran.txt" && ! grep -qE "distance 0 m|dystans 0 m" "$C/ekran.txt"; then WROCILA=tak; break; fi; sleep 3; done
echo "POWRÓT: jazda na ekranie: $WROCILA, po ok. $((12+i*3)) s"; cat "$C/ekran.txt"; echo; cp "$C/ekran.txt" wynik/ekran-koniec.txt
curl -s -m 15 -X PATCH "$DB/.json?print=silent" -d "{\"w/$U\":{\"k\":\"$W\",\"t\":{\".sv\":\"timestamp\"}},\"p/$U\":null}" || true
# Ekran po dłuższej chwili: jazda ma być narysowana, a strona nie może być zamykana w kółko.
sleep 25; xcrun simctl io "$D" screenshot wynik/3b.png; echo "PO CHWILI: $(cut -c1-120 "$C/ekran.txt") $(grep -oE 'strona wczytana [0-9]+ s temu' "$C/ekran.txt" || true)"
# Rysowanie mapy jest w teście wyłączone (MTLSimDriver się wywraca), więc każda ubita strona to powód do sprawdzenia.
echo "UBITE STRONY przez system:"; cat "$C/ubite.txt" 2>/dev/null || echo "ani razu"
echo "RAPORTY AWARII:"; for f in $(ls -t ~/Library/Logs/DiagnosticReports/*WebKit* ~/Library/Logs/DiagnosticReports/*WebContent* 2>/dev/null | sort -u | head -1); do echo "== $f"; python3 - "$f" <<'P' || head -c 1500 "$f"
import json,sys
t=open(sys.argv[1]).read().split('\n',1); h=json.loads(t[0]); d=json.loads(t[1]); print(h.get('app_name'),h.get('timestamp'),d.get('exception'),d.get('termination'),d.get('asi'))
th=d['threads'][d.get('faultingThread',0)]; im=d['usedImages']
for f in th['frames'][:22]: print('  ',im[f['imageIndex']].get('name'),f.get('symbol',hex(f['imageOffset'])))
P
done
echo "DZIENNIK:"; xcrun simctl spawn "$D" log show --last 2m --style compact --predicate '(process CONTAINS "WebKit" OR process == "Arlberg" OR process CONTAINS "SpringBoard" OR process CONTAINS "runningboard") AND (eventMessage CONTAINS[c] "terminat" OR eventMessage CONTAINS[c] "crash" OR eventMessage CONTAINS[c] "jetsam" OR eventMessage CONTAINS[c] "memory" OR eventMessage CONTAINS[c] "unresponsive")' 2>/dev/null | cut -c1-300 | tail -45
echo "KONIEC DZIENNIKA"
# Link zaproszenia otwarty w aplikacji (tylko informacja w dzienniku).
Z=$(python3 -c "import os,base64;b=lambda x:base64.urlsafe_b64encode(x).decode().rstrip('=');print('z='+b(os.urandom(32)+bytes([4])+os.urandom(64))+'.'+b('Ania'.encode()))")
xcrun simctl openurl "$D" "arlberg-app://z#$Z" || true; sleep 12; grep -qE "Ania (invites|zaprasza)" "$C/ekran.txt" && echo "LINK: zaproszenie otwarte w aplikacji" || { echo "LINK: brak okna zaproszenia"; cut -c1-600 "$C/ekran.txt"; }
xcrun simctl io "$D" screenshot wynik/4.png || true
echo "UBITE STRONY na końcu: $(wc -l < "$C/ubite.txt" 2>/dev/null || echo 0)"
echo "W tle: $(grep -oE 'strona wczytana [0-9]+ s temu' wynik/ekran-w-tle.txt || true)"
echo "DUCH: $(tr '\n' ';' < "$C/duch.txt" 2>/dev/null || echo brak)"
cat "$C/ikona.txt" || echo "ikona: brak"; echo; ls ds/Build/Products/Debug-iphonesimulator/Arlberg.app | grep -c "@3x" || true
python3 -c "import plistlib;d=plistlib.load(open('ds/Build/Products/Debug-iphonesimulator/Arlberg.app/Info.plist','rb'))['CFBundleIcons'];print('IKONY',list(d),len(d.get('CFBundleAlternateIcons',{})))"
echo "ZNAJOMI klucz $K"; echo "ZNAJOMI $P1"; echo "ZNAJOMI $P2"
BLAD=0; python3 - "$P1" "$P2" "$OD" <<'P' || BLAD=1
import json,sys
a,b=[json.loads(x or 'null') or {} for x in sys.argv[1:3]]; od=int(sys.argv[3])*1000
ok=a.get('t',0)>od and b.get('t',0)>a['t']; print('ZNAJOMI:', 'pozycja wysyła się w tle' if ok else 'pozycja NIE wysyła się w tle'); sys.exit(not ok)
P
python3 - $OD $DO <<'P' || BLAD=1
import json,sys
a,b=int(sys.argv[1])*1000+10000,int(sys.argv[2])*1000
t=[json.loads(l)[0] for l in open('wynik/slad.jsonl')]
n=sum(a<x<b for x in t)
print(f"WYNIK: {n} punktów zapisanych w tle, razem {len(t)}")
sys.exit(n<60)
P
[ "$WROCILA" = tak ] && [ $BLAD = 0 ]

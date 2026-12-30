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
xcrun simctl launch "$D" $B -autotest
C=$(xcrun simctl get_app_container "$D" $B data)/Documents
# Symulator bywa bardzo wolny: czekamy, aż nagrywanie naprawdę ruszy.
for i in $(seq 80); do [ -s "$C/slad.jsonl" ] && break; sleep 3; done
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
xcrun simctl launch "$D" com.apple.Preferences; OD=$(date +%s); sleep 105; DO=$(date +%s)
xcrun simctl io "$D" screenshot wynik/2.png; cp "$C/ekran.txt" wynik/ekran-w-tle.txt
xcrun simctl launch "$D" $B; sleep 12
xcrun simctl io "$D" screenshot wynik/3.png; cp "$C/ekran.txt" wynik/ekran-po.txt; cp "$C/slad.jsonl" wynik/
echo "Ekran po powrocie:"; cat wynik/ekran-po.txt; echo
python3 - $OD $DO <<'P'
import json,sys
a,b=int(sys.argv[1])*1000+10000,int(sys.argv[2])*1000
t=[json.loads(l)[0] for l in open('wynik/slad.jsonl')]
n=sum(a<x<b for x in t)
print(f"WYNIK: {n} punktów zapisanych w tle, razem {len(t)}")
sys.exit(n<60)
P

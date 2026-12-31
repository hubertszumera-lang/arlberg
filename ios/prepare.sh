#!/bin/bash
# Kopiuje aplikację webową do projektu iOS i tworzy projekt Xcode.
set -e; cd "$(dirname "$0")"; rm -rf web; mkdir web
cp -R ../index.html ../css ../js ../vendor ../data web/
sed -i.bak -e '/rel="manifest"/d' -e '/rel="apple-touch-icon"/d' -e '/rel="icon"/d' web/index.html; rm web/index.html.bak
# Ikony do wyboru: te same pliki co na stronie, w rozmiarach @3x i @2x
rm -rf ikony; mkdir ikony
for f in ../icons/app/*.png; do n=$(basename "$f" .png); cp "$f" "ikony/$n@3x.png"; done
for f in ikony/*@3x.png; do cp "$f" "${f%@3x.png}@2x.png"; done; sips -z 120 120 ikony/*@2x.png >/dev/null
xcodegen generate
python3 - <<'P'
import plistlib,glob,os
p='App/Info.plist'; d=plistlib.load(open(p,'rb'))
d['CFBundleIcons']={'CFBundleAlternateIcons':{n:{'CFBundleIconFiles':[n]} for n in sorted(os.path.basename(f)[:-7] for f in glob.glob('ikony/*@3x.png'))}}
plistlib.dump(d,open(p,'wb'))
P

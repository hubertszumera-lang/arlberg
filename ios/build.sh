#!/bin/bash
# Buduje niepodpisany plik ios/Arlberg.ipa
set -e; cd "$(dirname "$0")"
which xcodegen >/dev/null || brew install xcodegen
./prepare.sh
xcodebuild -project Arlberg.xcodeproj -scheme Arlberg -configuration Release -sdk iphoneos -derivedDataPath dd CODE_SIGNING_ALLOWED=NO -quiet build
rm -rf Payload Arlberg.ipa; mkdir Payload
cp -R dd/Build/Products/Release-iphoneos/Arlberg.app Payload/
zip -qry Arlberg.ipa Payload; ls -la Arlberg.ipa
